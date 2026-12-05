import { describe, it, expect } from 'vitest'
import { getDueDateStatus } from '@/lib/dueDate'

// A fixed "today" so the tests give the same result on any day: 10 June 2026, mid-afternoon.
const today = new Date(2026, 5, 10, 15, 30)

describe('getDueDateStatus', () => {
  it('marks a past date as overdue', () => {
    expect(getDueDateStatus('2026-06-09', today)).toEqual({ label: 'Jun 9 · Overdue', tone: 'overdue' })
  })

  it('marks today as today, whatever the time of day', () => {
    expect(getDueDateStatus('2026-06-10', today)).toEqual({ label: 'Jun 10 · Today', tone: 'today' })
  })

  it('marks the next 3 days as soon', () => {
    expect(getDueDateStatus('2026-06-11', today).tone).toBe('soon')
    expect(getDueDateStatus('2026-06-13', today).tone).toBe('soon')
  })

  it('shows dates more than 3 days away plainly', () => {
    expect(getDueDateStatus('2026-06-14', today)).toEqual({ label: 'Jun 14', tone: 'later' })
  })

  it('counts days correctly across a clock change', () => {
    // Clocks go back on 25 Oct 2026 in the UK, so that "day" is 25 hours long.
    const beforeChange = new Date(2026, 9, 24, 12)
    expect(getDueDateStatus('2026-10-27', beforeChange).tone).toBe('soon')
    expect(getDueDateStatus('2026-10-28', beforeChange).tone).toBe('later')
  })

  describe('in a done column', () => {
    it('never shows an overdue date as overdue', () => {
      expect(getDueDateStatus('2026-06-01', today, true)).toEqual({ label: 'Jun 1', tone: 'later' })
    })

    it('never shows today or soon either', () => {
      expect(getDueDateStatus('2026-06-10', today, true).tone).toBe('later')
      expect(getDueDateStatus('2026-06-12', today, true).tone).toBe('later')
    })
  })
})
