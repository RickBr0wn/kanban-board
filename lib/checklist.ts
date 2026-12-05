import type { ChecklistItem } from './data'

// Checklists (subtasks) on a card. Every function returns a new list and
// never changes the one it was given, so React sees each change.

/** Longest item text the editor and the import accept. */
export const MAX_ITEM_LENGTH = 500

/** Most items a card's checklist can hold. */
export const MAX_ITEMS = 100

export type ChecklistProgress = { done: number; total: number }

export function checklistProgress(items: ChecklistItem[] | undefined): ChecklistProgress {
  const list = items ?? []
  return { done: list.filter((i) => i.done).length, total: list.length }
}

/** Adds an item at the bottom. Blank text, or a full list, leaves the list as it is. */
export function addItem(items: ChecklistItem[], text: string, makeId: () => string): ChecklistItem[] {
  const trimmed = text.trim().slice(0, MAX_ITEM_LENGTH)
  if (!trimmed || items.length >= MAX_ITEMS) return items
  return [...items, { id: makeId(), text: trimmed, done: false }]
}

export function toggleItem(items: ChecklistItem[], id: string): ChecklistItem[] {
  return items.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
}

/** Changes an item's text as it is typed. Blank items are tidied away by `cleanChecklist`. */
export function editItemText(items: ChecklistItem[], id: string, text: string): ChecklistItem[] {
  return items.map((i) => (i.id === id ? { ...i, text: text.slice(0, MAX_ITEM_LENGTH) } : i))
}

export function removeItem(items: ChecklistItem[], id: string): ChecklistItem[] {
  return items.filter((i) => i.id !== id)
}

/** Ready to save: trims every item's text and drops items left blank. */
export function cleanChecklist(items: ChecklistItem[]): ChecklistItem[] {
  return items
    .map((i) => ({ ...i, text: i.text.trim() }))
    .filter((i) => i.text !== '')
}
