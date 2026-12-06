import { create } from 'zustand'
import { arrayMove } from '@dnd-kit/sortable'
import { createClient } from '@/lib/supabase/client'
import { dismissToast, showToast, TOAST_DURATION_MS } from '@/store/toastStore'
import { restoreBoard, restoreCard, restoreColumn } from '@/lib/restore'
import { isOffline, OFFLINE_SAVE_MESSAGE } from '@/lib/network'
import { cardUpdateToRow, type CardDetails } from '@/lib/cardUpdate'
import {
  archiveColumnInBoards, archiveInBoards, nextOrderInColumn, removeArchived, restoreArchived, splitArchived,
  unarchiveColumnInBoards, unarchiveInBoards,
} from '@/lib/archive'
import type { Board, Column, Card, ChecklistItem, Priority, LabelColor } from '@/lib/data'
import { selectColumns } from '@/lib/schema'
import { activityFromRow, activityToRow, describeEdit, type ActivityEntry, type ActivityRow, type NewActivity } from '@/lib/activity'

type BoardStore = {
  boards: Board[]
  activeBoardId: string | null
  isLoading: boolean
  userId: string | null
  setActiveBoard: (id: string) => void
  loadUserData: () => Promise<void>
  /**
   * Quietly reloads the boards, keeping the one on screen, so changes made on
   * another device or tab show up. Skipped while a save or a delete is still
   * in progress, since the reload could undo it on screen.
   */
  refreshBoards: () => Promise<void>
  /** Resolves to true once signed out, false if signing out failed. */
  signOut: () => Promise<boolean>
  addBoard: (title: string) => string
  renameBoard: (id: string, title: string) => void
  deleteBoard: (id: string) => void
  importBoards: (boards: Board[]) => Promise<boolean>
  addColumn: (boardId: string, title: string) => void
  renameColumn: (columnId: string, title: string) => void
  setColumnDone: (columnId: string, isDone: boolean) => void
  setColumnLimit: (columnId: string, cardLimit: number | null) => void
  deleteColumn: (columnId: string) => void
  addCard: (columnId: string, details: CardDetails) => void
  updateCard: (cardId: string, updates: Partial<CardDetails>) => void
  deleteCard: (cardId: string) => void
  archiveCard: (cardId: string) => void
  archiveColumnCards: (columnId: string) => void
  restoreArchivedCard: (cardId: string) => void
  deleteArchivedCard: (cardId: string) => void
  moveCard: (cardId: string, toColumnId: string, toIndex: number) => void
  moveColumn: (boardId: string, columnId: string, toIndex: number) => void
  /** A card's saved history, or null if it couldn't be loaded. */
  loadActivity: (cardId: string) => Promise<ActivityEntry[] | null>
}

// Rows as they come back from Supabase. These mirror the column lists in
// lib/schema.ts and the tables in supabase/migrations (snake_case names).
// The queries name their columns from that shared list, so Supabase can't
// work out these shapes itself: each load says which one to expect.
type BoardRow = {
  id: string
  title: string
  created_at: string
}
type ColumnRow = {
  id: string
  board_id: string
  title: string
  order: number
  is_done: boolean
  card_limit: number | null
}
type CardRow = {
  id: string
  column_id: string
  title: string
  description: string | null
  due_date: string | null
  priority: string | null
  labels: string[] | null
  checklist: unknown
  order: number
  created_at: string
  archived_at: string | null
}

// The checklist arrives as raw JSON. The database only promises it is a list;
// the app is the only thing that writes it, so the items are taken as they are.
function checklistFromRow(value: unknown): ChecklistItem[] | undefined {
  return Array.isArray(value) && value.length > 0 ? (value as ChecklistItem[]) : undefined
}

// The parts of state a failed save needs to put back.
type Snapshot = Pick<BoardStore, 'boards' | 'activeBoardId'>

// A Supabase query. It only runs once something awaits it.
type DbRequest = PromiseLike<{ error: unknown }>

