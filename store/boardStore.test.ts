import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { Board, Card } from '@/lib/data'

// ---------------------------------------------------------------------------
// A fake Supabase client.
//
// The store calls createClient() and then builds requests like
//   supabase.from('cards').upsert([...])
//   supabase.from('columns').update({ order: 1 }).eq('id', 'col-1')
// Each request runs when it is awaited. The fake records every request in
// `requests` as it is built, adds it to `sent` once it is awaited, and
// replies with `nextError` (null means success).
// ---------------------------------------------------------------------------

type RecordedRequest = {
  table: string
  action: 'insert' | 'upsert' | 'update' | 'delete' | 'rpc'
  payload?: unknown
  filters: Record<string, unknown>
}

const fakeDb = vi.hoisted(() => ({
  requests: [] as RecordedRequest[],
  sent: [] as RecordedRequest[],
  nextError: null as unknown,
  /** Tables whose requests fail even when nextError is null. */
  failingTables: new Set<string>(),
  signedOut: false,
  /** Rows a select on each table returns, for refreshBoards. */
  rows: {} as Record<string, unknown[]>,
}))

vi.mock('@/lib/supabase/client', () => {
  function request(table: string, action: RecordedRequest['action'], payload?: unknown) {
    const recorded: RecordedRequest = { table, action, payload, filters: {} }
    fakeDb.requests.push(recorded)
    const builder = {
      eq(column: string, value: unknown) {
        recorded.filters[column] = value
        return builder
      },
      then(resolve: (r: { error: unknown }) => unknown) {
        fakeDb.sent.push(recorded)
        const error = fakeDb.nextError ?? (fakeDb.failingTables.has(table) ? new Error(`${table} failed`) : null)
        return Promise.resolve({ error }).then(resolve)
      },
    }
    return builder
  }

  // A select: every filter is accepted and ignored; it answers with fakeDb.rows.
  function select(table: string) {
    const builder = {
      order: () => builder,
      in: () => builder,
      eq: () => builder,
      overrideTypes: () => builder,
      then(resolve: (r: { data: unknown[]; error: null }) => unknown) {
        return Promise.resolve({ data: fakeDb.rows[table] ?? [], error: null }).then(resolve)
      },
    }
    return builder
  }

  return {
    createClient: () => ({
      rpc: (name: string, args: unknown) => request(name, 'rpc', args),
      from: (table: string) => ({
        select: () => select(table),
        insert: (payload: unknown) => request(table, 'insert', payload),
        upsert: (payload: unknown) => request(table, 'upsert', payload),
        update: (payload: unknown) => request(table, 'update', payload),
        delete: () => request(table, 'delete'),
      }),
      auth: {
        signOut: async () => {
          fakeDb.signedOut = true
          return { error: null }
        },
      },
    }),
  }
})

// Imported after the mock above, so the store gets the fake client.
import { useBoardStore } from '@/store/boardStore'
import { useToastStore, TOAST_DURATION_MS } from '@/store/toastStore'
import { OFFLINE_SAVE_MESSAGE } from '@/lib/network'

// ---------------------------------------------------------------------------
// Test data: one board with three columns.
//   To Do:  a, b, c
//   Doing:  d, e
//   Done:   (empty)
// ---------------------------------------------------------------------------

function card(id: string, columnId: string, order: number): Card {
  return { id, columnId, title: `Card ${id}`, order, createdAt: '2026-01-01T00:00:00.000Z' }
}

function makeBoard(): Board {
  return {
    id: 'board',
    title: 'Test board',
    createdAt: '2026-01-01T00:00:00.000Z',
    columns: [
      { id: 'todo', boardId: 'board', title: 'To Do', order: 0, cards: [card('a', 'todo', 0), card('b', 'todo', 1), card('c', 'todo', 2)] },
      { id: 'doing', boardId: 'board', title: 'Doing', order: 1, cards: [card('d', 'doing', 0), card('e', 'doing', 1)] },
      { id: 'done', boardId: 'board', title: 'Done', order: 2, cards: [] },
    ],
  }
}

