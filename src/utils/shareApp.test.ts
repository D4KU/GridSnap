import { describe, expect, it } from 'vitest'
import { APP_URL } from './shareApp'

describe('APP_URL', () => {
  it('points the QR code to the GridSnap home page', () => {
    expect(APP_URL).toBe('https://kingson4wu.github.io/GridSnap/')
  })
})
