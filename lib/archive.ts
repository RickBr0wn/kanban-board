import type { Board, Card, Column } from './data'

// Archived cards are hidden from the board but kept. Each column holds them in
// its own `archivedCards` list, apart from `cards`, so everything that works on
// what's on the board (drag and drop, card limits, search, positions) never
// has to skip them.

/** The position for a card added at the bottom of a list: one past the highest. */
export function nextOrder(cards: Card[]): number {
  return cards.reduce((max, c) => Math.max(max, c.order + 1), 0)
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
      order = nextOrder(c.cards)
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
