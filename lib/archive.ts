import type { Board, Card, Column } from './data'

// Archived cards are hidden from the board but kept. Each column holds them in
// its own `archivedCards` list, apart from `cards`, so everything that works on
// what's on the board (drag and drop, card limits, search, positions) never
// has to skip them.

/** The position for a card added at the bottom of a list: one past the highest. */
export function nextOrder(cards: Card[]): number {
  return cards.reduce((max, c) => Math.max(max, c.order + 1), 0)
}

/**
 * The position for a new card at the bottom of a column. Counts archived cards
 * too, so a card added while others are archived never shares a position with
 * them when they come back (e.g. after undoing "archive all").
 */
export function nextOrderInColumn(column: Column): number {
  return nextOrder([...column.cards, ...(column.archivedCards ?? [])])
}

/** Splits a column's cards into those on the board and those archived. */
export function splitArchived(cards: Card[]): { cards: Card[]; archivedCards: Card[] } {
  return {
    cards: cards.filter((c) => !c.archivedAt),
    archivedCards: cards.filter((c) => c.archivedAt),
  }
}

/** One column's archived cards, newest first, for the archive panel. */
export type ArchivedGroup = { column: Column; cards: Card[] }

/** The board's archived cards grouped by column, leaving out columns with none. */
export function archivedGroups(board: Board): ArchivedGroup[] {
  return board.columns
    .filter((c) => (c.archivedCards?.length ?? 0) > 0)
    .map((column) => ({
      column,
      cards: [...(column.archivedCards ?? [])].sort((a, b) =>
        (b.archivedAt ?? '').localeCompare(a.archivedAt ?? '')
      ),
    }))
}

export function archivedCount(board: Board): number {
  return board.columns.reduce((n, c) => n + (c.archivedCards?.length ?? 0), 0)
}

/** Moves a card from a column's board list to its archive. Returns null if it isn't on the board. */
export function archiveInBoards(boards: Board[], cardId: string, archivedAt: string): Board[] | null {
  let found = false
  const result = boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) => {
      const card = c.cards.find((k) => k.id === cardId)
      if (!card) return c
      found = true
      return {
        ...c,
        cards: c.cards.filter((k) => k.id !== cardId),
        archivedCards: [...(c.archivedCards ?? []), { ...card, archivedAt }],
      }
    }),
  }))
  return found ? result : null
}

/**
 * Moves an archived card back to the bottom of its column. Returns the new
 * boards and the card's new position, or null if it isn't in the archive.
 */
export function unarchiveInBoards(boards: Board[], cardId: string): { boards: Board[]; order: number } | null {
  let order: number | null = null
  const result = boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) => {
      const card = c.archivedCards?.find((k) => k.id === cardId)
      if (!card) return c
      order = nextOrderInColumn(c)
      // Leave archivedAt off entirely rather than setting it to undefined.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { archivedAt, ...rest } = card
      return {
        ...c,
        cards: [...c.cards, { ...rest, order }],
        archivedCards: (c.archivedCards ?? []).filter((k) => k.id !== cardId),
      }
    }),
  }))
  return order === null ? null : { boards: result, order }
}

/** Removes a card from its column's archive. Returns null if it isn't there. */
export function removeArchived(boards: Board[], cardId: string): Board[] | null {
  let found = false
  const result = boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) => {
      if (!c.archivedCards?.some((k) => k.id === cardId)) return c
      found = true
      return { ...c, archivedCards: c.archivedCards.filter((k) => k.id !== cardId) }
    }),
  }))
  return found ? result : null
}

/** Puts a permanently-deleted archived card back, for Undo. Null if its column has gone. */
export function restoreArchived(boards: Board[], card: Card): Board[] | null {
  if (!boards.some((b) => b.columns.some((c) => c.id === card.columnId))) return null
  return boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) =>
      c.id === card.columnId ? { ...c, archivedCards: [...(c.archivedCards ?? []), card] } : c
    ),
  }))
}

/**
 * Archives every card on the board in one column. Returns the new boards and
 * the cards that were archived (as they were, for Undo), or null if the column
 * has gone or has no cards.
 */
export function archiveColumnInBoards(
  boards: Board[], columnId: string, archivedAt: string
): { boards: Board[]; archived: Card[] } | null {
  const column = boards.flatMap((b) => b.columns).find((c) => c.id === columnId)
  if (!column || column.cards.length === 0) return null
  const archived = column.cards
  const result = boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) =>
      c.id !== columnId
        ? c
        : {
            ...c,
            cards: [],
            archivedCards: [...(c.archivedCards ?? []), ...archived.map((k) => ({ ...k, archivedAt }))],
          }
    ),
  }))
  return { boards: result, archived }
}

/**
 * Undoes archiveColumnInBoards: takes the cards back out of the archive and
 * merges them with any cards added since, sorted by position. Cards that are
 * no longer archived (restored or deleted meanwhile) are left alone. Returns
 * null if the column has gone.
 */
export function unarchiveColumnInBoards(boards: Board[], columnId: string, cards: Card[]): Board[] | null {
  const column = boards.flatMap((b) => b.columns).find((c) => c.id === columnId)
  if (!column) return null
  const stillArchived = new Set((column.archivedCards ?? []).map((k) => k.id))
  const back = cards.filter((k) => stillArchived.has(k.id))
  const backIds = new Set(back.map((k) => k.id))
  return boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) =>
      c.id !== columnId
        ? c
        : {
            ...c,
            cards: [...c.cards, ...back].sort((x, y) => x.order - y.order),
            archivedCards: (c.archivedCards ?? []).filter((k) => !backIds.has(k.id)),
          }
    ),
  }))
}
