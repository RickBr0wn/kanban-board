import type { Board, LabelColor, Priority } from '@/lib/data'

export type BoardFilters = {
  query: string
  labels: LabelColor[]
  priorities: Priority[]
}

export const NO_FILTERS: BoardFilters = { query: '', labels: [], priorities: [] }

export function hasActiveFilters(filters: BoardFilters) {
  return Boolean(filters.query || filters.labels.length > 0 || filters.priorities.length > 0)
}

/**
 * Whether `text` contains the search query, ignoring case. An empty query
 * matches nothing, so the card face highlights nothing when not searching.
 */
export function matchesQuery(text: string | undefined, query: string): boolean {
  return query !== '' && (text?.toLowerCase().includes(query.toLowerCase()) ?? false)
}

/**
 * Returns a copy of the board showing only the cards that match.
 *
 * - Text matches the title, the description or any checklist item, ignoring case.
 * - Labels: a card matches if it has ANY of the chosen labels.
 * - Priorities: a card matches if its priority is one of the chosen ones.
 * - A card must pass all three. An empty filter lets everything through.
 *
 * Columns are always kept, even when no cards in them match.
 */
export function filterBoard(board: Board, filters: BoardFilters): Board {
  if (!hasActiveFilters(filters)) return board
  const q = filters.query

  return {
    ...board,
    columns: board.columns.map((col) => ({
      ...col,
      cards: col.cards.filter((card) => {
        const matchesText =
          !q ||
          matchesQuery(card.title, q) ||
          matchesQuery(card.description, q) ||
          (card.checklist?.some((item) => matchesQuery(item.text, q)) ?? false)
        const matchesLabel =
          filters.labels.length === 0 || filters.labels.some((l) => card.labels?.includes(l))
        const matchesPriority =
          filters.priorities.length === 0 ||
          (card.priority !== undefined && filters.priorities.includes(card.priority))
        return matchesText && matchesLabel && matchesPriority
      }),
    })),
  }
}

/** Adds the item if it is missing, removes it if it is there. */
export function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}
