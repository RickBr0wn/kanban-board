import { describe, it, expect } from 'vitest'
import { cardUpdateToRow } from '@/lib/cardUpdate'

describe('cardUpdateToRow', () => {
  it('sends only the fields that were mentioned', () => {
    expect(cardUpdateToRow({ title: 'Renamed' })).toEqual({ title: 'Renamed' })
  })

  it('sends nothing for an empty update', () => {
    expect(cardUpdateToRow({})).toEqual({})
  })

  it('turns cleared fields into empty database values', () => {
    expect(
      cardUpdateToRow({
        description: undefined,
        dueDate: undefined,
        priority: undefined,
        labels: undefined,
        checklist: undefined,
      })
    ).toEqual({ description: null, due_date: null, priority: null, labels: [], checklist: [] })
  })

  it('treats an empty description or due date as cleared', () => {
    expect(cardUpdateToRow({ description: '', dueDate: '' })).toEqual({ description: null, due_date: null })
  })

  it('maps set values to the database column names', () => {
    expect(
      cardUpdateToRow({
        title: 'Card',
        description: 'Notes',
        dueDate: '2026-12-10',
        priority: 'high',
        labels: ['red'],
        checklist: [{ id: 'a', text: 'Step', done: false }],
      })
    ).toEqual({
      title: 'Card',
      description: 'Notes',
      due_date: '2026-12-10',
      priority: 'high',
      labels: ['red'],
      checklist: [{ id: 'a', text: 'Step', done: false }],
    })
  })

  it('never clears the title', () => {
    expect(cardUpdateToRow({ title: undefined })).toEqual({})
    expect(cardUpdateToRow({ title: '' })).toEqual({})
  })
})
