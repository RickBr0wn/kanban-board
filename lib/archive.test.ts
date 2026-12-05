import { describe, it, expect } from 'vitest'
import type { Board, Card, Column } from '@/lib/data'
import {
  archiveInBoards, archivedCount, archivedGroups, nextOrder, removeArchived, restoreArchived, splitArchived,
  unarchiveInBoards,
} from '@/lib/archive'

function card(id: string, order: number, extra: Partial<Card> = {}, columnId = 'todo'): Card {
  return { id, columnId, title: id, order, createdAt: '', ...extra }
}

function column(id: string, cards: Card[], archivedCards: Card[] = []): Column {
  return { id, boardId: 'b1', title: id, order: 0, cards, archivedCards }
}

function board(columns: Column[]): Board {
  return { id: 'b1', title: 'b1', createdAt: '', columns }
}

const boards = [
  board([
    column('todo', [card('a', 0), card('b', 2)], [card('old', 1, { archivedAt: '2026-12-01T00:00:00Z' })]),
    column('done', [], [], ),
  ]),
]

describe('nextOrder', () => {
  it('is 0 for an empty column', () => {
    expect(nextOrder([])).toBe(0)
  })

  it('is one past the highest position, even with gaps', () => {
    // Two cards with positions 0 and 2: "number of cards" would give 2, a clash.
    expect(nextOrder([card('a', 0), card('b', 2)])).toBe(3)
  })
})

describe('splitArchived', () => {
  it('separates archived cards from those on the board', () => {
    const result = splitArchived([card('a', 0), card('x', 1, { archivedAt: '2026-12-01T00:00:00Z' })])
    expect(result.cards.map((c) => c.id)).toEqual(['a'])
    expect(result.archivedCards.map((c) => c.id)).toEqual(['x'])
  })
})

describe('archiveInBoards', () => {
  it('moves the card from the board to the archive with its date', () => {
    const result = archiveInBoards(boards, 'a', '2026-12-05T00:00:00Z')!
    const todo = result[0].columns[0]
    expect(todo.cards.map((c) => c.id)).toEqual(['b'])
    expect(todo.archivedCards?.map((c) => c.id)).toEqual(['old', 'a'])
    expect(todo.archivedCards?.[1].archivedAt).toBe('2026-12-05T00:00:00Z')
  })

  it('returns null for a card that is not on the board', () => {
    expect(archiveInBoards(boards, 'old', 'x')).toBeNull()
    expect(archiveInBoards(boards, 'missing', 'x')).toBeNull()
  })

  it('does not change the original boards', () => {
    archiveInBoards(boards, 'a', 'x')
    expect(boards[0].columns[0].cards).toHaveLength(2)
  })
})

describe('unarchiveInBoards', () => {
  it('puts the card at the bottom of its column, after the highest position', () => {
    const result = unarchiveInBoards(boards, 'old')!
    const todo = result.boards[0].columns[0]
    expect(result.order).toBe(3)
    expect(todo.cards.map((c) => c.id)).toEqual(['a', 'b', 'old'])
    expect(todo.cards[2].order).toBe(3)
    expect('archivedAt' in todo.cards[2]).toBe(false)
    expect(todo.archivedCards).toEqual([])
  })

  it('returns null for a card that is not archived', () => {
    expect(unarchiveInBoards(boards, 'a')).toBeNull()
  })
})

describe('removeArchived and restoreArchived', () => {
  it('removes an archived card and can put it back', () => {
    const removed = removeArchived(boards, 'old')!
    expect(removed[0].columns[0].archivedCards).toEqual([])
    const restored = restoreArchived(removed, boards[0].columns[0].archivedCards![0])!
    expect(restored[0].columns[0].archivedCards?.map((c) => c.id)).toEqual(['old'])
  })

  it('cannot remove a card that is on the board', () => {
    expect(removeArchived(boards, 'a')).toBeNull()
  })

  it('cannot restore into a column that has gone', () => {
    expect(restoreArchived(boards, card('x', 0, { archivedAt: 'x' }, 'deleted'))).toBeNull()
  })
})

describe('archivedGroups and archivedCount', () => {
  const b = board([
    column('todo', [], [
      card('older', 0, { archivedAt: '2026-12-01T00:00:00Z' }),
      card('newer', 1, { archivedAt: '2026-12-04T00:00:00Z' }),
    ]),
    column('empty', [card('a', 0)]),
    column('done', [], [card('d', 0, { archivedAt: '2026-12-02T00:00:00Z' }, 'done')]),
  ])

  it('groups by column, newest first, skipping columns with none', () => {
    const groups = archivedGroups(b)
    expect(groups.map((g) => g.column.id)).toEqual(['todo', 'done'])
    expect(groups[0].cards.map((c) => c.id)).toEqual(['newer', 'older'])
  })

  it('counts every archived card on the board', () => {
    expect(archivedCount(b)).toBe(3)
  })
})
