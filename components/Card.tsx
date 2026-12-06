'use client'

import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useBoardStore } from '@/store/boardStore'
import type { Card } from '@/lib/data'
import { DUE_DATE_BADGE, LABEL_BG, PRIORITY_BADGE } from '@/lib/colors'
import { getDueDateStatus } from '@/lib/dueDate'
import { checklistProgress, toggleItem } from '@/lib/checklist'
import { matchesQuery } from '@/lib/boardFilters'
import { CardModal } from './CardModal'

/**
 * Spread onto a control inside the card so pressing it doesn't reach the card
 * itself. The card listens for pointer presses (to start a mouse drag) and key
 * presses (Space or Enter start a keyboard drag), so both are stopped here.
 * Each control stops its own click too, because a click on the card opens
 * the modal.
 */
const stopCardEvents = {
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation(),
}

export function KanbanCard({
  card, columnDone = false, searchQuery = '',
}: { card: Card; columnDone?: boolean; searchQuery?: string }) {
  const { deleteCard, updateCard } = useBoardStore()
  const [modalOpen, setModalOpen] = useState(false)
  // Whether this card's checklist is open on the card face. Until the badge
  // is clicked, the search decides: the list opens when one of its items
  // matches, so you can see why the card was found. A click on the badge
  // (true or false) wins until the search text changes. Nothing is saved:
  // every card starts collapsed when the page loads.
  const checklistMatchesSearch = card.checklist?.some((item) => matchesQuery(item.text, searchQuery)) ?? false
  const [openChoice, setOpenChoice] = useState<boolean | null>(null)
  const [choiceQuery, setChoiceQuery] = useState(searchQuery)
  if (searchQuery !== choiceQuery) {
    // The search changed: forget the click so the new search decides.
    // Setting state during render like this is React's pattern for
    // resetting state when a prop changes, without an extra render pass.
    setChoiceQuery(searchQuery)
    setOpenChoice(null)
  }
  const checklistOpen = openChoice ?? checklistMatchesSearch

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: 'card' },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const dueDateStatus = card.dueDate ? getDueDateStatus(card.dueDate, new Date(), columnDone) : null
  const descSnippet = card.description?.split('\n')[0].slice(0, 80)
  const checklist = checklistProgress(card.checklist)
  const checklistComplete = checklist.total > 0 && checklist.done === checklist.total

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`group relative bg-white dark:bg-slate-700 rounded-lg shadow-sm transition-colors ${
          isDragging ? 'opacity-30' : 'hover:bg-slate-50 dark:hover:bg-slate-600 cursor-pointer'
        }`}
        {...attributes}
        {...listeners}
        onClick={() => setModalOpen(true)}
        onKeyDown={(e) => {
          // Keep the drag library's own key handling (Space picks the card up).
          listeners?.onKeyDown?.(e)
          // Enter opens the card, but not while it is being dragged, when
          // Enter means "drop it here". Only for the card itself, not a
          // checkbox or button inside it.
          if (e.key === 'Enter' && !isDragging && e.target === e.currentTarget) {
            e.preventDefault()
            setModalOpen(true)
          }
        }}
      >
        {/* Label bars */}
        {card.labels && card.labels.length > 0 && (
          <div className="flex gap-1 px-3 pt-2.5">
            {card.labels.map((label) => (
              <div key={label} className={`h-1.5 w-8 rounded-full ${LABEL_BG[label]}`} />
            ))}
          </div>
        )}

        <div className="px-3 py-2.5">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 pr-6 leading-snug">{card.title}</p>

          {descSnippet && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-1">{descSnippet}</p>
          )}

          {(card.priority || dueDateStatus || checklist.total > 0) && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {card.priority && (
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${PRIORITY_BADGE[card.priority]}`}>
                  {card.priority.charAt(0).toUpperCase() + card.priority.slice(1)}
                </span>
              )}
              {dueDateStatus && (
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${DUE_DATE_BADGE[dueDateStatus.tone]}`}>
                  {dueDateStatus.label}
                </span>
              )}
              {checklist.total > 0 && (
                <button
                  type="button"
                  {...stopCardEvents}
                  onClick={(e) => { e.stopPropagation(); setOpenChoice(!checklistOpen) }}
                  aria-expanded={checklistOpen}
                  title={`${checklist.done} of ${checklist.total} checklist items done. Click to ${checklistOpen ? 'hide' : 'show'} the list`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full tabular-nums hover:ring-1 hover:ring-slate-400 ${
                    checklistComplete
                      ? 'text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/40'
                      : 'text-slate-600 bg-slate-100 dark:text-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <polyline points="8 12 11 15 16 9" />
                  </svg>
                  {checklist.done}/{checklist.total}
                </button>
              )}
            </div>
          )}

          {/* Each tick saves straight away, unlike the modal's draft-then-Save. */}
          {checklistOpen && card.checklist && card.checklist.length > 0 && (
            <ul {...stopCardEvents} onClick={(e) => e.stopPropagation()} className="mt-2 space-y-1 cursor-default">
              {card.checklist.map((item) => (
                <li key={item.id}>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => updateCard(card.id, { checklist: toggleItem(card.checklist ?? [], item.id) })}
                      className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 accent-blue-600 cursor-pointer"
                    />
                    <span
                      className={`text-xs leading-snug break-words min-w-0 rounded ${
                        item.done
                          ? 'text-slate-400 dark:text-slate-500 line-through'
                          : 'text-slate-700 dark:text-slate-200'
                      } ${matchesQuery(item.text, searchQuery) ? 'px-0.5 bg-yellow-200 dark:bg-yellow-500/30' : ''}`}
                    >
                      {item.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          {...stopCardEvents}
          onClick={(e) => { e.stopPropagation(); deleteCard(card.id) }}
          className="absolute top-2 right-2 p-1 text-slate-500 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          title="Delete card"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {modalOpen && <CardModal mode="edit" card={card} onClose={() => setModalOpen(false)} />}
    </>
  )
}
