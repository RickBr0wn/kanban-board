import { describe, it, expect } from 'vitest'
import type { Board } from '@/lib/data'
import { exportFileName, parseExportFile, toExportFile, toNewBoards } from '@/lib/boardTransfer'

const now = new Date('2026-12-05T12:00:00.000Z')

const board: Board = {
  id: 'b1',
  title: 'Work Stuff!',
  createdAt: '2026-01-01T00:00:00.000Z',
  columns: [
    {
      id: 'c1',
      boardId: 'b1',
      title: 'To do',
      order: 0,
      cards: [
        {
          id: 'k1',
          columnId: 'c1',
          title: 'Write tests',
          description: 'All of them',
          dueDate: '2026-12-10',
          priority: 'high',
          labels: ['red', 'blue'],
          checklist: [
            { id: 'i1', text: 'Unit tests', done: true },
            { id: 'i2', text: 'Integration tests', done: false },
          ],
          order: 0,
          createdAt: '2026-02-01T00:00:00.000Z',
        },
        { id: 'k2', columnId: 'c1', title: 'Plain card', description: '', labels: [], order: 1, createdAt: '2026-02-02T00:00:00.000Z' },
      ],
    },
    {
      id: 'c2', boardId: 'b1', title: 'Done', order: 1, isDone: true, cardLimit: 5, cards: [],
      archivedCards: [
        { id: 'k3', columnId: 'c2', title: 'Shipped', order: 0, createdAt: '2026-03-01T00:00:00.000Z', archivedAt: '2026-04-01T00:00:00.000Z' },
      ],
    },
  ],
}

// A valid file with one board, which tests can then break in one place.
function validFile() {
  return JSON.parse(JSON.stringify(toExportFile([board], now)))
}

describe('toExportFile', () => {
  it('leaves out ids and empty fields', () => {
    const file = toExportFile([board], now)
    expect(file.format).toBe('kanban-board')
    expect(file.version).toBe(1)
    expect(JSON.stringify(file)).not.toContain('"id"')
    expect(file.boards[0].columns[0].cards[1]).toEqual({ title: 'Plain card', createdAt: '2026-02-02T00:00:00.000Z' })
    expect(file.boards[0].columns[1].isDone).toBe(true)
    expect(file.boards[0].columns[0].isDone).toBe(false)
    expect(file.boards[0].columns[1].cardLimit).toBe(5)
    expect(file.boards[0].columns[1].cards).toEqual([
      { title: 'Shipped', createdAt: '2026-03-01T00:00:00.000Z', archivedAt: '2026-04-01T00:00:00.000Z' },
    ])
    expect('archivedAt' in file.boards[0].columns[0].cards[0]).toBe(false)
    expect('cardLimit' in file.boards[0].columns[0]).toBe(false)
    expect(file.boards[0].columns[0].cards[0].checklist).toEqual([
      { text: 'Unit tests', done: true },
      { text: 'Integration tests', done: false },
    ])
  })
})

describe('exportFileName', () => {
  it('names a single board after its title', () => {
    expect(exportFileName([board], now)).toBe('work-stuff-2026-12-05.json')
  })

  it('uses a general name for several boards', () => {
    expect(exportFileName([board, board], now)).toBe('kanban-boards-2026-12-05.json')
  })

  it('falls back to "board" when the title has no usable characters', () => {
    expect(exportFileName([{ ...board, title: '🎉🎉' }], now)).toBe('board-2026-12-05.json')
  })
})

