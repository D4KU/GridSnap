import { useEffect, useId, useRef, useState } from 'react'
import { Copy, Download, MessageCircle, MessagesSquare, Send, Share2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { t } from '../i18n'
import { buildShareUrl, copyToClipboard, shareViaWebShare, APP_URL } from '../utils/shareApp'
import { downloadShareCard } from '../utils/downloadShareCard'

const logo = `${import.meta.env.BASE_URL}favicon.svg`
const displayUrl = new URL(APP_URL).host + new URL(APP_URL).pathname
const platforms = [
  { id: 'x', label: 'X', icon: null },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'telegram', label: 'Telegram', icon: Send },
] as const

interface Props {
  open: boolean
  onClose: () => void
}

export function ShareSheet({ open, onClose }: Props) {
  return open ? <ShareDialog onClose={onClose} /> : null
}

function ShareDialog({ onClose }: Pick<Props, 'onClose'>) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const linkRef = useRef<HTMLInputElement>(null)
  const qrRef = useRef<SVGSVGElement>(null)
  const [feedback, setFeedback] = useState('')
  const [savingCard, setSavingCard] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current!
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  function close() {
    dialogRef.current?.close()
    onClose()
  }

  async function handleCopy(wechat = false) {
    try {
      await copyToClipboard(APP_URL)
      setFeedback(wechat ? t.wechatCopied : t.copied)
    } catch {
      setFeedback(t.copyFailed)
      linkRef.current?.focus()
      linkRef.current?.select()
    }
  }

  async function handleMore() {
    setFeedback('')
    try {
      await shareViaWebShare('GridSnap', t.shareText)
      setFeedback(t.linkShared)
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setFeedback(t.shareFailed)
    }
  }

  async function handleSaveCard() {
    const qr = qrRef.current
    if (!qr || savingCard) return
    setSavingCard(true)
    setFeedback('')
    try {
      await downloadShareCard(qr, logo, t.scan, displayUrl)
      setFeedback(t.cardDownloadStarted)
    } catch {
      setFeedback(t.cardFailed)
    } finally {
      setSavingCard(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="share-dialog"
      data-testid="sheet-backdrop"
      aria-labelledby={`${id}-title`}
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}
    >
      <div className="share-content">
        <div className="dialog-heading">
          <h2 id={`${id}-title`}>{t.shareTitle}</h2>
          <button className="icon-button" type="button" aria-label={t.close} onClick={close}>
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <p className="share-intro">{t.shareIntro}</p>

        <div className="share-card">
          <div className="brand"><img src={logo} width="32" height="32" alt="" /><span>GridSnap</span></div>
          <QRCodeSVG
            ref={qrRef}
            value={APP_URL}
            size={200}
            marginSize={4}
            level="H"
            imageSettings={{ src: logo, width: 32, height: 32, excavate: true }}
            role="img"
            title={t.scan}
          />
          <p>{t.scan}</p>
          <button type="button" className="secondary-button" onClick={handleSaveCard} disabled={savingCard}>
            <Download size={16} aria-hidden="true" /> {savingCard ? t.saving : t.saveCard}
          </button>
        </div>

        <label className="link-label" htmlFor={`${id}-link`}>{t.appLink}</label>
        <div className="share-link">
          <input ref={linkRef} id={`${id}-link`} value={APP_URL} readOnly onFocus={event => event.currentTarget.select()} />
          <button type="button" className="secondary-button" onClick={() => void handleCopy()}>
            <Copy size={16} aria-hidden="true" /> <span aria-live="polite">{feedback === t.copied ? t.copied : t.copyLink}</span>
          </button>
        </div>

        <p className="share-feedback" role="status">{feedback === t.copied ? '' : feedback}</p>
        <div className="share-platforms">
          {platforms.map(({ id, label, icon: Icon }) => (
            <a key={id} href={buildShareUrl(id, t.shareText)} target="_blank" rel="noopener noreferrer">
              {Icon ? <Icon size={19} aria-hidden="true" /> : <span className="x-mark" aria-hidden="true">𝕏</span>}{label}
            </a>
          ))}
          <button type="button" onClick={() => void handleCopy(true)}>
            <MessagesSquare size={19} aria-hidden="true" />WeChat
          </button>
        </div>
        {typeof navigator.share === 'function' && (
          <button type="button" className="text-button device-share" onClick={handleMore}>
            <Share2 size={17} aria-hidden="true" /> {t.moreOptions}
          </button>
        )}
      </div>
    </dialog>
  )
}
