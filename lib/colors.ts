import type { LabelColor, Priority } from './data'

// Every colour used for labels, priorities and due dates lives here, so the
// card, the card editor and the filter bar always match. Each badge style has
// a light-mode colour and a `dark:` colour; add both when adding a new one.
//
// Class names are written out in full (not built from pieces like
// `bg-${color}-500`) so Tailwind can find them when it scans the code.

export const LABEL_COLORS: LabelColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple']

export const LABEL_BG: Record<LabelColor, string> = {
  red:    'bg-red-500',
  orange: 'bg-orange-500',
  yellow: 'bg-yellow-400',
  green:  'bg-green-500',
  blue:   'bg-blue-500',
  purple: 'bg-purple-500',
}

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low',      label: 'Low' },
  { value: 'medium',   label: 'Medium' },
  { value: 'high',     label: 'High' },
  { value: 'critical', label: 'Critical' },
]

export const PRIORITY_BADGE: Record<Priority, string> = {
  low:      'text-slate-600 bg-slate-200 dark:text-slate-300 dark:bg-slate-700',
  medium:   'text-sky-700 bg-sky-100 dark:text-sky-400 dark:bg-sky-900/40',
  high:     'text-orange-700 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/40',
  critical: 'text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/40',
}

export type DueDateTone = 'overdue' | 'today' | 'soon' | 'later'

export const DUE_DATE_BADGE: Record<DueDateTone, string> = {
  overdue: 'text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30',
  today:   'text-yellow-800 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30',
  soon:    'text-orange-700 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/30',
  later:   'text-slate-600 bg-slate-200 dark:text-slate-400 dark:bg-slate-700',
}
