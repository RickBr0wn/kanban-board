import { describe, it, expect } from 'vitest'
import type { Card } from './data'
import {
  activityFromRow, activityText, activityTimeline, activityToRow, describeEdit, type ActivityEntry,
} from './activity'

const card: Card = {
  id: 'card',
  columnId: 'todo',
  title: 'Write report',
  description: 'First draft',
  dueDate: '2026-12-10',
  priority: 'high',
  labels: ['red', 'blue'],
  checklist: [
    { id: '1', text: 'Outline', done: true },
    { id: '2', text: 'Write tests', done: false },
  ],
  order: 0,
  createdAt: '2026-12-01T09:00:00.000Z',
}

// What the card modal sends when Save is pressed with nothing changed.
const unchanged = {
  title: card.title,
  description: card.description,
  dueDate: card.dueDate,
  priority: card.priority,
  labels: card.labels,
  checklist: card.checklist,
}

describe('describeEdit', () => {
  it('returns null when Save is pressed with nothing changed', () => {
    expect(describeEdit(card, unchanged)).toBeNull()
  })

  it('names each field that changed', () => {
    expect(describeEdit(card, { ...unchanged, title: 'Final report', dueDate: undefined })).toEqual({
      kind: 'edited',
      fields: ['title', 'dueDate'],
    })
  })

  it('treats a missing field and an empty one as the same', () => {
    const bare: Card = { id: 'x', columnId: 'todo', title: 'Bare', order: 0, createdAt: card.createdAt }
    expect(describeEdit(bare, { title: 'Bare', description: undefined, labels: undefined, checklist: [] })).toBeNull()
  })

  it('ignores an empty title, as the save does', () => {
    expect(describeEdit(card, { title: '' })).toBeNull()
  })

  it('ignores labels picked in a different order', () => {
    expect(describeEdit(card, { labels: ['blue', 'red'] })).toBeNull()
  })

  it('names the item when one checklist item is ticked', () => {
    const checklist = card.checklist!.map((i) => (i.id === '2' ? { ...i, done: true } : i))
    expect(describeEdit(card, { checklist })).toEqual({ kind: 'edited', fields: ['checklist'], ticked: 'Write tests' })
  })

  it('names the item when one checklist item is unticked', () => {
    const checklist = card.checklist!.map((i) => (i.id === '1' ? { ...i, done: false } : i))
    expect(describeEdit(card, { checklist })).toEqual({ kind: 'edited', fields: ['checklist'], unticked: 'Outline' })
  })

  it('just says the checklist changed when an item is added', () => {
    const checklist = [...card.checklist!, { id: '3', text: 'Proofread', done: false }]
    expect(describeEdit(card, { checklist })).toEqual({ kind: 'edited', fields: ['checklist'] })
  })

  it('does not name a ticked item when other fields changed too', () => {
    const checklist = card.checklist!.map((i) => (i.id === '2' ? { ...i, done: true } : i))
    expect(describeEdit(card, { title: 'New', checklist })).toEqual({ kind: 'edited', fields: ['title', 'checklist'] })
  })
})

describe('activityText', () => {
  const at = '2026-12-06T09:00:00.000Z'
  it.each<[ActivityEntry, string]>([
    [{ kind: 'created', at }, 'Created'],
    [{ kind: 'moved', from: 'To Do', to: 'Done', at }, 'Moved from To Do to Done'],
    [{ kind: 'archived', at }, 'Archived'],
    [{ kind: 'restored', at }, 'Restored'],
    [{ kind: 'edited', fields: ['title'], at }, 'Changed the title'],
    [{ kind: 'edited', fields: ['title', 'dueDate'], at }, 'Changed the title and due date'],
    [{ kind: 'edited', fields: ['title', 'priority', 'labels'], at }, 'Changed the title, priority and labels'],
    [{ kind: 'edited', fields: ['checklist'], ticked: 'Write tests', at }, 'Ticked “Write tests”'],
    [{ kind: 'edited', fields: ['checklist'], unticked: 'Outline', at }, 'Unticked “Outline”'],
  ])('%o reads "%s"', (entry, text) => {
    expect(activityText(entry)).toBe(text)
  })
})

describe('rows', () => {
  const row = (kind: string, details: unknown) => ({ id: 'r', card_id: 'card', kind, details, created_at: '2026-12-06T09:00:00.000Z' })

  it('round-trips an event through a row', () => {
    const { kind, details } = activityToRow('card', { kind: 'moved', from: 'To Do', to: 'Done' })
    expect(activityFromRow(row(kind, details))).toEqual({ kind: 'moved', from: 'To Do', to: 'Done', at: '2026-12-06T09:00:00.000Z' })
  })

  it('skips a row of a kind it does not know', () => {
    expect(activityFromRow(row('renamed', {}))).toBeNull()
  })

  it('skips a move with its column names missing', () => {
    expect(activityFromRow(row('moved', { from: 'To Do' }))).toBeNull()
  })

  it('drops field names it does not know', () => {
    expect(activityFromRow(row('edited', { fields: ['title', 'colour'] }))).toMatchObject({ fields: ['title'] })
  })
})

describe('activityTimeline', () => {
  it('puts the newest first and ends with Created', () => {
    const older: ActivityEntry = { kind: 'archived', at: '2026-12-02T00:00:00.000Z' }
    const newer: ActivityEntry = { kind: 'restored', at: '2026-12-03T00:00:00.000Z' }
    expect(activityTimeline([older, newer], card.createdAt).map((e) => e.kind)).toEqual(['restored', 'archived', 'created'])
  })
})
