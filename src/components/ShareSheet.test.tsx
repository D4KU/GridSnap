import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ShareSheet } from './ShareSheet'

describe('ShareSheet', () => {
  const dialog = HTMLDialogElement.prototype
  beforeAll(() => {
    // jsdom exposes dialog elements without the native modal methods.
    Object.defineProperties(dialog, {
      showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
      close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
    })
  })
  afterAll(() => {
    Reflect.deleteProperty(dialog, 'showModal')
    Reflect.deleteProperty(dialog, 'close')
  })
  it('renders nothing when open=false', () => {
    const { container } = render(<ShareSheet open={false} onClose={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the sheet when open=true', () => {
    render(<ShareSheet open={true} onClose={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Share GridSnap' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Scan to open GridSnap' })).toBeInTheDocument()
  })

  it('shows X, WhatsApp, Telegram, WeChat labels', () => {
    render(<ShareSheet open={true} onClose={() => {}} />)
    expect(screen.getByText('X')).toBeInTheDocument()
    expect(screen.getByText('WhatsApp')).toBeInTheDocument()
    expect(screen.getByText('Telegram')).toBeInTheDocument()
    expect(screen.getByText('WeChat')).toBeInTheDocument()
  })

  it('shows Copy button', () => {
    render(<ShareSheet open={true} onClose={() => {}} />)
    expect(screen.getByText('Copy')).toBeInTheDocument()
  })

  it('calls onClose when backdrop is clicked', async () => {
    const onClose = vi.fn()
    render(<ShareSheet open={true} onClose={onClose} />)
    const backdrop = document.querySelector('[data-testid="sheet-backdrop"]')!
    await userEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('shows Copied! after Copy is clicked', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
      writable: true,
    })
    render(<ShareSheet open={true} onClose={() => {}} />)
    await userEvent.click(screen.getByText('Copy'))
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('selects the app link when clipboard access is denied', async () => {
    render(<ShareSheet open={true} onClose={() => {}} />)
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Clipboard denied'))
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(screen.getByRole('status')).toHaveTextContent('Select the link to copy it manually.')
    const link = screen.getByRole<HTMLInputElement>('textbox', { name: 'App link' })
    expect(link).toHaveFocus()
    expect(link.selectionEnd).toBe(link.value.length)
  })

  it('shows wechat copied toast after WeChat is clicked', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
      writable: true,
    })
    render(<ShareSheet open={true} onClose={() => {}} />)
    await userEvent.click(screen.getByText('WeChat'))
    expect(screen.getByText('Link copied — paste in WeChat to share')).toBeInTheDocument()
  })
})