// ---------------------------------------------------------------------------
// Helpers for reading the store.
// ---------------------------------------------------------------------------

const store = () => useBoardStore.getState()
const board = () => store().boards[0]

/** Card ids in a column, top to bottom, e.g. ['a', 'b', 'c']. */
function cardIds(columnId: string) {
  return board().columns.find((c) => c.id === columnId)!.cards.map((c) => c.id)
}

/** Column ids on the board, left to right. */
function columnIds() {
  return board().columns.map((c) => c.id)
}

/** Saves run in the background. This waits for them to finish. */
function flushSaves() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

/** The card ids sent to set_card_positions for a column, in their new order. */
function positionsSent(columnId: string) {
  const req = fakeDb.requests.find(
    (r) => r.table === 'set_card_positions' && (r.payload as { p_column_id: string }).p_column_id === columnId
  )
  return (req?.payload as { p_card_ids: string[] } | undefined)?.p_card_ids
}

beforeEach(() => {
  fakeDb.requests = []
  fakeDb.sent = []
  fakeDb.nextError = null
  fakeDb.failingTables = new Set()
  fakeDb.signedOut = false
  fakeDb.rows = {}
  useBoardStore.setState({ boards: [makeBoard()], activeBoardId: 'board', userId: 'user', isLoading: false })
  useToastStore.setState({ toasts: [] })
  // The store logs failed saves on purpose. Keep the test output quiet.
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

// ---------------------------------------------------------------------------
// moveCard
// ---------------------------------------------------------------------------

describe('moveCard within a column', () => {
  it('moves a card down', () => {
    store().moveCard('a', 'todo', 2)
    expect(cardIds('todo')).toEqual(['b', 'c', 'a'])
  })

  it('moves a card up', () => {
    store().moveCard('c', 'todo', 0)
    expect(cardIds('todo')).toEqual(['c', 'a', 'b'])
  })

  it('saves the new order of the column in one request', () => {
    store().moveCard('a', 'todo', 2)
    expect(fakeDb.requests).toHaveLength(1)
    expect(positionsSent('todo')).toEqual(['b', 'c', 'a'])
  })
})

describe('moveCard between columns', () => {
  it('moves a card to the top of another column', () => {
    store().moveCard('b', 'doing', 0)
    expect(cardIds('todo')).toEqual(['a', 'c'])
    expect(cardIds('doing')).toEqual(['b', 'd', 'e'])
  })

  it('moves a card into the middle of another column', () => {
    store().moveCard('b', 'doing', 1)
    expect(cardIds('doing')).toEqual(['d', 'b', 'e'])
  })

  it('moves a card to the end of another column', () => {
    store().moveCard('b', 'doing', 2)
    expect(cardIds('doing')).toEqual(['d', 'e', 'b'])
  })

  it('moves a card into an empty column', () => {
    store().moveCard('a', 'done', 0)
    expect(cardIds('todo')).toEqual(['b', 'c'])
    expect(cardIds('done')).toEqual(['a'])
  })

  it("updates the moved card's columnId", () => {
    store().moveCard('b', 'doing', 0)
    const moved = board().columns.find((c) => c.id === 'doing')!.cards[0]
    expect(moved.columnId).toBe('doing')
  })

  it('leaves other columns untouched', () => {
    store().moveCard('a', 'done', 0)
    expect(cardIds('doing')).toEqual(['d', 'e'])
  })

  it('saves both columns, with the moved card under its new column', () => {
    store().moveCard('b', 'doing', 1)
    expect(fakeDb.requests).toHaveLength(2)
    expect(positionsSent('todo')).toEqual(['a', 'c'])
    expect(positionsSent('doing')).toEqual(['d', 'b', 'e'])
  })

  it('never upserts, so a card deleted elsewhere cannot come back', () => {
    store().moveCard('b', 'doing', 1)
    expect(fakeDb.requests.every((r) => r.action === 'rpc')).toBe(true)
  })
})

describe('moveCard edge cases', () => {
  it('does nothing for a card that does not exist', () => {
    const before = store().boards
    store().moveCard('nope', 'doing', 0)
    expect(store().boards).toBe(before)
    expect(fakeDb.requests).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// moveColumn
// ---------------------------------------------------------------------------

describe('moveColumn', () => {
  it('moves a column to the right', () => {
    store().moveColumn('board', 'todo', 2)
    expect(columnIds()).toEqual(['doing', 'done', 'todo'])
  })

  it('moves a column to the left', () => {
    store().moveColumn('board', 'done', 0)
    expect(columnIds()).toEqual(['done', 'todo', 'doing'])
  })

  it('keeps each column’s cards with it', () => {
    store().moveColumn('board', 'todo', 2)
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
  })

  it('saves the new position of every column in one request', () => {
    store().moveColumn('board', 'done', 0)
    expect(fakeDb.requests).toHaveLength(1)
    expect(fakeDb.requests[0]).toMatchObject({
      table: 'set_column_positions',
      action: 'rpc',
      payload: { p_board_id: 'board', p_column_ids: ['done', 'todo', 'doing'] },
    })
  })

  it('does nothing when dropped where it started', () => {
    const before = store().boards
    store().moveColumn('board', 'doing', 1)
    expect(store().boards).toBe(before)
    expect(fakeDb.requests).toHaveLength(0)
  })

  it('does nothing for a column that does not exist', () => {
    store().moveColumn('board', 'nope', 0)
    expect(fakeDb.requests).toHaveLength(0)
  })

  it('does nothing for a board that does not exist', () => {
    store().moveColumn('nope', 'todo', 2)
    expect(fakeDb.requests).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// When a save fails (issue #3)
// ---------------------------------------------------------------------------

describe('when a save fails', () => {
  it('puts a moved card back and shows a toast', async () => {
    fakeDb.nextError = { message: 'network down' }
    store().moveCard('a', 'doing', 0)

    // Before the save finishes, the move is already on screen.
    expect(cardIds('doing')).toEqual(['a', 'd', 'e'])

    await flushSaves()
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
    expect(cardIds('doing')).toEqual(['d', 'e'])
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(["Couldn't move the card."])
  })

  it('puts moved columns back and shows a toast', async () => {
    fakeDb.nextError = { message: 'network down' }
    store().moveColumn('board', 'todo', 2)
    await flushSaves()
    expect(columnIds()).toEqual(['todo', 'doing', 'done'])
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(["Couldn't reorder the columns."])
  })

  it('keeps the move and shows no toast when the save succeeds', async () => {
    store().moveCard('a', 'doing', 0)
    await flushSaves()
    expect(cardIds('doing')).toEqual(['a', 'd', 'e'])
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// Saving while offline
//
// With no connection, a save would hang for about 30 seconds before failing.
// So the store checks the browser's online flag first and gives up at once.
// ---------------------------------------------------------------------------

describe('when the browser is offline', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { onLine: false })
    return () => vi.unstubAllGlobals()
  })

  it('puts the change back straight away and says why', async () => {
    store().moveCard('a', 'doing', 0)
    await flushSaves()
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
    expect(cardIds('doing')).toEqual(['d', 'e'])
    expect(useToastStore.getState().toasts.map((t) => [t.message, t.kind])).toEqual([[OFFLINE_SAVE_MESSAGE, 'error']])
  })

  it('never sends the request to the database', async () => {
    store().renameColumn('todo', 'Backlog')
    await flushSaves()
    expect(fakeDb.sent).toHaveLength(0)
  })

  it('puts a deleted card back if the connection is gone when the undo window ends', async () => {
    vi.useFakeTimers()
    try {
      store().deleteCard('b')
      await vi.advanceTimersByTimeAsync(TOAST_DURATION_MS)
      expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
      expect(fakeDb.sent).toHaveLength(0)
      expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual([OFFLINE_SAVE_MESSAGE])
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// Deleting with undo
//
// A delete leaves the screen straight away, but the database delete waits
// until the undo toast closes. These tests use fake timers to skip the wait.
// ---------------------------------------------------------------------------

describe('deleting with undo', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Finish any deletes a test left waiting, so they can't leak into the next test.
    return async () => {
      await vi.runAllTimersAsync()
      vi.useRealTimers()
    }
  })

  const toasts = () => useToastStore.getState().toasts
  const deletes = () => fakeDb.requests.filter((r) => r.action === 'delete')
  /** Clicks the Undo button on the newest toast, like the Toaster does. */
  function clickUndo() {
    const toast = toasts()[toasts().length - 1]
    toast.action!.onClick()
    useToastStore.getState().dismissToast(toast.id)
  }
  /** Lets the undo window run out, then waits for the save. */
  async function waitForUndoWindow() {
    await vi.advanceTimersByTimeAsync(TOAST_DURATION_MS)
  }

  it('removes a card from the screen straight away, but not from the database yet', () => {
    store().deleteCard('b')
    expect(cardIds('todo')).toEqual(['a', 'c'])
    expect(deletes()).toHaveLength(0)
  })

  it('shows a toast with an Undo button', () => {
    store().deleteCard('b')
    expect(toasts().map((t) => [t.message, t.kind, t.action?.label])).toEqual([['Deleted card “Card b”', 'info', 'Undo']])
  })

  it('deletes the card from the database when the undo window ends', async () => {
    store().deleteCard('b')
    await waitForUndoWindow()
    expect(deletes()).toEqual([{ table: 'cards', action: 'delete', payload: undefined, filters: { id: 'b' } }])
    expect(toasts()).toHaveLength(0)
  })

  it('puts the card back in the same place on undo, and never touches the database', async () => {
    store().deleteCard('b')
    clickUndo()
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
    await waitForUndoWindow()
    expect(deletes()).toHaveLength(0)
  })

  it('restores a column with all its cards on undo', async () => {
    store().deleteColumn('doing')
    expect(columnIds()).toEqual(['todo', 'done'])
    expect(toasts()[0].message).toBe('Deleted column “Doing” and 2 cards')
    clickUndo()
    expect(columnIds()).toEqual(['todo', 'doing', 'done'])
    expect(cardIds('doing')).toEqual(['d', 'e'])
    await waitForUndoWindow()
    expect(deletes()).toHaveLength(0)
  })

  it('restores a board and switches back to it on undo', () => {
    useBoardStore.setState({
      boards: [makeBoard(), { id: 'other', title: 'Other', createdAt: '', columns: [] }],
      activeBoardId: 'board',
    })
    store().deleteBoard('board')
    expect(store().boards.map((b) => b.id)).toEqual(['other'])
    clickUndo()
    expect(store().boards.map((b) => b.id)).toEqual(['board', 'other'])
    expect(store().activeBoardId).toBe('board')
  })

  it('keeps other changes made during the undo window', () => {
    store().deleteCard('b')
    store().moveCard('d', 'done', 0)
    clickUndo()
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
    expect(cardIds('done')).toEqual(['d'])
  })

  it('cannot undo a card whose column was deleted too, so the card delete still happens', async () => {
    store().deleteCard('d')
    store().deleteColumn('doing')
    // Undo the card (the older toast). Its column is gone, so it can't come back.
    const cardToast = toasts()[0]
    cardToast.action!.onClick()
    expect(columnIds()).toEqual(['todo', 'done'])
    await waitForUndoWindow()
    expect(deletes().map((r) => r.table).sort()).toEqual(['cards', 'columns'])
  })

  it('puts the card back with an error toast if the database delete fails', async () => {
    fakeDb.nextError = { message: 'network down' }
    store().deleteCard('b')
    await waitForUndoWindow()
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
    expect(toasts().map((t) => [t.message, t.kind])).toEqual([["Couldn't delete the card.", 'error']])
  })

  it('finishes waiting deletes before signing out', async () => {
    store().deleteCard('b')
    await store().signOut()
    expect(deletes()).toHaveLength(1)
    expect(fakeDb.signedOut).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Card history (issue #45)
// ---------------------------------------------------------------------------

/** The history rows sent to the database, as [card_id, kind, details]. */
function activitySent() {
  return fakeDb.sent
    .filter((r) => r.table === 'card_activity')
    .flatMap((r) => r.payload as { card_id: string; kind: string; details: unknown }[])
    .map((row) => [row.card_id, row.kind, row.details])
}

describe('card history', () => {
  it('records a move to another column, with the column names', async () => {
    store().moveCard('b', 'doing', 0)
    await flushSaves()
    expect(activitySent()).toEqual([['b', 'moved', { from: 'To Do', to: 'Doing' }]])
  })

  it('does not record a new position in the same column', async () => {
    store().moveCard('a', 'todo', 2)
    await flushSaves()
    expect(activitySent()).toEqual([])
  })

  it('records nothing when the change itself fails to save', async () => {
    fakeDb.nextError = new Error('down')
    store().moveCard('b', 'doing', 0)
    await flushSaves()
    expect(activitySent()).toEqual([])
  })

  it('keeps the change when only the history fails to save', async () => {
    fakeDb.failingTables.add('card_activity')
    store().moveCard('b', 'doing', 0)
    await flushSaves()
    expect(cardIds('doing')).toEqual(['b', 'd', 'e'])
    expect(useToastStore.getState().toasts).toEqual([])
  })

  it('records which fields an edit changed', async () => {
    store().updateCard('a', { title: 'Renamed', priority: 'high' })
    await flushSaves()
    expect(activitySent()).toEqual([['a', 'edited', { fields: ['title', 'priority'] }]])
  })

  it('records nothing for a Save that changed nothing', async () => {
    store().updateCard('a', { title: 'Card a', description: undefined })
    await flushSaves()
    expect(activitySent()).toEqual([])
  })

  it('records an archive, and a restore from the archive', async () => {
    store().archiveCard('a')
    await flushSaves()
    store().restoreArchivedCard('a')
    await flushSaves()
    expect(activitySent()).toEqual([['a', 'archived', {}], ['a', 'restored', {}]])
  })
})

// ---------------------------------------------------------------------------
// Refreshing when the tab comes back
// ---------------------------------------------------------------------------

describe('refreshBoards', () => {
  // The database as another device left it: card "a" moved to Doing, a new card "z".
  function changedElsewhere() {
    fakeDb.rows = {
      boards: [{ id: 'board', title: 'Test board', created_at: '2026-01-01T00:00:00.000Z' }],
      columns: [
        { id: 'todo', board_id: 'board', title: 'To Do', order: 0, is_done: false, card_limit: null },
        { id: 'doing', board_id: 'board', title: 'Doing', order: 1, is_done: false, card_limit: null },
      ],
      cards: [
        { id: 'b', column_id: 'todo', title: 'Card b', order: 0, created_at: '2026-01-01T00:00:00.000Z' },
        { id: 'a', column_id: 'doing', title: 'Card a', order: 0, created_at: '2026-01-01T00:00:00.000Z' },
        { id: 'z', column_id: 'doing', title: 'Card z', order: 1, created_at: '2026-01-01T00:00:00.000Z' },
      ],
    }
  }

  it('shows changes made on another device', async () => {
    changedElsewhere()
    await store().refreshBoards()
    expect(cardIds('todo')).toEqual(['b'])
    expect(cardIds('doing')).toEqual(['a', 'z'])
    expect(store().activeBoardId).toBe('board')
  })

  it('waits while a save is still in progress', async () => {
    store().renameBoard('board', 'Renamed')
    changedElsewhere()
    await store().refreshBoards()
    expect(board().title).toBe('Renamed')
    expect(cardIds('todo')).toEqual(['a', 'b', 'c'])
  })

  it('waits while a delete can still be undone, so the card stays deleted on screen', async () => {
    store().deleteCard('a')
    await flushSaves()
    changedElsewhere()
    await store().refreshBoards()
    expect(cardIds('doing')).toEqual(['d', 'e'])
  })
})
