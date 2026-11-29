import { useState, useCallback, useEffect } from 'react'
import { RotateCcw, RotateCw, ShieldCheck, ZoomIn } from 'lucide-react'
import samplePhoto from './assets/alpine-lake.jpg'
import { Header } from './components/Header'
import { ImagePicker } from './components/ImagePicker'
import { CropArea } from './components/CropArea'
import { GridSelector } from './components/GridSelector'
import { RatioSelector } from './components/RatioSelector'
import { SaveButton } from './components/SaveButton'
import { useCropState } from './hooks/useCropState'
import { exportCells } from './utils/canvasExport'
import { saveToGallery } from './utils/saveToGallery'
import { GRID_LAYOUTS, ASPECT_RATIOS } from './constants'
import type { GridLayout, AspectRatio } from './types'
import { t } from './i18n'
import { ShareSheet } from './components/ShareSheet'

export default function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [layout, setLayout] = useState<GridLayout>(GRID_LAYOUTS[0])
  const [ratio, setRatio] = useState<AspectRatio>(ASPECT_RATIOS[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [rotation, setRotation] = useState(0)

  const { crop, zoom, cropPixels, onCropChange, onZoomChange, onCropComplete, reset } =
    useCropState()

  useEffect(() => {
    return () => {
      if (imageSrc?.startsWith('blob:')) URL.revokeObjectURL(imageSrc)
    }
  }, [imageSrc])

  const handleImageSelected = useCallback(
    (dataUrl: string) => {
      setImageSrc(dataUrl)
      setError(null)
      setRotation(0)
      reset()
    },
    [reset],
  )

  const handleLayoutChange = useCallback(
    (newLayout: GridLayout) => {
      setLayout(newLayout)
      reset()
    },
    [reset],
  )

  const handleRatioChange = useCallback(
    (newRatio: AspectRatio) => {
      setRatio(newRatio)
      reset()
    },
    [reset],
  )

  const handleSave = useCallback(async () => {
    if (!imageSrc || !cropPixels) return
    setLoading(true)
    setError(null)
    try {
      const blobs = await exportCells(imageSrc, cropPixels, layout, ratio, rotation)
      await saveToGallery(blobs)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.saveFailed)
    } finally {
      setLoading(false)
    }
  }, [imageSrc, cropPixels, layout, ratio, rotation])

  return (
    <div className="app-shell">
      <Header onShareClick={() => setShareOpen(true)} />
      {!imageSrc ? (
        <main className="home">
          <div className="home-hero">
            <section className="home-content" aria-labelledby="home-title">
              <h1 id="home-title">{t.headline}</h1>
              <p className="intro">{t.intro}</p>
              <ImagePicker
                onImageSelected={handleImageSelected}
                onTrySample={() => {
                  setLayout(GRID_LAYOUTS[1])
                  handleImageSelected(samplePhoto)
                }}
                onError={setError}
              />
              {error && <p className="app-error" role="alert">{error}</p>}
              <p className="privacy-note"><ShieldCheck size={17} aria-hidden="true" /> {t.privatePhoto}</p>
            </section>
            <figure className="sample">
              <div className="sample-tiles" aria-hidden="true">
                {Array.from({ length: 9 }, (_, index) => (
                  <span key={index} style={{
                    backgroundImage: `url(${samplePhoto})`,
                    backgroundPosition: `${index % 3 * 50}% ${Math.floor(index / 3) * 50}%`,
                  }} />
                ))}
              </div>
              <figcaption><span>{t.preview}</span><span>3 × 3</span></figcaption>
            </figure>
          </div>
          <ol className="home-steps">
            {t.steps.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}
          </ol>
        </main>
      ) : (
        <main className="editor">
          <section className="editor-preview" aria-labelledby="editor-title">
            <div className="editor-heading">
              <h1 id="editor-title">{t.editor}</h1>
              <ImagePicker compact onImageSelected={handleImageSelected} onError={setError} />
            </div>
            <div className="crop-stage">
              <CropArea
                key={imageSrc}
                imageSrc={imageSrc}
                layout={layout}
                ratio={ratio}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                onCropChange={onCropChange}
                onZoomChange={onZoomChange}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="crop-tools">
              <div className="rotate-actions">
                <button type="button" className="icon-button" aria-label={t.rotateLeft} title={t.rotateLeft} onClick={() => setRotation(r => (r + 270) % 360)}>
                  <RotateCcw size={19} aria-hidden="true" />
                </button>
                <button type="button" className="icon-button" aria-label={t.rotateRight} title={t.rotateRight} onClick={() => setRotation(r => (r + 90) % 360)}>
                  <RotateCw size={19} aria-hidden="true" />
                </button>
              </div>
              <label className="zoom-control">
                <ZoomIn size={19} aria-hidden="true" />
                <span>{t.zoom}</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={event => onZoomChange(event.currentTarget.valueAsNumber)}
                />
                <output>{zoom.toFixed(1)}×</output>
              </label>
            </div>
          </section>
          <aside className="editor-settings">
            <GridSelector selected={layout} onChange={handleLayoutChange} />
            <RatioSelector selected={ratio} onChange={handleRatioChange} />
            {error && <p className="app-error" role="alert">{error}</p>}
            <SaveButton disabled={!cropPixels} loading={loading} count={layout.rows * layout.cols} onClick={handleSave} />
          </aside>
        </main>
      )}
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  )
}
