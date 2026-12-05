'use client'

import { useEffect, useRef } from 'react'

export type ShortcutHandlers = {
  onEscape: () => void
  onFocusSearch: () => void
  onToggleShortcuts: () => void
  onNewBoard: () => void
  onNewColumn: () => void
  onNewCard: () => void
}

/**
 * Board-wide keyboard shortcuts:
 *   /  focus search      ?  show shortcuts     Esc  close things
 *   b  new board         c  new column         n    new card
 *
 * Letter keys are ignored while typing in a text field. Esc always works.
 */
export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  // Keep the latest handlers in a ref so the key listener is added once,
  // but always calls the current versions (which see current state).
  const handlersRef = useRef(handlers)
  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const h = handlersRef.current
      const target = e.target as HTMLElement
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

      if (e.key === 'Escape') {
        h.onEscape()
        return
      }
      if (typing) return

      switch (e.key) {
        case '/':
          e.preventDefault()
          h.onFocusSearch()
          break
        case '?':
          h.onToggleShortcuts()
          break
        case 'b':
        case 'B':
          e.preventDefault()
          h.onNewBoard()
          break
        case 'c':
        case 'C':
          e.preventDefault()
          h.onNewColumn()
          break
        case 'n':
        case 'N':
          e.preventDefault()
          h.onNewCard()
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