/** e.g. "1 card", "3 archived cards", or '' for none. */
function cardCountText(count: number, noun: string): string {
  if (count === 0) return ''
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

function db() {
  return createClient()
}

export const useBoardStore = create<BoardStore>()((set, get) => {
  function snapshot(): Snapshot {
    const { boards, activeBoardId } = get()
    return { boards, activeBoardId }
  }

  // Runs the database requests for a change that is already on screen.
  // If any of them fails, puts the screen back and tells the user. `rollback`
  // is either the state from before the change, or a function that undoes
  // just this change (used when other changes may have happened since).
  // Resolves to true once the change is saved.
  async function save(failureMessage: string, rollback: Snapshot | (() => void), requests: DbRequest[]): Promise<boolean> {
    savesInFlight++
    try {
      return await runSave(failureMessage, rollback, requests)
    } finally {
      savesInFlight--
    }
  }

  // Saves started but not finished. A refresh waits until there are none.
  let savesInFlight = 0

  async function runSave(failureMessage: string, rollback: Snapshot | (() => void), requests: DbRequest[]): Promise<boolean> {
    const undoChange = () => (typeof rollback === 'function' ? rollback() : set(rollback))

    // With no connection, the requests would hang for about 30 seconds before
    // failing. Give up now instead. The requests are never awaited, so they
    // are never sent.
    if (isOffline()) {
      undoChange()
      showToast(OFFLINE_SAVE_MESSAGE)
      return false
    }

    try {
      const results = await Promise.all(requests)
      const failed = results.find((r) => r.error)
      if (!failed) return true
      console.error(failureMessage, failed.error)
    } catch (err) {
      console.error(failureMessage, err)
    }
    undoChange()
    showToast(failureMessage)
    return false
  }

  // Adds events to cards' histories (issue #45). Called only once the change
  // itself has saved, and kept apart from `save`: a history that fails to
  // save is logged and skipped, never a reason to undo the user's change.
  async function logActivity(cardIds: string[], activity: NewActivity) {
    if (cardIds.length === 0) return
    try {
      const { error } = await db().from('card_activity').insert(cardIds.map((id) => activityToRow(id, activity)))
      if (error) console.error("Couldn't save the card's history", error)
    } catch (err) {
      console.error("Couldn't save the card's history", err)
    }
  }

  // Deletes waiting for their undo window to end, so sign-out can finish them.
  const pendingDeletes = new Set<() => Promise<void>>()

  // Deletes in two steps, so the user can change their mind:
  //   1. The item is already gone from the screen (the caller did that).
  //   2. The database delete waits until the undo toast closes.
  // "Undo" cancels step 2 and calls `restore`, so the database never changes.
  // If the tab closes before step 2, nothing is deleted: the safe way to fail.
  function deleteWithUndo(options: {
    message: string
    failureMessage: string
    restore: () => boolean
    request: () => DbRequest
  }) {
    let finished = false
    let toastId = ''

    const commit = async () => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      pendingDeletes.delete(commit)
      dismissToast(toastId)
      await save(options.failureMessage, () => options.restore(), [options.request()])
    }

    const undo = () => {
      if (finished) return
      // Can't go back (e.g. its column was deleted too): let the delete finish.
      if (!options.restore()) return
      finished = true
      clearTimeout(timer)
      pendingDeletes.delete(commit)
    }

    const timer = setTimeout(commit, TOAST_DURATION_MS)
    pendingDeletes.add(commit)
    toastId = showToast(options.message, { kind: 'info', action: { label: 'Undo', onClick: undo } })
  }

  // Loads every board of the signed-in user, with its columns and cards.
  // Resolves to null if anything failed to load.
  async function fetchBoards(): Promise<Board[] | null> {
    const supabase = db()
    const loadFailed = (err: unknown) => {
      console.error("Couldn't load your boards", err)
      return null
    }

    const { data: boardsData, error: boardsError } = await supabase
      .from('boards')
      .select(selectColumns('boards'))
      .order('created_at', { ascending: true })
      .overrideTypes<BoardRow[], { merge: false }>()

    if (boardsError || !boardsData) return loadFailed(boardsError)

    const boardIds = boardsData.map((b) => b.id)
    let columnsData: ColumnRow[] = []
    let cardsData: CardRow[] = []

    if (boardIds.length > 0) {
      const { data: cols, error: colsError } = await supabase
        .from('columns')
        .select(selectColumns('columns'))
        .in('board_id', boardIds)
        .order('order', { ascending: true })
        .overrideTypes<ColumnRow[], { merge: false }>()
      if (colsError) return loadFailed(colsError)
      columnsData = cols ?? []

      const columnIds = columnsData.map((c) => c.id)
      if (columnIds.length > 0) {
        const { data: cards, error: cardsError } = await supabase
          .from('cards')
          .select(selectColumns('cards'))
          .in('column_id', columnIds)
          .order('order', { ascending: true })
          .overrideTypes<CardRow[], { merge: false }>()
        if (cardsError) return loadFailed(cardsError)
        cardsData = cards ?? []
      }
    }

    return boardsData.map((b) => ({
      id: b.id,
      title: b.title,
      createdAt: b.created_at,
      columns: columnsData
        .filter((c) => c.board_id === b.id)
        .map((c) => ({
          id: c.id,
          boardId: c.board_id,
          title: c.title,
          order: c.order,
          isDone: c.is_done,
          cardLimit: c.card_limit ?? undefined,
          ...splitArchived(
            cardsData
              .filter((card) => card.column_id === c.id)
              .map((card) => ({
                id: card.id,
                columnId: card.column_id,
                title: card.title,
                description: card.description ?? undefined,
                dueDate: card.due_date ?? undefined,
                priority: (card.priority as Priority) ?? undefined,
                labels: (card.labels as LabelColor[]) ?? undefined,
                checklist: checklistFromRow(card.checklist),
                order: card.order,
                createdAt: card.created_at,
                ...(card.archived_at && { archivedAt: card.archived_at }),
              }))
          ),
        })),
    }))
  }

  return {
    boards: [],
    activeBoardId: null,
    isLoading: true,
    userId: null,

    setActiveBoard: (id) => set({ activeBoardId: id }),

    loadUserData: async () => {
      set({ isLoading: true })
      const { data: { user } } = await db().auth.getUser()
      if (!user) {
        set({ isLoading: false })
        return
      }
      set({ userId: user.id })

      const boards = await fetchBoards()
      if (!boards) {
        showToast("Couldn't load your boards. Try refreshing the page.")
        set({ isLoading: false })
        return
      }
      set({
        boards,
        activeBoardId: boards.length > 0 ? boards[0].id : null,
        isLoading: false,
      })
    },

    refreshBoards: async () => {
      const busy = () => get().isLoading || !get().userId || savesInFlight > 0 || pendingDeletes.size > 0
      if (busy() || isOffline()) return
      const boards = await fetchBoards()
      // Something may have changed on screen while the boards were loading.
      if (!boards || busy()) return
      const activeBoardId = get().activeBoardId
      set({
        boards,
        activeBoardId: boards.some((b) => b.id === activeBoardId) ? activeBoardId : (boards[0]?.id ?? null),
      })
    },

    signOut: async () => {
      // Finish any deletes still in their undo window while signed in.
      // After sign-out the database would refuse them.
      await Promise.all([...pendingDeletes].map((commit) => commit()))
      const { error } = await db().auth.signOut()
      if (error) {
        console.error("Couldn't sign out", error)
        showToast("Couldn't sign out. Please try again.")
        return false
      }
      set({ boards: [], activeBoardId: null })
      return true
    },

    addBoard: (title) => {
      const before = snapshot()
      const id = crypto.randomUUID()
      const createdAt = new Date().toISOString()
      const userId = get().userId
      set((state) => ({
        boards: [...state.boards, { id, title, createdAt, columns: [] }],
        activeBoardId: id,
      }))
      save("Couldn't create the board.", before, [
        db().from('boards').insert({ id, title, created_at: createdAt, user_id: userId }),
      ])
      return id
    },

    renameBoard: (id, title) => {
      const before = snapshot()
      set((state) => ({
        boards: state.boards.map((b) => (b.id === id ? { ...b, title } : b)),
      }))
      save("Couldn't rename the board.", before, [
        db().from('boards').update({ title }).eq('id', id),
      ])
    },

    deleteBoard: (id) => {
      const index = get().boards.findIndex((b) => b.id === id)
      if (index === -1) return
      const deleted = get().boards[index]
      set((state) => {
        const remaining = state.boards.filter((b) => b.id !== id)
        return {
          boards: remaining,
          activeBoardId: remaining.length > 0 ? remaining[remaining.length - 1].id : null,
        }
      })
      deleteWithUndo({
        message: `Deleted board “${deleted.title}”`,
        failureMessage: "Couldn't delete the board.",
        restore: () => {
          set((state) => ({ boards: restoreBoard(state.boards, deleted, index), activeBoardId: deleted.id }))
          return true
        },
        request: () => db().from('boards').delete().eq('id', id),
      })
    },

    importBoards: async (boards) => {
      if (isOffline()) {
        showToast("You're offline, so the import didn't happen.")
        return false
      }
      const supabase = db()
      const userId = get().userId
      const columns = boards.flatMap((b) => b.columns)
      // Archived cards are saved too: they're part of the board, just hidden.
      const cards = columns.flatMap((c) => [...c.cards, ...(c.archivedCards ?? [])])
      const boardIds = boards.map((b) => b.id)
      const failureMessage = "Couldn't import the boards."

      // One step at a time: the database only accepts a column once its board
      // exists, and a card once its column exists. Each step is a single request.
      const steps: (() => DbRequest)[] = [
        () => supabase.from('boards').insert(
          boards.map((b) => ({ id: b.id, title: b.title, created_at: b.createdAt, user_id: userId }))
        ),
      ]
      if (columns.length > 0) {
        steps.push(() => supabase.from('columns').insert(
          columns.map((c) => ({
            id: c.id,
            board_id: c.boardId,
            title: c.title,
            order: c.order,
            is_done: c.isDone ?? false,
            card_limit: c.cardLimit ?? null,
          }))
        ))
      }
      if (cards.length > 0) {
        steps.push(() => supabase.from('cards').insert(
          cards.map((card) => ({
            id: card.id,
            column_id: card.columnId,
            title: card.title,
            description: card.description ?? null,
            due_date: card.dueDate ?? null,
            priority: card.priority ?? null,
            labels: card.labels ?? [],
            checklist: card.checklist ?? [],
            order: card.order,
            created_at: card.createdAt,
            archived_at: card.archivedAt ?? null,
          }))
        ))
      }

      try {
        for (const step of steps) {
          const { error } = await step()
          if (error) throw error
        }
      } catch (err) {
        console.error(failureMessage, err)
        // There is no transaction across requests, so undo by hand: deleting
        // the boards also deletes any columns and cards already saved
        // (on delete cascade). If this fails too, a partial board is left behind
        // and shows up on the next reload.
        const { error } = await supabase.from('boards').delete().in('id', boardIds)
        if (error) console.error("Couldn't clean up a failed import", error)
        showToast(failureMessage)
        return false
      }

      set((state) => ({ boards: [...state.boards, ...boards], activeBoardId: boards[0]?.id ?? state.activeBoardId }))
      showToast(
        boards.length === 1 ? `Imported board “${boards[0].title}”` : `Imported ${boards.length} boards`,
        { kind: 'info' }
      )
      return true
    },

    addColumn: (boardId, title) => {
      const before = snapshot()
      const board = before.boards.find((b) => b.id === boardId)
      if (!board) return
      const id = crypto.randomUUID()
      const order = board.columns.length
      const newColumn: Column = { id, boardId, title, order, cards: [] }
      set((state) => ({
        boards: state.boards.map((b) =>
          b.id === boardId ? { ...b, columns: [...b.columns, newColumn] } : b
        ),
      }))
      save("Couldn't add the column.", before, [
        db().from('columns').insert({ id, board_id: boardId, title, order }),
      ])
    },

    renameColumn: (columnId, title) => {
      const before = snapshot()
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => (c.id === columnId ? { ...c, title } : c)),
        })),
      }))
      save("Couldn't rename the column.", before, [
        db().from('columns').update({ title }).eq('id', columnId),
      ])
    },

    setColumnDone: (columnId, isDone) => {
      const before = snapshot()
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => (c.id === columnId ? { ...c, isDone } : c)),
        })),
      }))
      save("Couldn't update the column.", before, [
        db().from('columns').update({ is_done: isDone }).eq('id', columnId),
      ])
    },

    setColumnLimit: (columnId, cardLimit) => {
      const before = snapshot()
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => (c.id === columnId ? { ...c, cardLimit: cardLimit ?? undefined } : c)),
        })),
      }))
      save("Couldn't update the column's card limit.", before, [
        db().from('columns').update({ card_limit: cardLimit }).eq('id', columnId),
      ])
    },

    deleteColumn: (columnId) => {
      const board = get().boards.find((b) => b.columns.some((c) => c.id === columnId))
      if (!board) return
      const index = board.columns.findIndex((c) => c.id === columnId)
      const deleted = board.columns[index]
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.filter((c) => c.id !== columnId),
        })),
      }))
      // The database deletes archived cards with their column too, so say so.
      const counts = [
        cardCountText(deleted.cards.length, 'card'),
        cardCountText(deleted.archivedCards?.length ?? 0, 'archived card'),
      ].filter(Boolean)
      deleteWithUndo({
        message: `Deleted column “${deleted.title}”${counts.length ? ` and ${counts.join(' and ')}` : ''}`,
        failureMessage: "Couldn't delete the column.",
        restore: () => {
          const restored = restoreColumn(get().boards, deleted, index)
          if (!restored) return false
          set({ boards: restored })
          return true
        },
        // The database also deletes the column's cards (on delete cascade).
        request: () => db().from('columns').delete().eq('id', columnId),
      })
    },

    addCard: (columnId, details) => {
      const before = snapshot()
      const column = before.boards.flatMap((b) => b.columns).find((c) => c.id === columnId)
      if (!column) return
      const id = crypto.randomUUID()
      const createdAt = new Date().toISOString()
      // One past the highest position (archived cards included), not the number
      // of cards: deleting or archiving leaves gaps, and the count could match
      // a card that's still there or one that comes back from the archive.
      const order = nextOrderInColumn(column)
      const newCard: Card = { id, columnId, order, createdAt, ...details }
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => (c.id === columnId ? { ...c, cards: [...c.cards, newCard] } : c)),
        })),
      }))
      save("Couldn't add the card.", before, [
        db().from('cards').insert({
          id,
          column_id: columnId,
          title: details.title,
          description: details.description ?? null,
          due_date: details.dueDate ?? null,
          priority: details.priority ?? null,
          labels: details.labels ?? [],
          checklist: details.checklist ?? [],
          order,
          created_at: createdAt,
        }),
      ])
    },

    updateCard: (cardId, updates) => {
      const before = snapshot()
      const original = before.boards.flatMap((b) => b.columns).flatMap((c) => c.cards).find((k) => k.id === cardId)
      const edit = original && describeEdit(original, updates)
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => ({
            ...c,
            cards: c.cards.map((card) => (card.id === cardId ? { ...card, ...updates } : card)),
          })),
        })),
      }))
      save("Couldn't save your changes to the card.", before, [
        db().from('cards').update(cardUpdateToRow(updates)).eq('id', cardId),
      ]).then((saved) => {
        if (saved && edit) logActivity([cardId], edit)
      })
    },

    deleteCard: (cardId) => {
      const column = get().boards.flatMap((b) => b.columns).find((c) => c.cards.some((card) => card.id === cardId))
      if (!column) return
      const index = column.cards.findIndex((card) => card.id === cardId)
      const deleted = column.cards[index]
      set((state) => ({
        boards: state.boards.map((b) => ({
          ...b,
          columns: b.columns.map((c) => ({
            ...c,
            cards: c.cards.filter((card) => card.id !== cardId),
          })),
        })),
      }))
      deleteWithUndo({
        message: `Deleted card “${deleted.title}”`,
        failureMessage: "Couldn't delete the card.",
        restore: () => {
          const restored = restoreCard(get().boards, deleted, index)
          if (!restored) return false
          set({ boards: restored })
          return true
        },
        request: () => db().from('cards').delete().eq('id', cardId),
      })
    },

    archiveCard: (cardId) => {
      const before = snapshot()
      const column = before.boards.flatMap((b) => b.columns).find((c) => c.cards.some((k) => k.id === cardId))
      if (!column) return
      const index = column.cards.findIndex((k) => k.id === cardId)
      const original = column.cards[index]
      const archivedAt = new Date().toISOString()
      const boards = archiveInBoards(before.boards, cardId, archivedAt)
      if (!boards) return
      set({ boards })
      save("Couldn't archive the card.", before, [
        db().from('cards').update({ archived_at: archivedAt }).eq('id', cardId),
      ]).then((saved) => {
        if (saved) logActivity([cardId], { kind: 'archived' })
      })

      // Undo puts the card back exactly where it was, keeping its position.
      const undo = () => {
        const removed = removeArchived(get().boards, cardId)
        const restored = removed && restoreCard(removed, original, index)
        if (!restored) return
        const beforeUndo = snapshot()
        set({ boards: restored })
        save("Couldn't undo the archive.", beforeUndo, [
          db().from('cards').update({ archived_at: null }).eq('id', cardId),
        ]).then((saved) => {
          if (saved) logActivity([cardId], { kind: 'restored' })
        })
      }
      showToast(`Archived card “${original.title}”`, { kind: 'info', action: { label: 'Undo', onClick: undo } })
    },

    archiveColumnCards: (columnId) => {
      const before = snapshot()
      const column = before.boards.flatMap((b) => b.columns).find((c) => c.id === columnId)
      const archivedAt = new Date().toISOString()
      const result = archiveColumnInBoards(before.boards, columnId, archivedAt)
      if (!column || !result) return
      const ids = result.archived.map((k) => k.id)
      set({ boards: result.boards })
      // By id, so only the cards that were on screen are archived (not, say,
      // one just added in another tab).
      save("Couldn't archive the cards.", before, [
        db().from('cards').update({ archived_at: archivedAt }).in('id', ids),
      ]).then((saved) => {
        if (saved) logActivity(ids, { kind: 'archived' })
      })

      const undo = () => {
        const restored = unarchiveColumnInBoards(get().boards, columnId, result.archived)
        if (!restored) return
        const backIds = ids.filter((id) =>
          restored.some((b) => b.columns.some((c) => c.cards.some((k) => k.id === id)))
        )
        if (backIds.length === 0) return
        const beforeUndo = snapshot()
        set({ boards: restored })
        save("Couldn't undo the archive.", beforeUndo, [
          db().from('cards').update({ archived_at: null }).in('id', backIds),
        ]).then((saved) => {
          if (saved) logActivity(backIds, { kind: 'restored' })
        })
      }
      const count = ids.length
      showToast(`Archived ${count} card${count === 1 ? '' : 's'} from “${column.title}”`, {
        kind: 'info',
        action: { label: 'Undo', onClick: undo },
      })
    },

    restoreArchivedCard: (cardId) => {
      const before = snapshot()
      const result = unarchiveInBoards(before.boards, cardId)
      if (!result) return
      set({ boards: result.boards })
      save("Couldn't restore the card.", before, [
        db().from('cards').update({ archived_at: null, order: result.order }).eq('id', cardId),
      ]).then((saved) => {
        if (saved) logActivity([cardId], { kind: 'restored' })
      })
    },

    deleteArchivedCard: (cardId) => {
      const deleted = get().boards
        .flatMap((b) => b.columns)
        .flatMap((c) => c.archivedCards ?? [])
        .find((k) => k.id === cardId)
      const boards = removeArchived(get().boards, cardId)
      if (!deleted || !boards) return
      set({ boards })
      deleteWithUndo({
        message: `Deleted archived card “${deleted.title}”`,
        failureMessage: "Couldn't delete the card.",
        restore: () => {
          const restored = restoreArchived(get().boards, deleted)
          if (!restored) return false
          set({ boards: restored })
          return true
        },
        request: () => db().from('cards').delete().eq('id', cardId),
      })
    },

    moveCard: (cardId, toColumnId, toIndex) => {
      const before = snapshot()
      const fromColumn = before.boards
        .flatMap((b) => b.columns)
        .find((c) => c.cards.some((card) => card.id === cardId))
      const movedCard = fromColumn?.cards.find((card) => card.id === cardId)
      const toColumn = before.boards.flatMap((b) => b.columns).find((c) => c.id === toColumnId)
      if (!fromColumn || !movedCard || !toColumn) return

      const updatedCard = { ...movedCard, columnId: toColumnId }
      const boards = before.boards.map((b) => ({
        ...b,
        columns: b.columns
          .map((c) => (c.id === fromColumn.id ? { ...c, cards: c.cards.filter((card) => card.id !== cardId) } : c))
          .map((c) => {
            if (c.id !== toColumnId) return c
            const cards = [...c.cards]
            cards.splice(toIndex, 0, updatedCard)
            return { ...c, cards }
          }),
      }))
      set({ boards })

      // Rewrite the order of every card in the affected columns, one request per
      // column. The function also sets the moved card's new column, and only
      // updates cards that still exist: it never brings back one deleted elsewhere.
      const affected = boards
        .flatMap((b) => b.columns)
        .filter((c) => c.id === toColumnId || c.id === fromColumn.id)
      const supabase = db()
      // Only a move to another column goes in the history, not a new position in the same one.
      const moved: NewActivity | null =
        fromColumn.id !== toColumnId ? { kind: 'moved', from: fromColumn.title, to: toColumn.title } : null
      save("Couldn't move the card.", before, affected.map((c) =>
        supabase.rpc('set_card_positions', { p_column_id: c.id, p_card_ids: c.cards.map((card) => card.id) })
      )).then((saved) => {
        if (saved && moved) logActivity([cardId], moved)
      })
    },

    moveColumn: (boardId, columnId, toIndex) => {
      const before = snapshot()
      const board = before.boards.find((b) => b.id === boardId)
      if (!board) return
      const fromIndex = board.columns.findIndex((c) => c.id === columnId)
      if (fromIndex === -1 || fromIndex === toIndex) return
      const reordered = arrayMove(board.columns, fromIndex, toIndex)

      set((state) => ({
        boards: state.boards.map((b) => (b.id === boardId ? { ...b, columns: reordered } : b)),
      }))
      // One request that rewrites every column's position. It only updates
      // columns that still exist, so it never brings back one deleted elsewhere.
      save("Couldn't reorder the columns.", before, [
        db().rpc('set_column_positions', { p_board_id: boardId, p_column_ids: reordered.map((col) => col.id) }),
      ])
    },

    loadActivity: async (cardId) => {
      try {
        const { data, error } = await db()
          .from('card_activity')
          .select(selectColumns('card_activity'))
          .eq('card_id', cardId)
          .order('created_at', { ascending: false })
          .overrideTypes<ActivityRow[], { merge: false }>()
        if (error || !data) throw error
        return data.map(activityFromRow).filter((e): e is ActivityEntry => e !== null)
      } catch (err) {
        console.error("Couldn't load the card's history", err)
        return null
      }
    },
  }
})
