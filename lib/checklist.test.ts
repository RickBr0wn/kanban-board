import { describe, it, expect } from 'vitest'
import type { ChecklistItem } from '@/lib/data'
import {
  addItem, checklistProgress, cleanChecklist, editItemText, MAX_ITEM_LENGTH, MAX_ITEMS, removeItem, toggleItem,
} from '@/lib/checklist'

const items: ChecklistItem[] = [
  { id: 'a', text: 'Write notes', done: true },
  { id: 'b', text: 'Tag release', done: false },
  { id: 'c', text: 'Deploy', done: false },
]

describe('checklistProgress', () => {
  it('counts done and total items', () => {
    expect(checklistProgress(items)).toEqual({ done: 1, total: 3 })
  })

  it('is 0 of 0 for no checklist', () => {
    expect(checklistProgress(undefined)).toEqual({ done: 0, total: 0 })
    expect(checklistProgress([])).toEqual({ done: 0, total: 0 })
  })
})

describe('addItem', () => {
  it('adds a trimmed, unticked item at the bottom', () => {
    const result = addItem(items, '  Announce  ', () => 'd')
    expect(result.at(-1)).toEqual({ id: 'd', text: 'Announce', done: false })
    expect(result).toHaveLength(4)
  })

  it('ignores blank text', () => {
    expect(addItem(items, '   ', () => 'd')).toBe(items)
  })

  it('cuts very long text down to the maximum', () => {
    const result = addItem([], 'x'.repeat(MAX_ITEM_LENGTH + 10), () => 'd')
    expect(result[0].text).toHaveLength(MAX_ITEM_LENGTH)
  })

  it('stops adding once the list is full', () => {
    const full = Array.from({ length: MAX_ITEMS }, (_, i) => ({ id: String(i), text: 't', done: false }))
    expect(addItem(full, 'one more', () => 'x')).toBe(full)
  })

  it('does not change the original list', () => {
    addItem(items, 'New', () => 'd')
    expect(items).toHaveLength(3)
  })
})

describe('toggleItem', () => {
  it('flips only the chosen item', () => {
    const result = toggleItem(items, 'b')
    expect(result.map((i) => i.done)).toEqual([true, true, false])
    expect(items[1].done).toBe(false)
  })
})

describe('editItemText', () => {
  it('changes only the chosen item', () => {
    const result = editItemText(items, 'c', 'Deploy to prod')
    expect(result.map((i) => i.text)).toEqual(['Write notes', 'Tag release', 'Deploy to prod'])
  })
})

describe('removeItem', () => {
  it('removes the chosen item', () => {
    expect(removeItem(items, 'a').map((i) => i.id)).toEqual(['b', 'c'])
  })
})

describe('cleanChecklist', () => {
  it('trims text and drops blank items', () => {
    const messy = [
      { id: 'a', text: '  Keep me ', done: true },
      { id: 'b', text: '   ', done: false },
    ]
    expect(cleanChecklist(messy)).toEqual([{ id: 'a', text: 'Keep me', done: true }])
  })
})
