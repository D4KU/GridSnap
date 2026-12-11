import Cropper from 'react-easy-crop'
import type { MediaSize, Size } from 'react-easy-crop'
import { useRef, useCallback, useLayoutEffect, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { GridLayout, AspectRatio, Point, CropPixels, SplitMode } from '../types'
import { computeGridAspect } from '../utils/geometry'
import { prepareSource, scaleCanvas } from '../utils/imageCanvas'
import { previewSize, renderStripCanvas } from '../utils/strip'

interface Props {
  imageSrc: string
  layout: GridLayout
  ratio: AspectRatio
  crop: Point
  zoom: number
  minZoom: number
  rotation: number
  flipX: boolean
  flipY: boolean
  splitMode: SplitMode
  onCropChange: (crop: Point) => void
  onZoomChange: (zoom: number) => void
  onMinZoomChange: (zoom: number) => void
  onCropComplete: (croppedArea: unknown, croppedAreaPixels: CropPixels) => void
  onStripTilesChange: (count: number | null) => void
}

export function CropArea({
  imageSrc,
  layout,
  ratio,
  crop,
  zoom,
  minZoom,
  rotation,
  flipX,
  flipY,
  splitMode,
  onCropChange,
  onZoomChange,
  onMinZoomChange,
  onCropComplete,
  onStripTilesChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const mediaSize = useRef<MediaSize | null>(null)
  const frameSize = useRef<Size | null>(null)
  const [mediaAspect, setMediaAspect] = useState<number | null>(null)
  const [overlayStyle, setOverlayStyle] = useState<CSSProperties>({ display: 'none' })
  const [stripSrc, setStripSrc] = useState<string | null>(null)
  const [stripTiles, setStripTiles] = useState<number | null>(null)

  const stripMode = layout.auto === 'strip'
  // Strip media is pre-rotated/pre-flipped, so the cropper itself must stay
  // upright until the composed canvas arrives.
  const cropRotation = stripMode ? 0 : rotation

  // The automatic strip is composed as a real canvas: the photo is placed on a
  // black background exactly as wide as the whole strip. The leftover band is
  // then part of the image the user sees and crops, not an overlay decoration.
  useEffect(() => {
    if (!stripMode) {
      onStripTilesChange(null)
      return
    }

    let cancelled = false
    const image = new Image()
    image.onload = () => {
      if (cancelled) return
      const source = prepareSource(image, rotation, flipX, flipY)
      const { canvas, plan } = renderStripCanvas(source, ratio.width, ratio.height, splitMode)
      const size = previewSize(plan)
      const preview = size.width === canvas.width && size.height === canvas.height
        ? canvas
        : scaleCanvas(canvas, size.width, size.height)
      setStripTiles(plan.count)
      onStripTilesChange(plan.count)
      setStripSrc(preview.toDataURL('image/jpeg', 0.92))
    }
    image.src = imageSrc

    return () => {
      cancelled = true
    }
  }, [imageSrc, stripMode, rotation, flipX, flipY, ratio.width, ratio.height, splitMode, onStripTilesChange])

  // The strip frame takes the composed canvas' aspect (the whole strip); fixed
  // grids keep the grid aspect.
  const aspect = stripMode
    ? (mediaAspect ?? 1)
    : computeGridAspect(layout.rows, layout.cols, ratio.width, ratio.height)

  // Read the crop area dimensions directly from the DOM element that
  // react-easy-crop renders. This is more reliable than computing it ourselves
  // because react-easy-crop may apply internal offsets we don't know about.
  const syncOverlay = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      const container = containerRef.current
      if (!container) return
      const cropEl = container.querySelector('[class*="CropArea"]') as HTMLElement | null
      if (!cropEl) return
      const cRect = container.getBoundingClientRect()
      const eRect = cropEl.getBoundingClientRect()
      if (eRect.width === 0 || eRect.height === 0) return
      setOverlayStyle({
        position: 'absolute',
        left: `${eRect.left - cRect.left}px`,
        top: `${eRect.top - cRect.top}px`,
        width: `${eRect.width}px`,
        height: `${eRect.height}px`,
        pointerEvents: 'none',
      })
    })
  }, [])

  // Watch for container resize and for react-easy-crop inserting/resizing
  // the crop area element (happens after image loads or aspect changes).
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    const ro = new ResizeObserver(syncOverlay)
    ro.observe(container)

    // MutationObserver catches when react-easy-crop sets inline style on
    // the crop area div (e.g. after image load changes cropSize).
    const mo = new MutationObserver(syncOverlay)
    mo.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] })

    return () => {
      ro.disconnect()
      mo.disconnect()
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [syncOverlay])

  // Re-sync when aspect changes (grid layout or ratio switch).
  useEffect(() => {
    syncOverlay()
  }, [aspect, syncOverlay])

  const isOverlayReady = overlayStyle.display !== 'none' && overlayStyle.width !== undefined
  const columnCount = stripMode ? (stripTiles ?? 1) : layout.cols

  // Mirror the photo *inside* react-easy-crop's own transform chain. The image
  // transform is `translate(crop) scaleX(-1) rotate(rotation) scale(zoom)`,
  // so the pan stays in pointer coordinates (drag right moves the photo right)
  // while the content itself is flipped. This also matches the export order:
  // the source is rotated, then mirrored, and the crop rect is remapped. The
  // strip already bakes rotation and mirroring into its composed canvas.
  const transform = `translate(${crop.x}px, ${crop.y}px)`
    + (stripMode ? '' : (flipX ? ' scaleX(-1)' : '') + (flipY ? ' scaleY(-1)' : '') + ` rotate(${rotation}deg)`)
    + ` scale(${zoom})`

  function handleCropComplete(area: unknown, pixels: CropPixels) {
    const media = mediaSize.current
    const frame = frameSize.current
    if (media && frame && media.width > 0 && media.height > 0) {
      const sidewaysMedia = cropRotation % 180 !== 0
      const width = sidewaysMedia ? media.height : media.width
      const height = sidewaysMedia ? media.width : media.height
      // Round up to a slider step so neither edge of the crop can become uncovered.
      const minimum = Math.max(frame.width / width, frame.height / height)
      onMinZoomChange(Math.min(3, Math.ceil((minimum - 1e-9) * 100) / 100))
    }
    onCropComplete(area, pixels)
  }

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <Cropper
        image={stripMode ? (stripSrc ?? imageSrc) : imageSrc}
        crop={crop}
        zoom={zoom}
        minZoom={minZoom}
        rotation={cropRotation}
        aspect={aspect}
        objectFit={stripMode ? 'contain' : 'cover'}
        transform={transform}
        onCropChange={onCropChange}
        onZoomChange={onZoomChange}
        setMediaSize={size => {
          mediaSize.current = size
          const loadedAspect = size.naturalHeight > 0 ? size.naturalWidth / size.naturalHeight : null
          if (loadedAspect) setMediaAspect(loadedAspect)
        }}
        onCropSizeChange={size => { frameSize.current = size }}
        onCropComplete={handleCropComplete}
        showGrid={false}
        style={{
          containerStyle: { overflow: 'hidden' },
        }}
      />
      {isOverlayReady && (
        <div
          data-testid="grid-overlay"
          style={{
            ...overlayStyle,
            display: 'grid',
            gridTemplateColumns: `repeat(${columnCount}, 1fr)`,
            gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
          }}
        >
          {Array.from({ length: layout.rows * columnCount }).map((_, index) => (
            // Equal cells: the leftover band is drawn by the composed image.
            <div key={index} style={{ border: '1px solid rgba(255,255,255,0.4)' }} />
          ))}
        </div>
      )}
    </div>
  )
}
