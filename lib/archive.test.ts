import { describe, it, expect } from 'vitest'
import type { Board, Card, Column } from '@/lib/data'
import {
  archiveColumnInBoards, archiveInBoards, archivedCount, archivedGroups, nextOrder, nextOrderInColumn,
  removeArchived, restoreArchived, splitArchived, unarchiveColumnInBoards, unarchiveInBoards,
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

describe('nextOrderInColumn', () => {
  it('counts archived cards, so a new card goes above them too', () => {
    // On the board: nothing. Archived: positions 0 and 1. A new card must not take 0.
    expect(nextOrderInColumn(column('done', [], [card('x', 0), card('y', 1)]))).toBe(2)
  })
})

describe('archiveColumnInBoards and unarchiveColumnInBoards', () => {
  const start = [board([column('done', [card('a', 0), card('b', 1)], [card('old', 5, { archivedAt: 'x' })])])]

  it('archives every card in the column and returns them as they were', () => {
    const result = archiveColumnInBoards(start, 'done', '2026-12-05T00:00:00Z')!
    const done = result.boards[0].columns[0]
    expect(done.cards).toEqual([])
    expect(done.archivedCards?.map((c) => c.id)).toEqual(['old', 'a', 'b'])
    expect(done.archivedCards?.[1].archivedAt).toBe('2026-12-05T00:00:00Z')
    expect(result.archived.map((c) => c.id)).toEqual(['a', 'b'])
    expect('archivedAt' in result.archived[0]).toBe(false)
  })

  it('returns null for an empty or missing column', () => {
    expect(archiveColumnInBoards([board([column('done', [])])], 'done', 'x')).toBeNull()
    expect(archiveColumnInBoards(start, 'gone', 'x')).toBeNull()
  })

  it('undo puts the cards back in order, leaving older archived cards archived', () => {
    const { boards: archived, archived: cards } = archiveColumnInBoards(start, 'done', 'x')!
    const done = unarchiveColumnInBoards(archived, 'done', cards)![0].columns[0]
    expect(done.cards.map((c) => c.id)).toEqual(['a', 'b'])
    expect(done.archivedCards?.map((c) => c.id)).toEqual(['old'])
  })

  it('undo merges with a card added since, by position', () => {
    const { boards: archived, archived: cards } = archiveColumnInBoards(start, 'done', 'x')!
    // A card added after archiving takes a position above every card, archived or not.
    const added = card('new', nextOrderInColumn(archived[0].columns[0]), {}, 'done')
    expect(added.order).toBe(6)
    const withNew = archived.map((b) => ({
      ...b,
      columns: b.columns.map((c) => ({ ...c, cards: [added] })),
    }))
    const done = unarchiveColumnInBoards(withNew, 'done', cards)![0].columns[0]
    expect(done.cards.map((c) => c.id)).toEqual(['a', 'b', 'new'])
  })

  it('undo skips cards restored or deleted in the meantime', () => {
    const { boards: archived, archived: cards } = archiveColumnInBoards(start, 'done', 'x')!
    const withoutA = removeArchived(archived, 'a')!
    const done = unarchiveColumnInBoards(withoutA, 'done', cards)![0].columns[0]
    expect(done.cards.map((c) => c.id)).toEqual(['b'])
  })

  it('undo returns null if the column has gone', () => {
    expect(unarchiveColumnInBoards([board([])], 'done', [])).toBeNull()
  })
})
