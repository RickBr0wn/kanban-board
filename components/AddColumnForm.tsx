'use client'

import { useState } from 'react'

type Props = {
  open: boolean
  onOpen: () => void
  onClose: () => void
  onAdd: (title: string) => void
}

/**
 * The "+ Add column" button at the end of the board. Clicking it swaps in
 * a small form. `open` is controlled by the board so the "c" shortcut and
 * Esc can open and close it too.
 */
export function AddColumnForm({ open, onOpen, onClose, onAdd }: Props) {
  if (!open) {
    return (
      <button
        onClick={onOpen}
        className="flex-shrink-0 w-72 p-3 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/70 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600 transition-colors"
      >
        + Add column
      </button>
    )
  }
  // The form is a separate component so its draft title starts empty
  // every time it opens.
  return <OpenForm onClose={onClose} onAdd={onAdd} />
}

function OpenForm({ onClose, onAdd }: Pick<Props, 'onClose' | 'onAdd'>) {
  const [title, setTitle] = useState('')

  function add() {
    if (!title.trim()) return
    onAdd(title.trim())
    onClose()
  }

  return (
    <div className="flex flex-col w-72 flex-shrink-0 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 gap-2">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Column title"
        onKeyDown={(e) => {
          if (e.key === 'Enter') add()
          if (e.key === 'Escape') onClose()
        }}
        className="px-2 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded border border-blue-500 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
      />
      <div className="flex gap-2">
        <button
          onClick={add}
          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors"
        >
          Add column
        </button>
        <button
          onClick={onClose}
          className="px-3 py-1 text-sm text-slate-400 hover:text-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
