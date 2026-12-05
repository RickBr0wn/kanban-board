'use client'

import { useEffect } from 'react'
import type { Board } from '@/lib/data'
import { archivedGroups } from '@/lib/archive'
import { useBoardStore } from '@/store/boardStore'

function formatArchivedDate(iso: string | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Lists the board's archived cards by column, with Restore and Delete for each. */
export function ArchivePanel({ board, onClose }: { board: Board; onClose: () => void }) {
  const { restoreArchivedCard, deleteArchivedCard } = useBoardStore()
  const groups = archivedGroups(board)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onPointerDown={onClose}>
      <div
        role="dialog"
        aria-label="Archived cards"
        className="bg-slate-50 dark:bg-slate-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Archived cards <span className="font-normal text-slate-500 dark:text-slate-400">· {board.title}</span>
          </h2>
          <button
            onClick={onClose}
            title="Close"
            className="p-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {groups.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
              No archived cards on this board.
            </p>
          ) : (
            groups.map(({ column, cards }) => (
              <section key={column.id}>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  {column.title}
                </h3>
                <ul className="space-y-1.5">
                  {cards.map((card) => (
                    <li
                      key={card.id}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white dark:bg-slate-700"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-900 dark:text-slate-100 truncate">{card.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Archived {formatArchivedDate(card.archivedAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => restoreArchivedCard(card.id)}
                        className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 dark:text-blue-300 dark:bg-blue-900/40 dark:hover:bg-blue-900/70 rounded-md transition-colors"
                      >
                        Restore
                      </button>
                      <button
                        onClick={() => deleteArchivedCard(card.id)}
                        className="px-2.5 py-1 text-xs text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 rounded-md transition-colors"
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
