'use client'

import { useState } from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useBoardStore } from '@/store/boardStore'
import type { Column } from '@/lib/data'
import { KanbanCard } from './Card'
import { CardModal } from './CardModal'

export function KanbanColumn({ column }: { column: Column }) {
  const { renameColumn, setColumnDone, deleteColumn } = useBoardStore()
  const isDone = column.isDone ?? false

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(column.title)
  const [addCardModalOpen, setAddCardModalOpen] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, data: { type: 'column' } })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  function saveTitle() {
    const trimmed = titleDraft.trim()
    if (trimmed) {
      renameColumn(column.id, trimmed)
    } else {
      setTitleDraft(column.title)
    }
    setEditingTitle(false)
  }


  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col w-72 flex-shrink-0 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 gap-2 ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-1 mb-1">
        <div className="flex items-center gap-1 flex-1 min-w-0">
          {/* Drag handle */}
          <button
            {...attributes}
            {...listeners}
            className="flex-shrink-0 p-1 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 rounded cursor-grab active:cursor-grabbing touch-none"
            title="Drag to reorder column"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <circle cx="9" cy="5" r="1.5" />
              <circle cx="15" cy="5" r="1.5" />
              <circle cx="9" cy="12" r="1.5" />
              <circle cx="15" cy="12" r="1.5" />
              <circle cx="9" cy="19" r="1.5" />
              <circle cx="15" cy="19" r="1.5" />
            </svg>
          </button>
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveTitle()
                if (e.key === 'Escape') {
                  setTitleDraft(column.title)
                  setEditingTitle(false)
                }
              }}
              className="flex-1 px-1 py-0.5 text-sm font-semibold bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded border border-blue-500 outline-none"
            />
          ) : (
            <h2
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer hover:text-slate-900 dark:hover:text-white"
              onClick={() => {
                setTitleDraft(column.title)
                setEditingTitle(true)
              }}
            >
              {column.title}
            </h2>
          )}
        </div>
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={() => setColumnDone(column.id, !isDone)}
            aria-pressed={isDone}
            className={`p-1 rounded transition-colors ${
              isDone
                ? 'text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/40'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700'
            }`}
            title={isDone ? 'Done column: due dates are not flagged. Click to undo.' : 'Mark as a done column'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-full px-2 py-0.5">
            {column.cards.length}
          </span>
          <button
            onClick={() => deleteColumn(column.id)}
            className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
            title="Delete column"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Cards */}
      <SortableContext
        items={column.cards.map((c) => c.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2 min-h-8">
          {column.cards.map((card) => (
            <KanbanCard key={card.id} card={card} columnDone={isDone} />
          ))}
        </div>
      </SortableContext>

      <button
        onClick={() => setAddCardModalOpen(true)}
        className="mt-1 p-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-left"
      >
        + Add card
      </button>

      {addCardModalOpen && (
        <CardModal mode="create" columnId={column.id} onClose={() => setAddCardModalOpen(false)} />
      )}
    </div>
  )
}
