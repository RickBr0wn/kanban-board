'use client'

import { useRef, useState } from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useBoardStore } from '@/store/boardStore'
import type { Column } from '@/lib/data'
import { limitStatus, MAX_CARD_LIMIT, parseLimitInput, type LimitStatus } from '@/lib/columnLimit'
import { KanbanCard } from './Card'
import { CardModal } from './CardModal'

/**
 * `column` may be filtered by search, so `totalCards` is passed in separately:
 * the number of cards really in the column, which the limit is checked against.
 */
export function KanbanColumn({
  column, totalCards, searchQuery = '',
}: { column: Column; totalCards: number; searchQuery?: string }) {
  const { renameColumn, setColumnDone, setColumnLimit, deleteColumn, archiveColumnCards } = useBoardStore()
  const isDone = column.isDone ?? false
  const status = limitStatus(totalCards, column.cardLimit)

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
      } ${status === 'over' ? 'ring-2 ring-red-500/70 dark:ring-red-500/60' : ''}`}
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
          {isDone && totalCards > 0 && (
            <button
              // Acts on every card in the column, even while a search hides some.
              onClick={() => archiveColumnCards(column.id)}
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              title={`Archive all ${totalCards} card${totalCards === 1 ? '' : 's'} in this column`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <rect x="3" y="4" width="18" height="5" rx="1" />
                <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
                <line x1="10" y1="13" x2="14" y2="13" />
              </svg>
            </button>
          )}
          <CardLimitBadge
            count={totalCards}
            limit={column.cardLimit}
            status={status}
            onChange={(limit) => setColumnLimit(column.id, limit)}
          />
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
            <KanbanCard key={card.id} card={card} columnDone={isDone} searchQuery={searchQuery} />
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

const BADGE_STYLE: Record<LimitStatus, string> = {
  none:  'text-slate-500 bg-slate-100 dark:text-slate-400 dark:bg-slate-700',
  under: 'text-slate-500 bg-slate-100 dark:text-slate-400 dark:bg-slate-700',
  at:    'text-amber-800 bg-amber-100 dark:text-amber-300 dark:bg-amber-900/40',
  over:  'text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-900/50',
}

const BADGE_TITLE: Record<LimitStatus, string> = {
  none:  'Click to set a card limit',
  under: 'Click to change the card limit',
  at:    'This column is full. Click to change the limit.',
  over:  'Over the card limit. Click to change it.',
}

/**
 * The card count in the column header. Shows "2 / 3" when the column has a
 * limit, coloured amber when full and red when over. Click it to type a limit;
 * an empty box removes the limit.
 */
function CardLimitBadge({
  count, limit, status, onChange,
}: { count: number; limit?: number; status: LimitStatus; onChange: (limit: number | null) => void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const parsed = parseLimitInput(draft)
  // Set on Escape, so the blur that can follow when the box disappears doesn't save.
  const cancelled = useRef(false)

  function startEditing() {
    setDraft(limit === undefined ? '' : String(limit))
    cancelled.current = false
    setEditing(true)
  }

  function save() {
    if (cancelled.current) return
    setEditing(false)
    // A bad value is dropped, leaving the limit as it was.
    if (parsed === 'invalid' || parsed === (limit ?? null)) return
    onChange(parsed)
  }

  if (editing) {
    return (
      <input
        autoFocus
        type="text"
        inputMode="numeric"
        aria-label="Card limit (leave empty for no limit)"
        placeholder="Max"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
          if (e.key === 'Escape') {
            cancelled.current = true
            setEditing(false)
          }
        }}
        title={`Most cards this column should hold, 1 to ${MAX_CARD_LIMIT}. Leave empty for no limit.`}
        className={`w-12 px-1.5 py-0.5 text-xs text-center rounded-full outline-none bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 border ${
          parsed === 'invalid' ? 'border-red-500' : 'border-blue-500'
        }`}
      />
    )
  }

  return (
    <button
      onClick={startEditing}
      title={BADGE_TITLE[status]}
      className={`text-xs rounded-full px-2 py-0.5 tabular-nums transition-colors hover:ring-1 hover:ring-slate-400 dark:hover:ring-slate-500 ${BADGE_STYLE[status]}`}
    >
      {limit === undefined ? count : `${count} / ${limit}`}
    </button>
  )
}
