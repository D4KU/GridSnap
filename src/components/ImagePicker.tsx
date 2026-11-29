import { useRef, useState } from 'react'
import { ImagePlus, RefreshCw } from 'lucide-react'
import { t } from '../i18n'

interface Props {
  compact?: boolean
  disabled?: boolean
  onImageSelected: (url: string) => void
  onTrySample?: () => void
  onError: (error: string | null) => void
}

export function ImagePicker({ compact, disabled, onImageSelected, onTrySample, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const pending = useRef(false)

  async function pick(file?: File) {
    if (!file || disabled || pending.current) return
    pending.current = true
    setReading(true)
    onError(null)
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      onImageSelected(url)
    } catch {
      URL.revokeObjectURL(url)
      onError(t.imageFailed)
    } finally {
      pending.current = false
      setReading(false)
    }
  }

  const input = (
    <input ref={inputRef} type="file" accept="image/*" hidden onChange={event => {
      void pick(event.currentTarget.files?.[0])
      event.currentTarget.value = ''
    }} />
  )
  const button = (
    <button
      type="button"
      disabled={disabled || reading}
      className={compact ? 'secondary-button' : 'primary-button'}
      onClick={() => inputRef.current?.click()}
    >
      {compact ? <RefreshCw size={16} aria-hidden="true" /> : <ImagePlus size={19} aria-hidden="true" />}
      {reading ? t.openingPhoto : compact ? t.changePhoto : t.selectPhoto}
    </button>
  )

  if (compact) return <div>{input}{button}</div>

  return (
    <div className="picker-actions">
      <div
        className="photo-picker"
        data-dragging={dragging}
        onDragOver={event => { event.preventDefault(); setDragging(true) }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={event => {
          event.preventDefault()
          setDragging(false)
          void pick(event.dataTransfer.files[0])
        }}
      >
        {input}
        {button}
        <span>{t.dropPhoto}</span>
      </div>
      <button type="button" className="text-button" onClick={onTrySample} disabled={reading}>{t.trySample}</button>
    </div>
  )
}
