import type { Board, Card, Column, LabelColor, Priority } from './data'
import { isValidLimit, MAX_CARD_LIMIT } from './columnLimit'
import { MAX_ITEM_LENGTH, MAX_ITEMS } from './checklist'
import { splitArchived } from './archive'

// Export boards to a JSON file and read them back in, as a simple backup.
//
// The file holds a list of boards (one board, or all of them). It has no ids:
// an import always makes new boards with fresh ids, so the same file can be
// imported twice without clashing with what is already in the database.
//
// `version` says which shape the file has. If the shape ever changes, bump it
// and teach `parseExportFile` to read the old one too.

// The app's old name. Keep it: every backup already saved carries this label,
// and import refuses a file without it.
export const EXPORT_FORMAT = 'kanban-board'
export const EXPORT_VERSION = 1

/** Files bigger than this are refused before they are read. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024

export type ExportedCard = {
  title: string
  description?: string
  dueDate?: string
  priority?: Priority
  labels?: LabelColor[]
  /** Checklist items without their ids; import gives them new ones. */
  checklist?: { text: string; done: boolean }[]
  createdAt: string
  /** Set on archived cards, which come after the column's board cards. */
  archivedAt?: string
}

export type ExportedColumn = {
  title: string
  isDone: boolean
  cardLimit?: number
  cards: ExportedCard[]
}

export type ExportedBoard = {
  title: string
  columns: ExportedColumn[]
}

export type ExportFile = {
  format: typeof EXPORT_FORMAT
  version: typeof EXPORT_VERSION
  exportedAt: string
  boards: ExportedBoard[]
}

// Export ------------------------------------------------------------------------

export function toExportFile(boards: Board[], now: Date): ExportFile {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    boards: boards.map((b) => ({
      title: b.title,
      columns: b.columns.map((c) => ({
        title: c.title,
        isDone: c.isDone ?? false,
        ...(c.cardLimit !== undefined && { cardLimit: c.cardLimit }),
        cards: [...c.cards, ...(c.archivedCards ?? [])].map((card) => ({
          title: card.title,
          ...(card.description && { description: card.description }),
          ...(card.dueDate && { dueDate: card.dueDate }),
          ...(card.priority && { priority: card.priority }),
          ...(card.labels?.length && { labels: card.labels }),
          ...(card.checklist?.length && { checklist: card.checklist.map(({ text, done }) => ({ text, done })) }),
          createdAt: card.createdAt,
          ...(card.archivedAt && { archivedAt: card.archivedAt }),
        })),
      })),
    })),
  }
}

/** e.g. "work-2026-12-05.json" for one board, "kanso-boards-2026-12-05.json" for several. */
export function exportFileName(boards: Board[], now: Date): string {
  const date = now.toISOString().slice(0, 10)
  if (boards.length !== 1) return `kanso-boards-${date}.json`
  const slug = boards[0].title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug || 'board'}-${date}.json`
}

// Import ------------------------------------------------------------------------

export type ParseResult = { ok: true; boards: ExportedBoard[] } | { ok: false; error: string }

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical']
const LABELS: LabelColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple']

// Thrown inside the checks below and turned into a friendly error by parseExportFile.
class InvalidFile extends Error {}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireText(value: unknown, where: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new InvalidFile(`${where} has no title.`)
  return value.trim()
}

function readCard(value: unknown, where: string): ExportedCard {
  if (!isObject(value)) throw new InvalidFile(`${where} isn't a card.`)
  const card: ExportedCard = { title: requireText(value.title, where), createdAt: '' }

  if (typeof value.createdAt !== 'string' || Number.isNaN(Date.parse(value.createdAt))) {
    throw new InvalidFile(`${where} has no valid creation date.`)
  }
  card.createdAt = value.createdAt

  if (value.archivedAt !== undefined && value.archivedAt !== null) {
    if (typeof value.archivedAt !== 'string' || Number.isNaN(Date.parse(value.archivedAt))) {
      throw new InvalidFile(`${where} has an archive date that isn't a valid date.`)
    }
    card.archivedAt = value.archivedAt
  }

  if (value.description !== undefined && value.description !== null) {
    if (typeof value.description !== 'string') throw new InvalidFile(`${where} has a description that isn't text.`)
    if (value.description !== '') card.description = value.description
  }

  if (value.dueDate !== undefined && value.dueDate !== null) {
    const ok = typeof value.dueDate === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(value.dueDate)
      && !Number.isNaN(Date.parse(value.dueDate))
    if (!ok) throw new InvalidFile(`${where} has a due date that isn't YYYY-MM-DD.`)
    card.dueDate = value.dueDate as string
  }

  if (value.priority !== undefined && value.priority !== null) {
    if (!PRIORITIES.includes(value.priority as Priority)) {
      throw new InvalidFile(`${where} has a priority that isn't one of ${PRIORITIES.join(', ')}.`)
    }
    card.priority = value.priority as Priority
  }

  if (value.labels !== undefined && value.labels !== null) {
    const ok = Array.isArray(value.labels) && value.labels.every((l) => LABELS.includes(l as LabelColor))
    if (!ok) throw new InvalidFile(`${where} has a label that isn't one of ${LABELS.join(', ')}.`)
    const labels = [...new Set(value.labels as LabelColor[])]
    if (labels.length > 0) card.labels = labels
  }

  if (value.checklist !== undefined && value.checklist !== null) {
    if (!Array.isArray(value.checklist)) throw new InvalidFile(`${where} has a checklist that isn't a list.`)
    if (value.checklist.length > MAX_ITEMS) {
      throw new InvalidFile(`${where} has more than ${MAX_ITEMS} checklist items.`)
    }
    const checklist = value.checklist.map((item, i) => {
      const itemWhere = `${where}, checklist item ${i + 1}`
      if (!isObject(item) || typeof item.text !== 'string' || item.text.trim() === '') {
        throw new InvalidFile(`${itemWhere} has no text.`)
      }
      if (item.text.trim().length > MAX_ITEM_LENGTH) {
        throw new InvalidFile(`${itemWhere} is longer than ${MAX_ITEM_LENGTH} characters.`)
      }
      if (item.done !== undefined && typeof item.done !== 'boolean') {
        throw new InvalidFile(`${itemWhere} has a "done" that isn't true or false.`)
      }
      return { text: item.text.trim(), done: item.done === true }
    })
    if (checklist.length > 0) card.checklist = checklist
  }

  return card
}

