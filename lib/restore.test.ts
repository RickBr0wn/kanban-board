import { describe, it, expect } from 'vitest'
import type { Board, Card, Column } from '@/lib/data'
import { restoreBoard, restoreCard, restoreColumn } from '@/lib/restore'

function card(id: string, columnId = 'todo'): Card {
  return { id, columnId, title: id, order: 0, createdAt: '' }
}

function column(id: string, cards: Card[] = [], boardId = 'b1'): Column {
  return { id, boardId, title: id, order: 0, cards }
}

function board(id: string, columns: Column[] = []): Board {
  return { id, title: id, createdAt: '', columns }
}

const boards = [board('b1', [column('todo', [card('a'), card('c')]), column('done')]), board('b2')]

describe('restoreCard', () => {
  it('puts the card back at its old position', () => {
    const result = restoreCard(boards, card('b'), 1)!
    expect(result[0].columns[0].cards.map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })

  it('puts the card at the end if the column got shorter', () => {
    const result = restoreCard(boards, card('z'), 10)!
    expect(result[0].columns[0].cards.map((c) => c.id)).toEqual(['a', 'c', 'z'])
  })

  it('returns null if the column has gone', () => {
    expect(restoreCard(boards, card('x', 'deleted-column'), 0)).toBeNull()
  })

  it('does not change the original boards', () => {
    restoreCard(boards, card('b'), 1)
    expect(boards[0].columns[0].cards.map((c) => c.id)).toEqual(['a', 'c'])
  })
})

describe('restoreColumn', () => {
  it('puts the column back at its old position, with its cards', () => {
    const result = restoreColumn(boards, column('doing', [card('d', 'doing')]), 1)!
    expect(result[0].columns.map((c) => c.id)).toEqual(['todo', 'doing', 'done'])
    expect(result[0].columns[1].cards.map((c) => c.id)).toEqual(['d'])
  })

  it('returns null if the board has gone', () => {
    expect(restoreColumn(boards, column('x', [], 'deleted-board'), 0)).toBeNull()
  })
})

describe('restoreBoard', () => {
  it('puts the board back at its old position', () => {
    expect(restoreBoard(boards, board('mid'), 1).map((b) => b.id)).toEqual(['b1', 'mid', 'b2'])
  })
})
