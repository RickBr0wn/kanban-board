'use client'

import { useEffect, useRef } from 'react'

/**
 * A modal dialog built on the browser's own <dialog> element.
 *
 * Opened with showModal(), the browser does the hard parts itself: the rest
 * of the page can't be clicked, tabbed to or read by a screen reader while
 * it is open; it is announced as a dialog; Escape closes it; and when it
 * closes, focus goes back to whatever was focused before (such as the card
 * that was opened).
 *
 * The <dialog> fills the screen and is see-through, with the panel (children)
 * centred inside it. So a pointer press on the <dialog> itself, rather than on
 * something inside the panel, is a press outside the panel: that closes it.
 */
export function Modal({
  label,
  labelledBy,
  onClose,
  children,
}: {
  /** What a screen reader calls the dialog. Give this or `labelledBy`. */
  label?: string
  /** The id of the heading that names the dialog. */
  labelledBy?: string
  onClose: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-labelledby={labelledBy}
      // Escape: the browser would close the dialog itself, behind React's
      // back. Let the parent close it instead, by unmounting it.
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onPointerDown={(e) => {
        // In React, events inside the dialog still reach the components
        // around it, such as the card it was opened from, which would start
        // a drag. Stop them here.
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-4 backdrop:bg-black/60 open:flex items-center justify-center"
    >
      {children}
    </dialog>
  )
}
