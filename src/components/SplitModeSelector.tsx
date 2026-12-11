import { SPLIT_MODES } from '../constants'
import type { SplitMode } from '../types'
import { t } from '../i18n'

interface Props {
  selected: SplitMode
  onChange: (mode: SplitMode) => void
}

export function SplitModeSelector({ selected, onChange }: Props) {
  return (
    <fieldset className="selector">
      <legend>{t.splitMode}</legend>
      <div className="split-options">
        {SPLIT_MODES.map(mode => (
          <button
            key={mode}
            type="button"
            aria-pressed={selected === mode}
            onClick={() => onChange(mode)}
          >
            {t.splitModeLabels[mode]}
          </button>
        ))}
      </div>
      <p className="selector-hint">{t.splitModeHint}</p>
    </fieldset>
  )
}