function readColumn(value: unknown, where: string): ExportedColumn {
  if (!isObject(value)) throw new InvalidFile(`${where} isn't a column.`)
  const title = requireText(value.title, where)
  if (value.isDone !== undefined && typeof value.isDone !== 'boolean') {
    throw new InvalidFile(`${where} has an "isDone" that isn't true or false.`)
  }
  if (value.cardLimit !== undefined && value.cardLimit !== null && !isValidLimit(value.cardLimit)) {
    throw new InvalidFile(`${where} has a card limit that isn't a whole number from 1 to ${MAX_CARD_LIMIT}.`)
  }
  if (!Array.isArray(value.cards)) throw new InvalidFile(`${where} has no list of cards.`)
  return {
    title,
    isDone: value.isDone === true,
    ...(isValidLimit(value.cardLimit) && { cardLimit: value.cardLimit }),
    cards: value.cards.map((c, i) => readCard(c, `${where}, card ${i + 1}`)),
  }
}

function readBoard(value: unknown, where: string): ExportedBoard {
  if (!isObject(value)) throw new InvalidFile(`${where} isn't a board.`)
  const title = requireText(value.title, where)
  if (!Array.isArray(value.columns)) throw new InvalidFile(`${where} has no list of columns.`)
  return {
    title,
    columns: value.columns.map((c, i) => readColumn(c, `${where}, column ${i + 1}`)),
  }
}

/**
 * Checks the text of an export file and returns the boards in it, or an error
 * message to show the user. Never throws.
 */
export function parseExportFile(text: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: "That file isn't a board export (it isn't valid JSON)." }
  }

  if (!isObject(data) || data.format !== EXPORT_FORMAT) {
    return { ok: false, error: "That file isn't a board export." }
  }
  if (typeof data.version !== 'number' || data.version > EXPORT_VERSION) {
    return { ok: false, error: 'That file was made by a newer version of the app.' }
  }
  if (data.version !== EXPORT_VERSION) {
    return { ok: false, error: "That file's version isn't supported." }
  }
  if (!Array.isArray(data.boards) || data.boards.length === 0) {
    return { ok: false, error: 'That file has no boards in it.' }
  }

  try {
    return { ok: true, boards: data.boards.map((b, i) => readBoard(b, `Board ${i + 1}`)) }
  } catch (err) {
    if (err instanceof InvalidFile) return { ok: false, error: `Couldn't import: ${err.message}` }
    throw err
  }
}

/**
 * Turns checked boards into app boards with fresh ids. Each board gets its own
 * creation time (a millisecond apart) so they keep their file order after a reload,
 * since boards load sorted by creation time.
 */
export function toNewBoards(exported: ExportedBoard[], makeId: () => string, now: Date): Board[] {
  return exported.map((b, boardIndex) => {
    const boardId = makeId()
    return {
      id: boardId,
      title: b.title,
      createdAt: new Date(now.getTime() + boardIndex).toISOString(),
      columns: b.columns.map((c, columnIndex): Column => {
        const columnId = makeId()
        return {
          id: columnId,
          boardId,
          title: c.title,
          order: columnIndex,
          isDone: c.isDone,
          cardLimit: c.cardLimit,
          ...splitArchived(
            c.cards.map(({ checklist, ...card }, cardIndex): Card => ({
              ...card,
              ...(checklist && { checklist: checklist.map((item) => ({ ...item, id: makeId() })) }),
              id: makeId(),
              columnId,
              order: cardIndex,
            }))
          ),
        }
      }),
    }
  })
}
