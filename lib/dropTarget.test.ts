import { describe, it, expect } from 'vitest'
import type { Board, Card } from '@/lib/data'
import { resolveDrop } from '@/lib/dropTarget'

// To Do: a, b, c    Doing: d, e    Done: (empty)
function card(id: string, columnId: string): Card {
  return { id, columnId, title: id, order: 0, createdAt: '' }
}

const board: Board = {
  id: 'board',
  title: 'Test board',
  createdAt: '',
  columns: [
    { id: 'todo', boardId: 'board', title: 'To Do', order: 0, cards: [card('a', 'todo'), card('b', 'todo'), card('c', 'todo')] },
    { id: 'doing', boardId: 'board', title: 'Doing', order: 1, cards: [card('d', 'doing'), card('e', 'doing')] },
    { id: 'done', boardId: 'board', title: 'Done', order: 2, cards: [] },
  ],
}

describe('dropping a card', () => {
  it('on a card in the same column takes that card’s place', () => {
    expect(resolveDrop(board, 'card', 'a', 'c')).toEqual({ type: 'moveCard', cardId: 'a', toColumnId: 'todo', toIndex: 2 })
  })

  it('on a card in another column takes that card’s place', () => {
    expect(resolveDrop(board, 'card', 'a', 'e')).toEqual({ type: 'moveCard', cardId: 'a', toColumnId: 'doing', toIndex: 1 })
  })

  it('on another column’s empty space goes to the end of it', () => {
    expect(resolveDrop(board, 'card', 'a', 'doing')).toEqual({ type: 'moveCard', cardId: 'a', toColumnId: 'doing', toIndex: 2 })
  })

  it('on an empty column goes to the top of it', () => {
    expect(resolveDrop(board, 'card', 'a', 'done')).toEqual({ type: 'moveCard', cardId: 'a', toColumnId: 'done', toIndex: 0 })
  })

  it('on its own column’s empty space does nothing', () => {
    expect(resolveDrop(board, 'card', 'a', 'todo')).toBeNull()
  })

  it('on itself does nothing', () => {
    expect(resolveDrop(board, 'card', 'a', 'a')).toBeNull()
  })

  it('outside any drop target does nothing', () => {
    expect(resolveDrop(board, 'card', 'a', null)).toBeNull()
  })

  it('that is not on this board does nothing', () => {
    expect(resolveDrop(board, 'card', 'ghost', 'd')).toBeNull()
  })
})

describe('dropping a column', () => {
  it('on another column takes its place', () => {
    expect(resolveDrop(board, 'column', 'todo', 'done')).toEqual({ type: 'moveColumn', columnId: 'todo', toIndex: 2 })
  })

  it('on a card inside another column takes that column’s place', () => {
    expect(resolveDrop(board, 'column', 'done', 'b')).toEqual({ type: 'moveColumn', columnId: 'done', toIndex: 0 })
  })

  it('on something unknown does nothing', () => {
    expect(resolveDrop(board, 'column', 'todo', 'ghost')).toBeNull()
  })
})
