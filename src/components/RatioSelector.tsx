import { ASPECT_RATIOS } from '../constants'
import type { AspectRatio } from '../types'
import { t } from '../i18n'

interface Props {
  selected: AspectRatio
  onChange: (ratio: AspectRatio) => void
}

export function RatioSelector({ selected, onChange }: Props) {
  return (
    <fieldset className="selector">
      <legend>{t.ratio}</legend>
      <div className="ratio-options">
        {ASPECT_RATIOS.map(ratio => (
          <button
            key={ratio.id}
            type="button"
            aria-pressed={selected.id === ratio.id}
            onClick={() => onChange(ratio)}
          >
            <span className="ratio-glyph" aria-hidden="true" style={{ aspectRatio: ratio.width / ratio.height }} />
            {ratio.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
