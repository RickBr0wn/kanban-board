import type { Card, ChecklistItem } from './data'
import type { CardDetails } from './cardUpdate'

// A card's history (issue #45). The store writes one entry after each change
// saves; the card modal reads them back and shows them, newest first.

/** The card fields an edit can change, as named in the app. */
export type EditedField = 'title' | 'description' | 'dueDate' | 'priority' | 'labels' | 'checklist'

/** An event as the store records it. The database adds the time. */
export type NewActivity =
  | { kind: 'moved'; from: string; to: string }
  | { kind: 'edited'; fields: EditedField[]; ticked?: string; unticked?: string }
  | { kind: 'archived' }
  | { kind: 'restored' }

/**
 * An event as the card modal shows it. "created" is never stored: it comes
 * from the card's own createdAt.
 */
export type ActivityEntry = (NewActivity | { kind: 'created' }) & { at: string }

/** A row of the `card_activity` table. */
export type ActivityRow = {
  id: string
  card_id: string
  kind: string
  details: unknown
  created_at: string
}

/** Splits an event into the row's `kind` and `details` columns. */
export function activityToRow(cardId: string, activity: NewActivity) {
  const { kind, ...details } = activity
  return { card_id: cardId, kind, details }
}

/**
 * Reads a row back. Returns null for a row this version of the app can't
 * show (a kind it doesn't know, or details missing what it needs), so one
 * odd row never breaks the whole list.
 */
export function activityFromRow(row: ActivityRow): ActivityEntry | null {
  const d = (row.details && typeof row.details === 'object' ? row.details : {}) as Record<string, unknown>
  const at = row.created_at
  const text = (v: unknown) => (typeof v === 'string' ? v : undefined)

  switch (row.kind) {
    case 'moved': {
      const from = text(d.from)
      const to = text(d.to)
      return from !== undefined && to !== undefined ? { kind: 'moved', from, to, at } : null
    }
    case 'edited': {
      if (!Array.isArray(d.fields)) return null
      const fields = d.fields.filter((f): f is EditedField => typeof f === 'string' && Object.hasOwn(FIELD_NAMES, f))
      const ticked = text(d.ticked)
      const unticked = text(d.unticked)
      return {
        kind: 'edited',
        fields,
        ...(ticked !== undefined && { ticked }),
        ...(unticked !== undefined && { unticked }),
        at,
      }
    }
    case 'archived':
    case 'restored':
      return { kind: row.kind, at }
    default:
      return null
  }
}

// ---------------------------------------------------------------------------
// Working out what an edit changed
// ---------------------------------------------------------------------------

const sameList = (a: readonly string[] | undefined, b: readonly string[] | undefined) =>
  [...(a ?? [])].sort().join('\n') === [...(b ?? [])].sort().join('\n')

const sameChecklist = (a: ChecklistItem[] | undefined, b: ChecklistItem[] | undefined) => {
  const x = a ?? []
  const y = b ?? []
  return x.length === y.length && x.every((item, i) =>
    item.id === y[i].id && item.text === y[i].text && item.done === y[i].done
  )
}

/**
 * The single item ticked or unticked, when that is the only difference
 * between two checklists. Otherwise null.
 */
function singleToggle(before: ChecklistItem[] | undefined, after: ChecklistItem[] | undefined): ChecklistItem | null {
  const x = before ?? []
  const y = after ?? []
  if (x.length !== y.length) return null
  let toggled: ChecklistItem | null = null
  for (let i = 0; i < x.length; i++) {
    if (x[i].id !== y[i].id || x[i].text !== y[i].text) return null
    if (x[i].done !== y[i].done) {
      if (toggled) return null
      toggled = y[i]
    }
  }
  return toggled
}

/**
 * The "edited" event for a change to a card, or null when nothing really
 * changed. Follows the same rules as `cardUpdateToRow`: a field counts only
 * if it is in `updates`, and an empty title is ignored. A cleared field and
 * a missing one are the same (no description, '' and undefined all match).
 *
 * When the only change is one checklist item ticked or unticked, the event
 * names that item, so the history reads "Ticked “Write tests”".
 */
export function describeEdit(card: Card, updates: Partial<CardDetails>): NewActivity | null {
  const has = (key: keyof CardDetails) => Object.prototype.hasOwnProperty.call(updates, key)
  const fields: EditedField[] = []

  if (updates.title && updates.title !== card.title) fields.push('title')
  if (has('description') && (updates.description || '') !== (card.description || '')) fields.push('description')
  if (has('dueDate') && (updates.dueDate || '') !== (card.dueDate || '')) fields.push('dueDate')
  if (has('priority') && (updates.priority ?? null) !== (card.priority ?? null)) fields.push('priority')
  if (has('labels') && !sameList(updates.labels, card.labels)) fields.push('labels')
  if (has('checklist') && !sameChecklist(updates.checklist, card.checklist)) fields.push('checklist')

  if (fields.length === 0) return null

  if (fields.length === 1 && fields[0] === 'checklist') {
    const toggled = singleToggle(card.checklist, updates.checklist)
    if (toggled) return { kind: 'edited', fields, ...(toggled.done ? { ticked: toggled.text } : { unticked: toggled.text }) }
  }
  return { kind: 'edited', fields }
}

// ---------------------------------------------------------------------------
// Showing the history
// ---------------------------------------------------------------------------

const FIELD_NAMES: Record<EditedField, string> = {
  title: 'title',
  description: 'description',
  dueDate: 'due date',
  priority: 'priority',
  labels: 'labels',
  checklist: 'checklist',
}

/** e.g. "a", "a and b", "a, b and c". */
function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

/** One line of the history, e.g. "Moved from To Do to Done". */
export function activityText(entry: ActivityEntry): string {
  switch (entry.kind) {
    case 'created': return 'Created'
    case 'moved': return `Moved from ${entry.from} to ${entry.to}`
    case 'archived': return 'Archived'
    case 'restored': return 'Restored'
    case 'edited':
      if (entry.ticked !== undefined) return `Ticked “${entry.ticked}”`
      if (entry.unticked !== undefined) return `Unticked “${entry.unticked}”`
      if (entry.fields.length === 0) return 'Edited'
      return `Changed the ${joinWords(entry.fields.map((f) => FIELD_NAMES[f]))}`
  }
}

/**
 * The full history for the card modal, newest first, ending with "Created".
 * Entries with the same time keep the order they came in.
 */
export function activityTimeline(entries: ActivityEntry[], createdAt: string): ActivityEntry[] {
  const sorted = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  return [...sorted, { kind: 'created', at: createdAt }]
}

const TIME_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

/** e.g. "Dec 6, 2026, 9:30 AM", in the viewer's time zone. */
export function formatActivityTime(iso: string): string {
  return TIME_FORMAT.format(new Date(iso))
}
