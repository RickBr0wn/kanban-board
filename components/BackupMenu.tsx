'use client'

import { useEffect, useRef, useState } from 'react'
import type { Board } from '@/lib/data'
import { exportFileName, MAX_IMPORT_BYTES, parseExportFile, toExportFile, toNewBoards } from '@/lib/boardTransfer'
import { useBoardStore } from '@/store/boardStore'
import { showToast } from '@/store/toastStore'

/** Saves the boards to the user's downloads folder as a JSON file. */
export function downloadBoards(boards: Board[]) {
  const now = new Date()
  const json = JSON.stringify(toExportFile(boards, now), null, 2)
  // A Blob is a file that only exists in memory. Giving it a temporary URL and
  // "clicking" a download link to it makes the browser save it to disk.
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = exportFileName(boards, now)
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * Opens the file picker, then checks and imports the chosen file. Must be
 * called from a click, or the browser won't open the picker.
 */
export function importFromFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json,.json'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('That file is too big to be a board export.')
      return
    }
    const result = parseExportFile(await file.text())
    if (!result.ok) {
      showToast(result.error)
      return
    }
    const boards = toNewBoards(result.boards, () => crypto.randomUUID(), new Date())
    await useBoardStore.getState().importBoards(boards)
  }
  input.click()
}

/** The "Backup" button in the top bar, with export and import options. */
export function BackupMenu({ boards, activeBoard }: { boards: Board[]; activeBoard?: Board }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close when clicking anywhere outside the menu, or pressing Escape.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function choose(action: () => void) {
    setOpen(false)
    action()
  }

  const itemClass =
    'block w-full text-left px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-transparent'

  return (
    <div ref={menuRef} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
      >
        Backup
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1 w-48 py-1 z-20 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg"
        >
          <button
            role="menuitem"
            disabled={!activeBoard}
            onClick={() => choose(() => activeBoard && downloadBoards([activeBoard]))}
            className={itemClass}
          >
            Export this board
          </button>
          <button
            role="menuitem"
            disabled={boards.length === 0}
            onClick={() => choose(() => downloadBoards(boards))}
            className={itemClass}
          >
            Export all boards
          </button>
          <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
          <button role="menuitem" onClick={() => choose(importFromFile)} className={itemClass}>
            Import from a file…
          </button>
        </div>
      )}
    </div>
  )
}
