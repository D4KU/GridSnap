import { useState, useCallback, useEffect, useMemo } from 'react'
import { ArrowLeft, CheckCircle2, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, Share2, ShieldCheck, X, ZoomIn } from 'lucide-react'
import samplePhoto from './assets/sample-lake.jpg'
import { Header } from './components/Header'
import { ImagePicker } from './components/ImagePicker'
import { CropArea } from './components/CropArea'
import { GridSelector } from './components/GridSelector'
import { RatioSelector } from './components/RatioSelector'
import { SaveButton } from './components/SaveButton'
import { SplitModeSelector } from './components/SplitModeSelector'
import { useCropState } from './hooks/useCropState'
import { exportCells } from './utils/canvasExport'
import { saveToGallery } from './utils/saveToGallery'
import { GRID_LAYOUTS, ASPECT_RATIOS, DEFAULT_SPLIT_MODE } from './constants'
import type { GridLayout, AspectRatio, SplitMode } from './types'
import { t } from './i18n'
import { ShareSheet } from './components/ShareSheet'

const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export default function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [layout, setLayout] = useState<GridLayout>(GRID_LAYOUTS[0])
  const [ratio, setRatio] = useState<AspectRatio>(ASPECT_RATIOS[0])
  const [loading, setLoading] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<{ text: string; cancelled?: true } | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [splitMode, setSplitMode] = useState<SplitMode>(DEFAULT_SPLIT_MODE)
  const [stripTiles, setStripTiles] = useState<number | null>(null)

  const { crop, zoom, minZoom, cropPixels, onCropChange, onZoomChange, onMinZoomChange, onCropComplete, reset } =
    useCropState()
  const snapshot = useMemo(
    () => ({ imageSrc, cropPixels, layout, ratio, rotation, flipX, flipY, splitMode }),
    [imageSrc, cropPixels, layout, ratio, rotation, flipX, flipY, splitMode],
  )
  const [preparedExport, setPreparedExport] = useState<{ snapshot: typeof snapshot; blobs: Blob[] } | null>(null)
  const readyBlobs = preparedExport?.snapshot === snapshot ? preparedExport.blobs : null
  const tileCount = layout.auto === 'strip' ? (stripTiles ?? 1) : layout.rows * layout.cols

  useEffect(() => {
    return () => {
      if (imageSrc?.startsWith('blob:')) URL.revokeObjectURL(imageSrc)
    }
  }, [imageSrc])

  const handleImageSelected = useCallback(
    (dataUrl: string) => {
      setImageSrc(dataUrl)
      setImageError(null)
      setSaveError(false)
      setSaveFeedback(null)
      setRotation(0)
      setFlipX(false)
      setFlipY(false)
      reset()
    },
    [reset],
  )

  const handleLayoutChange = useCallback(
    (newLayout: GridLayout) => {
      if (newLayout.id === layout.id) return
      setLayout(newLayout)
      setSaveFeedback(null)
      setSaveError(false)
      setPreparedExport(null)
    },
    [layout.id],
  )

  const handleRatioChange = useCallback(
    (newRatio: AspectRatio) => {
      if (newRatio.id === ratio.id) return
      setRatio(newRatio)
      setSaveFeedback(null)
      setSaveError(false)
      setPreparedExport(null)
    },
    [ratio.id],
  )

  const handleSplitModeChange = useCallback((mode: SplitMode) => {
    if (mode === splitMode) return
    setSplitMode(mode)
    setSaveFeedback(null)
    setSaveError(false)
    setPreparedExport(null)
    // Stretch/Left/Center/Right all use the full ceil-based strip width, so the
    // current crop rect survives those switches. Squeeze and Clip change the
    // frame width, so re-frame from the whole strip.
    const keepsFrame = mode !== 'squeeze' && mode !== 'trim'
      && splitMode !== 'squeeze' && splitMode !== 'trim'
    if (!keepsFrame) reset()
  }, [splitMode, reset])

  const handleFlipX = useCallback(() => {
    setFlipX(value => !value)
    setSaveFeedback(null)
    setSaveError(false)
  }, [])

  const handleFlipY = useCallback(() => {
    setFlipY(value => !value)
    setSaveFeedback(null)
    setSaveError(false)
  }, [])

  function handleBackHome() {
    setImageSrc(null)
    setLayout(GRID_LAYOUTS[0])
    setRatio(ASPECT_RATIOS[0])
    setRotation(0)
    setFlipX(false)
    setFlipY(false)
    setSplitMode(DEFAULT_SPLIT_MODE)
    setStripTiles(null)
    setImageError(null)
    setSaveError(false)
    setSaveFeedback(null)
    setPreparedExport(null)
    reset()
  }

  const handleSave = useCallback(async () => {
    if (!imageSrc || !cropPixels) return
    setLoading(true)
    setSaveError(false)
    setSaveFeedback(null)
    try {
      const blobs = readyBlobs ?? await exportCells(imageSrc, cropPixels, layout, ratio, { rotation, flipX, flipY, splitMode })
      const result = await saveToGallery(blobs, () => {
        setSaveFeedback({ text: isAppleMobile ? t.saveToPhotosHint(blobs.length) : t.systemSaveOpen })
      })
      if (result === 'ready') {
        setSaveFeedback(null)
        setPreparedExport({ snapshot, blobs })
        return
      }
      setPreparedExport(null)
      const text = result === 'shared' ? t.shareCompleted
        : result === 'opened' ? t.imagesOpened : t.downloadStarted(blobs.length)
      setSaveFeedback({ text })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setSaveFeedback({ text: t.saveCancelled, cancelled: true })
      } else {
        setSaveFeedback(null)
        setSaveError(true)
      }
    } finally {
      setLoading(false)
    }
  }, [imageSrc, cropPixels, layout, ratio, rotation, flipX, flipY, splitMode, readyBlobs, snapshot])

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
                onError={setImageError}
              />
              {imageError && <p className="app-error" role="alert">{imageError}</p>}
              <p className="privacy-note"><ShieldCheck size={17} aria-hidden="true" /> {t.privatePhoto}</p>
            </section>
            <figure className="sample">
              <div className="sample-tiles" aria-hidden="true">
                <img src={samplePhoto} alt="" width="2000" height="1500" />
                {Array.from({ length: 9 }, (_, index) => <span key={index} />)}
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
          <div className="editor-header">
            <div className="editor-heading">
              <button className="icon-button" type="button" aria-label={t.backHome} title={t.backHome} disabled={loading} onClick={handleBackHome}>
                <ArrowLeft size={20} aria-hidden="true" />
              </button>
              <h1 id="editor-title">{t.editor}</h1>
              <ImagePicker compact disabled={loading} onImageSelected={handleImageSelected} onError={setImageError} />
              <button className="icon-button editor-share" type="button" aria-label={t.share} onClick={() => setShareOpen(true)}>
                <Share2 size={18} aria-hidden="true" />
              </button>
              <SaveButton disabled={!cropPixels} loading={loading} ready={Boolean(readyBlobs)} count={tileCount} onClick={handleSave} />
            </div>
            {imageError && <p className="app-error picker-error" role="alert">{imageError}</p>}
          </div>
          <section className="editor-preview" aria-labelledby="editor-title">
            <div className="crop-stage">
              <CropArea
                key={imageSrc}
                imageSrc={imageSrc}
                layout={layout}
                ratio={ratio}
                crop={crop}
                zoom={zoom}
                minZoom={minZoom}
                rotation={rotation}
                flipX={flipX}
                flipY={flipY}
                splitMode={splitMode}
                onCropChange={onCropChange}
                onZoomChange={onZoomChange}
                onMinZoomChange={onMinZoomChange}
                onCropComplete={onCropComplete}
                onStripTilesChange={setStripTiles}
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
                <button type="button" className="icon-button" aria-label={t.mirrorHorizontal} title={t.mirrorHorizontal} aria-pressed={flipX} onClick={handleFlipX}>
                  <FlipHorizontal size={19} aria-hidden="true" />
                </button>
                <button type="button" className="icon-button" aria-label={t.mirrorVertical} title={t.mirrorVertical} aria-pressed={flipY} onClick={handleFlipY}>
                  <FlipVertical size={19} aria-hidden="true" />
                </button>
              </div>
              <label className="zoom-control">
                <ZoomIn size={19} aria-hidden="true" />
                <span>{t.zoom}</span>
                <input
                  type="range"
                  aria-label={t.zoom}
                  min={minZoom}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={event => onZoomChange(event.currentTarget.valueAsNumber)}
                />
                <output>{zoom.toFixed(2).replace(/0$/, '')}×</output>
              </label>
            </div>
          </section>
          <aside className="editor-settings">
            <GridSelector selected={layout} onChange={handleLayoutChange} />
            {layout.auto === 'strip' && <p className="selector-hint">{t.stripHint}</p>}
            <RatioSelector selected={ratio} onChange={handleRatioChange} />
            {layout.auto === 'strip' && <SplitModeSelector selected={splitMode} onChange={handleSplitModeChange} />}
            {saveError && <p className="app-error" role="alert">{t.saveFailed}</p>}
            <div className={saveFeedback ? 'save-feedback export-toast' : 'save-feedback'} role="status">
              {readyBlobs && !loading && !saveFeedback && <p>{t.exportReady}</p>}
              {saveFeedback && (
                <p>
                  {!saveFeedback.cancelled && <CheckCircle2 size={18} aria-hidden="true" />}
                  <span>
                    {!saveFeedback.cancelled && <strong>{t.exportComplete}</strong>}
                    <span>{saveFeedback.text}</span>
                  </span>
                  <button className="icon-button" type="button" aria-label={t.close} onClick={() => setSaveFeedback(null)}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </p>
              )}
            </div>
          </aside>
        </main>
      )}
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  )
}
