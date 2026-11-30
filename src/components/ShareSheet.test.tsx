import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ShareSheet } from './ShareSheet'

vi.mock('../utils/renderShareCard', () => ({ renderShareCard: () => new Promise(() => {}) }))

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

  it('shows install instructions without exposing a URL or link actions', () => {
    render(<ShareSheet open onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Add to your home screen' })).toBeInTheDocument()
    expect(screen.getByText('iPhone / iPad · Safari')).toBeInTheDocument()
    expect(screen.getByText('Android · Chrome')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('calls onClose when backdrop is clicked', async () => {
    const onClose = vi.fn()
    render(<ShareSheet open={true} onClose={onClose} />)
    const backdrop = document.querySelector('[data-testid="sheet-backdrop"]')!
    await userEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledOnce()
  })

})
