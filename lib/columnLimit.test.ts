import { describe, it, expect } from 'vitest'
import { isValidLimit, limitStatus, parseLimitInput } from '@/lib/columnLimit'

describe('limitStatus', () => {
  it('is "none" when the column has no limit', () => {
    expect(limitStatus(10, undefined)).toBe('none')
  })

  it('compares the card count with the limit', () => {
    expect(limitStatus(2, 3)).toBe('under')
    expect(limitStatus(3, 3)).toBe('at')
    expect(limitStatus(4, 3)).toBe('over')
  })

  it('treats an empty column as under the limit', () => {
    expect(limitStatus(0, 1)).toBe('under')
  })
})

describe('isValidLimit', () => {
  it.each([1, 3, 999])('accepts %s', (n) => expect(isValidLimit(n)).toBe(true))
  it.each([0, -1, 1.5, 1000, NaN, '3', null])('refuses %s', (n) => expect(isValidLimit(n)).toBe(false))
})

describe('parseLimitInput', () => {
  it('reads a whole number', () => {
    expect(parseLimitInput('3')).toBe(3)
    expect(parseLimitInput(' 12 ')).toBe(12)
  })

  it('treats an empty box as "no limit"', () => {
    expect(parseLimitInput('')).toBeNull()
    expect(parseLimitInput('   ')).toBeNull()
  })

  it.each(['0', '-2', '2.5', 'abc', '1e3', '1000'])('refuses %s', (text) => {
    expect(parseLimitInput(text)).toBe('invalid')
  })
})
