import type { Board } from '@/lib/data'

/** What a finished drag should do, or null for nothing. */
export type DropAction =
  | { type: 'moveColumn'; columnId: string; toIndex: number }
  | { type: 'moveCard'; cardId: string; toColumnId: string; toIndex: number }
  | null

/**
 * Works out where a dragged card or column should land.
 *
 * dnd-kit tells us two ids: the thing being dragged (activeId) and the thing
 * it was dropped on (overId). That might be a column or a card, so this
 * function turns it into a column and a position.
 *
 * - Column dropped on a column, or on a card in it: take that column's place.
 * - Card dropped on a card: take that card's place in its column.
 * - Card dropped on a different column's empty space: go to the end of it.
 * - Card dropped on its own column's empty space: nothing.
 */
export function resolveDrop(
  board: Board,
  dragType: 'card' | 'column',
  activeId: string,
  overId: string | null
): DropAction {
  if (overId === null || activeId === overId) return null

  const columnContainingCard = (cardId: string) =>
    board.columns.find((c) => c.cards.some((card) => card.id === cardId))

  if (dragType === 'column') {
    const target = board.columns.find((c) => c.id === overId) ?? columnContainingCard(overId)
    if (!target) return null
    const toIndex = board.columns.findIndex((c) => c.id === target.id)
    return { type: 'moveColumn', columnId: activeId, toIndex }
  }

  const sourceColumn = columnContainingCard(activeId)
  if (!sourceColumn) return null

  const droppedOnColumn = board.columns.find((c) => c.id === overId)
  if (droppedOnColumn) {
    if (droppedOnColumn.id === sourceColumn.id) return null
    return { type: 'moveCard', cardId: activeId, toColumnId: droppedOnColumn.id, toIndex: droppedOnColumn.cards.length }
  }

  const targetColumn = columnContainingCard(overId)
  if (!targetColumn) return null
  const toIndex = targetColumn.cards.findIndex((card) => card.id === overId)
  return { type: 'moveCard', cardId: activeId, toColumnId: targetColumn.id, toIndex }
}
