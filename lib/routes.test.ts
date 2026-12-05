import { describe, it, expect } from 'vitest'
import { redirectFor } from '@/lib/routes'

describe('redirectFor', () => {
  describe('signed out', () => {
    it('lets the public pages through', () => {
      for (const path of ['/', '/login', '/privacy', '/terms', '/auth/callback']) {
        expect(redirectFor(path, false)).toBeNull()
      }
    })

    it('sends the board and any other page to sign in', () => {
      expect(redirectFor('/board', false)).toBe('/login')
      expect(redirectFor('/anything-else', false)).toBe('/login')
    })

    it('does not treat a page that only starts like a public one as public', () => {
      expect(redirectFor('/loginx', false)).toBe('/login')
      expect(redirectFor('/authors', false)).toBe('/login')
      expect(redirectFor('/privacy-settings', false)).toBe('/login')
    })
  })

  describe('signed in', () => {
    it('sends the home page and sign in to the board', () => {
      expect(redirectFor('/', true)).toBe('/board')
      expect(redirectFor('/login', true)).toBe('/board')
    })

    it('lets the board and the legal pages through', () => {
      for (const path of ['/board', '/privacy', '/terms', '/auth/callback']) {
        expect(redirectFor(path, true)).toBeNull()
      }
    })
  })
})
