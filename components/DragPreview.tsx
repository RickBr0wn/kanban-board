import type { Card, Column } from '@/lib/data'

/** The floating copy of a card or column that follows the pointer while dragging. */
export function DragPreview({ card, column }: { card?: Card; column?: Column }) {
  if (card) {
    return (
      <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-3 shadow-2xl rotate-1 opacity-95 w-72">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{card.title}</p>
        {card.description && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {card.description}
          </p>
        )}
      </div>
    )
  }

  if (column) {
    return (
      <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 w-72 shadow-2xl rotate-1 opacity-90">
        <div className="flex items-center gap-2 px-1">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{column.title}</p>
          <span className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-full px-2 py-0.5">
            {column.cards.length}
          </span>
        </div>
      </div>
    )
  }

  return null
}
