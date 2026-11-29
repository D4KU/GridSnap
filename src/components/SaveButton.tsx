import { Download, LoaderCircle } from 'lucide-react'
import { t } from '../i18n'

interface Props {
  disabled: boolean
  loading: boolean
  ready: boolean
  count: number
  onClick: () => void
}

export function SaveButton({ disabled, loading, ready, count, onClick }: Props) {
  const Icon = loading ? LoaderCircle : Download
  return (
    <button type="button" className="primary-button save-button"
      aria-busy={loading} disabled={disabled || loading} onClick={onClick}>
      <Icon size={19} className={loading ? 'spinner' : undefined} aria-hidden="true" />
      {loading ? t.saving : ready ? t.finishSave : count === 1 ? t.savePhoto : t.saveTiles(count)}
    </button>
  )
}
