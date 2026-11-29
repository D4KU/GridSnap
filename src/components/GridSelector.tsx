import { GRID_LAYOUTS } from '../constants'
import type { GridLayout } from '../types'
import { t } from '../i18n'

interface Props {
  selected: GridLayout
  onChange: (layout: GridLayout) => void
}

export function GridSelector({ selected, onChange }: Props) {
  return (
    <fieldset className="selector">
      <legend>{t.layout}</legend>
      <div className="grid-options">
        {GRID_LAYOUTS.map(layout => (
          <button
            key={layout.id}
            type="button"
            aria-pressed={selected.id === layout.id}
            onClick={() => onChange(layout)}
          >
            <span className="grid-glyph" aria-hidden="true" style={{
              gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
              gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
              width: Math.min(layout.cols * 6 + 2, 26),
              height: layout.rows * 6 + 2,
            }}>
              {Array.from({ length: layout.rows * layout.cols }, (_, index) => <i key={index} />)}
            </span>
            {layout.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
