import type { Board, Card, Column } from './data'

// Put a deleted card, column or board back where it was, for "Undo".
//
// Each function returns the new list of boards, or null if the item can't go
// back because what it belonged to has gone too (e.g. undoing a card delete
// after its column was also deleted). The index is clamped, so the item still
// lands somewhere sensible if the list got shorter in the meantime.

function insertAt<T>(list: T[], item: T, index: number): T[] {
  const at = Math.max(0, Math.min(index, list.length))
  return [...list.slice(0, at), item, ...list.slice(at)]
}

export function restoreCard(boards: Board[], card: Card, index: number): Board[] | null {
  const hasColumn = boards.some((b) => b.columns.some((c) => c.id === card.columnId))
  if (!hasColumn) return null
  return boards.map((b) => ({
    ...b,
    columns: b.columns.map((c) => (c.id === card.columnId ? { ...c, cards: insertAt(c.cards, card, index) } : c)),
  }))
}

export function restoreColumn(boards: Board[], column: Column, index: number): Board[] | null {
  if (!boards.some((b) => b.id === column.boardId)) return null
  return boards.map((b) => (b.id === column.boardId ? { ...b, columns: insertAt(b.columns, column, index) } : b))
}

export function restoreBoard(boards: Board[], board: Board, index: number): Board[] {
  return insertAt(boards, board, index)
}
