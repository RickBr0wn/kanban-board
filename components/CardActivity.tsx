'use client'

import { useState } from 'react'
import { useBoardStore } from '@/store/boardStore'
import { activityText, activityTimeline, formatActivityTime, type ActivityEntry } from '@/lib/activity'
import type { Card } from '@/lib/data'

type State =
  | { status: 'closed' }
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; entries: ActivityEntry[] }

/**
 * A card's history, folded away until opened. It loads the first time it is
 * opened, so the board itself never waits for it.
 */
export function CardActivity({ card }: { card: Card }) {
  const loadActivity = useBoardStore((s) => s.loadActivity)
  const [state, setState] = useState<State>({ status: 'closed' })

  async function load() {
    setState({ status: 'loading' })
    const entries = await loadActivity(card.id)
    setState(entries ? { status: 'loaded', entries: activityTimeline(entries, card.createdAt) } : { status: 'failed' })
  }

  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && (state.status === 'closed' || state.status === 'failed')) load()
      }}
      className="group"
    >
      <summary className="flex items-center gap-1 cursor-pointer select-none list-none text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-200 [&::-webkit-details-marker]:hidden">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 transition-transform group-open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
          <polyline points="9 6 15 12 9 18" />
        </svg>
        Activity
      </summary>

      <div className="mt-2">
        {state.status === 'loading' && <p className="text-sm text-slate-500">Loading…</p>}
        {state.status === 'failed' && (
          <p className="text-sm text-slate-500">
            Couldn&apos;t load the history.{' '}
            <button onClick={load} className="underline hover:text-slate-700 dark:hover:text-slate-200">Try again</button>
          </p>
        )}
        {state.status === 'loaded' && (
          <ol className="space-y-1.5">
            {state.entries.map((entry, i) => (
              <li key={i} className="flex justify-between gap-4 text-sm">
                <span className="text-slate-700 dark:text-slate-300 min-w-0 break-words">{activityText(entry)}</span>
                <time dateTime={entry.at} className="flex-shrink-0 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                  {formatActivityTime(entry.at)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  )
}
