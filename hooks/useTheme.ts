'use client'

import { useSyncExternalStore } from 'react'

// The theme lives in the "dark" class on <html>. The script in app/layout.tsx
// sets it before the page draws, so there is no flash of the wrong theme.
// This hook reads that class and re-renders whenever it changes.

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

const getSnapshot = () => document.documentElement.classList.contains('dark')

// The server cannot see the page, so it assumes dark, the default theme.
const getServerSnapshot = () => true

export function useTheme() {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  function toggle() {
    const next = !isDark
    localStorage.setItem('theme', next ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', next)
  }

  return { isDark, toggle }
}
