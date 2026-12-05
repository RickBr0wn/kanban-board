import type { Card } from './data'

/** The parts of a card the user edits in the card modal. */
export type CardDetails = Pick<Card, 'title' | 'description' | 'dueDate' | 'priority' | 'labels' | 'checklist'>

/** A card change as the `cards` table names its columns. */
export type CardUpdateRow = {
  title?: string
  description?: string | null
  due_date?: string | null
  priority?: string | null
  labels?: string[]
  checklist?: Card['checklist']
}

/**
 * Turns a card change into the database update for it.
 *
 * A field counts as changed when it is present in `updates`, even if its value
 * is undefined: the card modal sends `description: undefined` to mean "the
 * description was cleared", and that must reach the database as null. Fields
 * left out of `updates` are left out of the row, so they keep their saved value.
 *
 * The title can't be cleared (the column doesn't allow null), so an empty title
 * is left out.
 */
export function cardUpdateToRow(updates: Partial<CardDetails>): CardUpdateRow {
  const has = (key: keyof CardDetails) => Object.prototype.hasOwnProperty.call(updates, key)
  return {
    ...(updates.title && { title: updates.title }),
    ...(has('description') && { description: updates.description || null }),
    ...(has('dueDate') && { due_date: updates.dueDate || null }),
    ...(has('priority') && { priority: updates.priority ?? null }),
    ...(has('labels') && { labels: updates.labels ?? [] }),
    ...(has('checklist') && { checklist: updates.checklist ?? [] }),
  }
}