describe('parseExportFile', () => {
  it('reads back what was exported', () => {
    const result = parseExportFile(JSON.stringify(toExportFile([board], now)))
    expect(result).toEqual({ ok: true, boards: toExportFile([board], now).boards })
  })

  it('refuses text that is not JSON', () => {
    expect(parseExportFile('hello')).toMatchObject({ ok: false, error: expect.stringContaining('valid JSON') })
  })

  it('refuses JSON that is not an export', () => {
    expect(parseExportFile('{"name": "package"}')).toMatchObject({ ok: false, error: "That file isn't a board export." })
    expect(parseExportFile('[]')).toMatchObject({ ok: false })
  })

  it('refuses a file from a newer version', () => {
    const file = { ...validFile(), version: 2 }
    expect(parseExportFile(JSON.stringify(file))).toMatchObject({ ok: false, error: expect.stringContaining('newer version') })
  })

  it('refuses a file with no boards', () => {
    const file = { ...validFile(), boards: [] }
    expect(parseExportFile(JSON.stringify(file))).toMatchObject({ ok: false, error: 'That file has no boards in it.' })
  })

  it('says where the problem is', () => {
    const file = validFile()
    file.boards[0].columns[0].cards[1].priority = 'urgent'
    expect(parseExportFile(JSON.stringify(file))).toEqual({
      ok: false,
      error: "Couldn't import: Board 1, column 1, card 2 has a priority that isn't one of low, medium, high, critical.",
    })
  })

  it.each([
    ['a blank board title', (f: ReturnType<typeof validFile>) => { f.boards[0].title = '  ' }],
    ['a missing column list', (f: ReturnType<typeof validFile>) => { delete f.boards[0].columns }],
    ['a missing card list', (f: ReturnType<typeof validFile>) => { delete f.boards[0].columns[0].cards }],
    ['a bad isDone', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].isDone = 'yes' }],
    ['a card limit of zero', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cardLimit = 0 }],
    ['a card limit that is not a number', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cardLimit = '3' }],
    ['a checklist that is not a list', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0].checklist = 'tick' }],
    ['a checklist item with no text', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0].checklist[0].text = ' ' }],
    ['a checklist item with a bad done', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0].checklist[0].done = 'yes' }],
    ['a bad archive date', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[1].cards[0].archivedAt = 'last week' }],
    ['a bad due date', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0].dueDate = '10/12/2026' }],
    ['an unknown label', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0].labels = ['pink'] }],
    ['a missing creation date', (f: ReturnType<typeof validFile>) => { delete f.boards[0].columns[0].cards[0].createdAt }],
    ['a card that is not an object', (f: ReturnType<typeof validFile>) => { f.boards[0].columns[0].cards[0] = 'card' }],
  ])('refuses %s', (_name, breakIt) => {
    const file = validFile()
    breakIt(file)
    expect(parseExportFile(JSON.stringify(file)).ok).toBe(false)
  })

  it('trims titles, drops duplicate labels and treats null fields as empty', () => {
    const file = validFile()
    const card = file.boards[0].columns[0].cards[0]
    card.title = '  Spaced  '
    card.labels = ['red', 'red']
    card.description = null
    card.priority = null
    card.checklist = null
    const result = parseExportFile(JSON.stringify(file))
    if (!result.ok) throw new Error(result.error)
    expect(result.boards[0].columns[0].cards[0]).toEqual({
      title: 'Spaced',
      dueDate: '2026-12-10',
      labels: ['red'],
      createdAt: '2026-02-01T00:00:00.000Z',
    })
  })
})

describe('toNewBoards', () => {
  let n = 0
  const makeId = () => `new-${++n}`

  it('gives everything fresh ids and links them up', () => {
    n = 0
    const [imported] = toNewBoards(toExportFile([board], now).boards, makeId, now)
    expect(imported.id).toBe('new-1')
    expect(imported.columns.map((c) => c.boardId)).toEqual(['new-1', 'new-1'])
    const column = imported.columns[0]
    expect(column.cards.map((c) => c.columnId)).toEqual([column.id, column.id])
    expect(column.cards.map((c) => c.order)).toEqual([0, 1])
    expect(imported.columns.map((c) => c.order)).toEqual([0, 1])
    const allIds = [imported.id, ...imported.columns.flatMap((c) => [c.id, ...c.cards.map((k) => k.id)])]
    expect(new Set(allIds).size).toBe(allIds.length)
  })

  it('keeps card details and creation dates', () => {
    const [imported] = toNewBoards(toExportFile([board], now).boards, makeId, now)
    expect(imported.columns[0].cards[0]).toMatchObject({
      title: 'Write tests',
      description: 'All of them',
      dueDate: '2026-12-10',
      priority: 'high',
      labels: ['red', 'blue'],
      createdAt: '2026-02-01T00:00:00.000Z',
    })
    expect(imported.columns[1].isDone).toBe(true)
    expect(imported.columns[1].cardLimit).toBe(5)
    expect(imported.columns[0].cards[0].checklist?.map(({ text, done }) => ({ text, done }))).toEqual([
      { text: 'Unit tests', done: true },
      { text: 'Integration tests', done: false },
    ])
    expect(imported.columns[0].cards[1].checklist).toBeUndefined()
    expect(imported.columns[1].cards).toEqual([])
    expect(imported.columns[1].archivedCards?.map((c) => [c.title, c.archivedAt])).toEqual([
      ['Shipped', '2026-04-01T00:00:00.000Z'],
    ])
    expect(imported.columns[0].archivedCards).toEqual([])
    expect(imported.columns[0].cardLimit).toBeUndefined()
  })

  it('gives each board its own creation time, in file order', () => {
    const boards = toNewBoards(toExportFile([board, board], now).boards, makeId, now)
    expect(boards.map((b) => b.createdAt)).toEqual(['2026-12-05T12:00:00.000Z', '2026-12-05T12:00:00.001Z'])
  })
})
