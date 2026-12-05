import type { DueDateTone } from './colors'

export type DueDateStatus = { label: string; tone: DueDateTone }

/**
 * How a card's due date should look on the board.
 *
 * `dueDate` is a 'YYYY-MM-DD' string. `today` is passed in so tests can fix
 * the date. A card in a done column is finished, so its date is always
 * shown plainly, never as overdue or due soon.
 */
export function getDueDateStatus(dueDate: string, today: Date, columnDone = false): DueDateStatus {
  const [y, m, d] = dueDate.split('-').map(Number)
  const due = new Date(y, m - 1, d)
  const start = new Date(today)
  start.setHours(0, 0, 0, 0)

  const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(due)
  if (columnDone) return { label, tone: 'later' }

  // Math.round, not Math.ceil: across a clock change a "day" is 23 or 25
  // hours, and rounding keeps the count of whole days right.
  const diffDays = Math.round((due.getTime() - start.getTime()) / 86_400_000)

  if (diffDays < 0)   return { label: `${label} · Overdue`, tone: 'overdue' }
  if (diffDays === 0) return { label: `${label} · Today`,   tone: 'today' }
  if (diffDays <= 3)  return { label,                        tone: 'soon' }
  return                     { label,                        tone: 'later' }
}
