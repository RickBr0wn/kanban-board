import { describe, it, expect } from 'vitest'
import type { Board, Card } from '@/lib/data'
import { filterBoard, hasActiveFilters, matchesQuery, toggle, NO_FILTERS } from '@/lib/boardFilters'

function card(id: string, extra: Partial<Card> = {}): Card {
  return { id, columnId: 'todo', title: `Card ${id}`, order: 0, createdAt: '', ...extra }
}

const board: Board = {
  id: 'board',
  title: 'Test board',
  createdAt: '',
  columns: [
    {
      id: 'todo',
      boardId: 'board',
      title: 'To Do',
      order: 0,
      cards: [
        card('a', { title: 'Fix login bug', labels: ['red'], priority: 'high' }),
        card('b', { title: 'Write docs', description: 'Explain the LOGIN flow', labels: ['blue'] }),
        card('c', { title: 'Plan sprint', labels: ['red', 'blue'], priority: 'low' }),
        card('d', {
          title: 'Release',
          checklist: [
            { id: 'd1', text: 'Deploy to Vercel', done: false },
            { id: 'd2', text: 'Tell the team', done: true },
          ],
        }),
      ],
    },
    { id: 'empty', boardId: 'board', title: 'Empty', order: 1, cards: [] },
  ],
}

/** Ids of the cards left in the first column. */
function visible(filtered: Board) {
  return filtered.columns[0].cards.map((c) => c.id)
}

describe('filterBoard', () => {
  it('returns the same board when no filters are set', () => {
    expect(filterBoard(board, NO_FILTERS)).toBe(board)
  })

  it('matches text in the title or description, ignoring case', () => {
    expect(visible(filterBoard(board, { ...NO_FILTERS, query: 'login' }))).toEqual(['a', 'b'])
  })

  it('matches text in checklist items, ignoring case', () => {
    expect(visible(filterBoard(board, { ...NO_FILTERS, query: 'VERCEL' }))).toEqual(['d'])
  })

  it('matches cards with any of the chosen labels', () => {
    expect(visible(filterBoard(board, { ...NO_FILTERS, labels: ['red'] }))).toEqual(['a', 'c'])
    expect(visible(filterBoard(board, { ...NO_FILTERS, labels: ['red', 'blue'] }))).toEqual(['a', 'b', 'c'])
  })

  it('matches cards with one of the chosen priorities, skipping cards with none', () => {
    expect(visible(filterBoard(board, { ...NO_FILTERS, priorities: ['high', 'low'] }))).toEqual(['a', 'c'])
  })

  it('requires a card to pass every filter that is set', () => {
    expect(visible(filterBoard(board, { query: 'login', labels: ['red'], priorities: [] }))).toEqual(['a'])
  })

  it('keeps every column, even ones with no matching cards', () => {
    const filtered = filterBoard(board, { ...NO_FILTERS, query: 'nothing matches this' })
    expect(filtered.columns.map((c) => c.id)).toEqual(['todo', 'empty'])
    expect(visible(filtered)).toEqual([])
  })
})

describe('matchesQuery', () => {
  it('matches part of the text, ignoring case', () => {
    expect(matchesQuery('Deploy to Vercel', 'vercel')).toBe(true)
    expect(matchesQuery('Deploy to Vercel', 'netlify')).toBe(false)
  })

  it('never matches an empty query, so nothing is highlighted when not searching', () => {
    expect(matchesQuery('Deploy to Vercel', '')).toBe(false)
  })
})

describe('hasActiveFilters', () => {
  it('is false with nothing set and true with anything set', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...NO_FILTERS, query: 'x' })).toBe(true)
    expect(hasActiveFilters({ ...NO_FILTERS, labels: ['red'] })).toBe(true)
    expect(hasActiveFilters({ ...NO_FILTERS, priorities: ['low'] })).toBe(true)
  })
})

describe('toggle', () => {
  it('adds a missing item and removes a present one', () => {
    expect(toggle(['red'], 'blue')).toEqual(['red', 'blue'])
    expect(toggle(['red', 'blue'], 'red')).toEqual(['blue'])
  })
})
