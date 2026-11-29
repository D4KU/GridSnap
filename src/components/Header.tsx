import { ArrowUpRight } from 'lucide-react'
import { t } from '../i18n'

interface Props {
  onShareClick: () => void
}

export function Header({ onShareClick }: Props) {
  return (
    <header className="app-header">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} width="36" height="36" alt="" />
        <span>GridSnap</span>
      </div>
      <button type="button" onClick={onShareClick} className="secondary-button">
        {t.share} <ArrowUpRight size={17} aria-hidden="true" />
      </button>
    </header>
  )
}
