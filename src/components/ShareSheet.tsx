import { useEffect, useId, useRef, useState } from 'react'
import { Download, Share2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { t } from '../i18n'
import { APP_URL } from '../utils/shareApp'
import { renderShareCard } from '../utils/renderShareCard'

const logo = `${import.meta.env.BASE_URL}favicon.svg`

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
  const qrRef = useRef<SVGSVGElement>(null)
  const [feedback, setFeedback] = useState('')
  const [card, setCard] = useState<File | null>(null)
  const [preparationFailed, setPreparationFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [sharing, setSharing] = useState(false)
  const canShareCard = Boolean(card && typeof navigator.share === 'function' && navigator.canShare?.({ files: [card] }))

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

  useEffect(() => {
    const qr = qrRef.current
    if (!qr) return
    let stale = false
    void renderShareCard(qr, logo).then(file => {
      if (!stale) setCard(file)
    }).catch(() => {
      if (!stale) setPreparationFailed(true)
    })
    return () => { stale = true }
  }, [attempt])

  function handleSaveCard() {
    if (!card) return
    const url = URL.createObjectURL(card)
    const link = document.createElement('a')
    link.href = url
    link.download = card.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setFeedback(t.cardDownloadStarted)
  }

  async function handleShareCard() {
    if (!card || sharing) return
    setSharing(true)
    setFeedback('')
    try {
      await navigator.share({ files: [card], title: 'GridSnap' })
      setFeedback(t.cardShared)
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setFeedback(t.cardShareFailed)
    } finally {
      setSharing(false)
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
        </div>

        <div className="share-actions" aria-busy={!card && !preparationFailed}>
          {canShareCard && (
            <button type="button" className="primary-button" onClick={handleShareCard} disabled={sharing}>
              <Share2 size={17} aria-hidden="true" /> {t.shareCard}
            </button>
          )}
          {preparationFailed ? (
            <button type="button" className="primary-button" onClick={() => {
              setPreparationFailed(false)
              setAttempt(attempt + 1)
            }}>{t.retryCard}</button>
          ) : card ? (
            <button type="button" className={canShareCard ? 'secondary-button' : 'primary-button'} onClick={handleSaveCard} disabled={sharing}>
              <Download size={17} aria-hidden="true" /> {t.saveCard}
            </button>
          ) : (
            <p className="share-preparing">{t.preparingCard}</p>
          )}
        </div>
        <p className="share-feedback" role="status">{preparationFailed ? t.cardFailed : feedback}</p>

        <p className="share-scan-help">{t.scanHelp}</p>
        <section className="share-install" aria-labelledby={`${id}-install`}>
          <h3 id={`${id}-install`}>{t.installTitle}</h3>
          <dl>
            {t.installSteps.map(step => (
              <div key={step.platform}>
                <dt>{step.platform}</dt>
                <dd>{step.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </dialog>
  )
}
