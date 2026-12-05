'use client'

import { useState } from 'react'
import type { ChecklistItem } from '@/lib/data'
import {
  addItem, checklistProgress, editItemText, MAX_ITEM_LENGTH, MAX_ITEMS, removeItem, toggleItem,
} from '@/lib/checklist'

/**
 * The checklist section of the card modal. It edits a draft list held by the
 * modal, so nothing is saved until the modal's Save button is pressed.
 */
export function ChecklistEditor({
  items, onChange,
}: { items: ChecklistItem[]; onChange: (items: ChecklistItem[]) => void }) {
  const [newText, setNewText] = useState('')
  const { done, total } = checklistProgress(items)
  const full = items.length >= MAX_ITEMS

  function add() {
    onChange(addItem(items, newText, () => crypto.randomUUID()))
    setNewText('')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Checklist</p>
        {total > 0 && (
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {done}/{total}
          </span>
        )}
      </div>

      {total > 0 && (
        <div className="h-1 mb-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div
            className={`h-full transition-all ${done === total ? 'bg-green-500' : 'bg-blue-500'}`}
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      )}

      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.id} className="group flex items-center gap-2">
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => onChange(toggleItem(items, item.id))}
              aria-label={`Mark “${item.text}” as ${item.done ? 'not done' : 'done'}`}
              className="h-4 w-4 flex-shrink-0 accent-blue-600 cursor-pointer"
            />
            <input
              value={item.text}
              maxLength={MAX_ITEM_LENGTH}
              onChange={(e) => onChange(editItemText(items, item.id, e.target.value))}
              onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
              aria-label="Checklist item"
              className={`flex-1 min-w-0 px-1.5 py-1 text-sm bg-transparent rounded outline-none border border-transparent hover:border-slate-200 dark:hover:border-slate-600 focus:border-blue-500 ${
                item.done
                  ? 'text-slate-400 dark:text-slate-500 line-through'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            />
            <button
              onClick={() => onChange(removeItem(items, item.id))}
              title="Remove item"
              className="p-1 text-slate-400 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <input
        value={newText}
        maxLength={MAX_ITEM_LENGTH}
        disabled={full}
        onChange={(e) => setNewText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
        }}
        placeholder={full ? `A checklist can hold up to ${MAX_ITEMS} items` : 'Add an item and press Enter'}
        className="mt-2 w-full px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-600 outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-50"
      />
    </div>
  )
}
