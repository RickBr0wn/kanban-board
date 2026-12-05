'use client'

import { useState } from 'react'
import type { Board } from '@/lib/data'
import { ThemeToggle } from './ThemeToggle'
import { BackupMenu } from './BackupMenu'
import { Enso } from './Enso'

type Props = {
  boards: Board[]
  activeBoardId: string | null
  renamingBoardId: string | null
  onSelect: (id: string) => void
  onStartRename: (id: string) => void
  onRename: (id: string, title: string) => void
  onCancelRename: () => void
  onDelete: (id: string) => void
  onAddBoard: () => void
  onShowShortcuts: () => void
  onSignOut: () => void
}

/** The bar across the top: one tab per board, then the app-wide buttons. */
export function BoardTabs({
  boards, activeBoardId, renamingBoardId,
  onSelect, onStartRename, onRename, onCancelRename, onDelete,
  onAddBoard, onShowShortcuts, onSignOut,
}: Props) {
  return (
    <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
      {/* The Kanso mark. Not a link: the home page sends signed-in users back here. */}
      <div className="flex items-center gap-2 pr-3 mr-1 flex-shrink-0 border-r border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100">
        <Enso className="h-5 w-5" />
        <span className="hidden sm:inline font-semibold text-sm tracking-wide">Kanso</span>
      </div>
      {boards.map((board) => (
        <div key={board.id} className="group relative flex-shrink-0">
          {renamingBoardId === board.id ? (
            <RenameInput
              initialTitle={board.title}
              onSave={(title) => onRename(board.id, title)}
              onCancel={onCancelRename}
            />
          ) : (
            <button
              onClick={() => onSelect(board.id)}
              onDoubleClick={() => onStartRename(board.id)}
              className={`pl-3 pr-7 py-1.5 text-sm rounded-md transition-colors ${
                board.id === activeBoardId
                  ? 'bg-slate-200 text-slate-900 font-medium dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {board.title}
            </button>
          )}
          <button
            onClick={() => onDelete(board.id)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-opacity"
            title="Delete board"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3 w-3"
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
      ))}
      <button
        onClick={onAddBoard}
        className="flex-shrink-0 px-3 py-1.5 text-sm text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 rounded-md transition-colors"
      >
        + New Board
      </button>
      <div className="ml-auto flex flex-shrink-0 items-center gap-1">
        <BackupMenu boards={boards} activeBoard={boards.find((b) => b.id === activeBoardId)} />
        <button
          onClick={onShowShortcuts}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs font-bold"
          title="Keyboard shortcuts (?)"
        >
          ?
        </button>
        <ThemeToggle />
        <button
          onClick={onSignOut}
          className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

/** Text box shown in place of a tab while it is being renamed. */
function RenameInput({
  initialTitle, onSave, onCancel,
}: { initialTitle: string; onSave: (title: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(initialTitle)

  function save() {
    if (draft.trim()) onSave(draft.trim())
    else onCancel()
  }

  return (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') save()
        if (e.key === 'Escape') onCancel()
      }}
      className="px-3 py-1.5 text-sm bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-md border border-blue-500 outline-none w-36"
    />
  )
}
