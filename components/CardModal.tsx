'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { useBoardStore } from '@/store/boardStore'
import type { Card, ChecklistItem, Priority, LabelColor } from '@/lib/data'
import { LABEL_BG, LABEL_COLORS, PRIORITY_BADGE, PRIORITY_OPTIONS } from '@/lib/colors'
import { cleanChecklist } from '@/lib/checklist'
import { ChecklistEditor } from './ChecklistEditor'
import { CardActivity } from './CardActivity'
import { Modal } from './Modal'

function formatDateForInput(iso: string): string {
  return iso.slice(0, 10)
}

type CardModalProps =
  | { mode: 'edit'; card: Card; onClose: () => void }
  | { mode: 'create'; columnId: string; onClose: () => void }

export function CardModal(props: CardModalProps) {
  const { updateCard, addCard, archiveCard } = useBoardStore()

  const isEdit = props.mode === 'edit'
  const [title, setTitle] = useState(isEdit ? props.card.title : '')
  const [description, setDescription] = useState(isEdit ? (props.card.description ?? '') : '')
  const [dueDate, setDueDate] = useState(isEdit && props.card.dueDate ? formatDateForInput(props.card.dueDate) : '')
  const [priority, setPriority] = useState<Priority | undefined>(isEdit ? props.card.priority : undefined)
  const [labels, setLabels] = useState<LabelColor[]>(isEdit ? (props.card.labels ?? []) : [])
  const [checklist, setChecklist] = useState<ChecklistItem[]>(isEdit ? (props.card.checklist ?? []) : [])
  const [preview, setPreview] = useState(false)

  const { onClose } = props

  function save() {
    const details = {
      title: title.trim() || (isEdit ? props.card.title : 'New Card'),
      description: description.trim() || undefined,
      dueDate: dueDate || undefined,
      priority,
      labels: labels.length > 0 ? labels : undefined,
      // Always a list, even an empty one: updateCard skips fields that are
      // undefined, so removing every item must send [] to be saved.
      checklist: cleanChecklist(checklist),
    }
    if (isEdit) {
      updateCard(props.card.id, details)
    } else {
      addCard(props.columnId, details)
    }
    onClose()
  }

  function toggleLabel(color: LabelColor) {
    setLabels((prev) =>
      prev.includes(color) ? prev.filter((l) => l !== color) : [...prev, color]
    )
  }

  function togglePriority(value: Priority) {
    setPriority((prev) => (prev === value ? undefined : value))
  }

  return (
    <Modal label={isEdit ? 'Edit card' : 'New card'} onClose={onClose}>
      <div className="bg-slate-50 dark:bg-slate-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        {/* Title */}
        <div className="flex items-start gap-3 p-5 border-b border-slate-200 dark:border-slate-700">
          <textarea
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Card title"
            aria-label="Card title"
            rows={1}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
            className="flex-1 text-base font-semibold bg-transparent text-slate-900 dark:text-slate-100 resize-none outline-none leading-snug placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal"
          />
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex-shrink-0 p-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 space-y-5">
          {/* Labels */}
          <div>
            <p id="card-labels-heading" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Labels</p>
            <div className="flex gap-2" role="group" aria-labelledby="card-labels-heading">
              {LABEL_COLORS.map((value) => (
                <button
                  key={value}
                  onClick={() => toggleLabel(value)}
                  aria-label={`${value} label`}
                  aria-pressed={labels.includes(value)}
                  className={`h-7 w-12 rounded ${LABEL_BG[value]} transition-all ${
                    labels.includes(value)
                      ? 'opacity-100 ring-2 ring-slate-900 dark:ring-white ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-800'
                      : 'opacity-40 hover:opacity-70'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Priority */}
          <div>
            <p id="card-priority-heading" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Priority</p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="card-priority-heading">
              {PRIORITY_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => togglePriority(p.value)}
                  aria-pressed={priority === p.value}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${PRIORITY_BADGE[p.value]} ${
                    priority === p.value
                      ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-slate-50 dark:ring-offset-slate-800'
                      : 'opacity-50 hover:opacity-80'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Due date */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Due date</p>
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Due date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-300 dark:border-slate-600 outline-none focus:border-blue-500 [color-scheme:light] dark:[color-scheme:dark]"
              />
              {dueDate && (
                <button
                  onClick={() => setDueDate('')}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <ChecklistEditor items={checklist} onChange={setChecklist} />

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Description</p>
              <button
                onClick={() => setPreview((p) => !p)}
                className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              >
                {preview ? 'Edit' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div className="min-h-24 p-3 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
                {description.trim() ? (
                  <div className="prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{description}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">No description</p>
                )}
              </div>
            ) : (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a description… (supports markdown)"
                aria-label="Description"
                rows={4}
                className="w-full px-3 py-2 text-sm bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg border border-slate-200 dark:border-slate-600 outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none"
              />
            )}
          </div>

          {isEdit && <CardActivity card={props.card} />}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-200 dark:border-slate-700">
          {isEdit && (
            <button
              onClick={() => {
                // Archives the card as it was saved: unsaved edits in the modal are dropped.
                archiveCard(props.card.id)
                onClose()
              }}
              title="Hide this card from the board. You can restore it from Archived."
              className="mr-auto px-3 py-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              Archive
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={save}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </Modal>
  )
}
