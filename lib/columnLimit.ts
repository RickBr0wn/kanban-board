// Work-in-progress limits: a column may say how many cards it should hold at most.
// The app only warns about a full or overfull column; it never blocks a card.

/** Highest limit the input accepts. Anything bigger isn't really a limit. */
export const MAX_CARD_LIMIT = 999

/**
 * - 'none': the column has no limit
 * - 'under': fewer cards than the limit
 * - 'at': exactly at the limit (full)
 * - 'over': more cards than the limit
 */
export type LimitStatus = 'none' | 'under' | 'at' | 'over'

export function limitStatus(count: number, limit: number | undefined): LimitStatus {
  if (limit === undefined) return 'none'
  if (count < limit) return 'under'
  if (count === limit) return 'at'
  return 'over'
}

/** True for a whole number from 1 to MAX_CARD_LIMIT. */
export function isValidLimit(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_CARD_LIMIT
}

/**
 * Reads what the user typed into the limit box.
 * Returns the limit, null to remove the limit (empty box), or 'invalid'.
 */
export function parseLimitInput(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const value = Number(trimmed)
  return isValidLimit(value) ? value : 'invalid'
}
