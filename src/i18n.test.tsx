import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { t } from './i18n'
import App from './App'

describe('t.steps', () => {
  it('has exactly 3 steps', () => {
    expect(t.steps).toHaveLength(3)
  })

  it('each step is a non-empty string', () => {
    for (const step of t.steps) {
      expect(typeof step).toBe('string')
      expect(step.length).toBeGreaterThan(0)
    }
  })
})

describe('Home empty state', () => {
  it('shows all 3 onboarding steps before image is selected', () => {
    render(<App />)
    for (const step of t.steps) {
      expect(screen.getByText(step)).toBeInTheDocument()
    }
  })
})

describe('share strings', () => {
  it.each([
    ['en-US', 'Save Image', 'Save 3 Images', 'View More'],
    ['zh-CN', '存储图像', '存储 3 张图像', '查看更多'],
    ['zh-TW', '儲存影像', '儲存 3 張影像', '查看更多'],
    ['ja-JP', 'Save Image', 'Save 3 Images', 'View More'],
  ])('explains single and batch photo saving for %s', async (language, single, batch, more) => {
    vi.resetModules()
    const languageGetter = vi.spyOn(navigator, 'language', 'get').mockReturnValue(language)
    try {
      const { t: localized } = await import('./i18n')
      expect(localized.saveToPhotosHint(1)).toContain(single)
      expect(localized.saveToPhotosHint(3)).toContain(batch)
      expect(localized.saveToPhotosHint(3)).toContain(more)
    } finally {
      languageGetter.mockRestore()
      vi.resetModules()
    }
  })

  it('has all 5 share keys as non-empty strings', () => {
    for (const key of ['shareTitle', 'shareText', 'copyLink', 'copied', 'moreOptions'] as const) {
      expect(typeof t[key]).toBe('string')
      expect((t[key] as string).length).toBeGreaterThan(0)
    }
  })
})
