import type { CropPixels, AspectRatio, GridLayout, SplitMode } from '../types'
import { computeCellSourceRegions, computeCellOutputSize } from './geometry'
import { loadImage, prepareSource } from './imageCanvas'
import { previewSize, renderStripCanvas } from './strip'

export interface ExportOptions {
  rotation?: number
  flipX?: boolean
  flipY?: boolean
  splitMode?: SplitMode
}

/**
 * Render each grid cell from the source image into a separate Blob.
 * Returns Blobs in row-major order (same order as computeCellSourceRegions).
 */
export async function exportCells(
  imageSrc: string,
  cropPixels: CropPixels,
  layout: GridLayout,
  ratio: AspectRatio,
  options: ExportOptions = {},
): Promise<Blob[]> {
  const { rotation = 0, flipX = false, flipY = false, splitMode = 'stretch' } = options
  const image = await loadImage(imageSrc)
  const source = prepareSource(image, rotation, flipX, flipY)
  const { width: outW, height: outH } = computeCellOutputSize(ratio.width, ratio.height)

  function encode(draw: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    draw(ctx)
    return canvasToBlob(canvas)
  }

  if (layout.auto === 'strip') {
    // The preview crops into the composed strip canvas (which already carries
    // the rotation, the mirror, and the black leftover band), so the export
    // slices the very same composition into equal columns. The preview canvas
    // is capped, so map its crop rect back to the full-resolution strip.
    const { canvas, plan } = renderStripCanvas(source, ratio.width, ratio.height, splitMode)
    const preview = previewSize(plan)
    const scaleX = canvas.width / preview.width
    const scaleY = canvas.height / preview.height
    const crop = {
      x: cropPixels.x * scaleX,
      y: cropPixels.y * scaleY,
      width: cropPixels.width * scaleX,
      height: cropPixels.height * scaleY,
    }
    return Promise.all(
      computeCellSourceRegions(crop, 1, plan.count).map(region => encode(ctx =>
        ctx.drawImage(canvas, region.x, region.y, region.width, region.height, 0, 0, outW, outH),
      )),
    )
  }

  const crop = mirrorCrop(cropPixels, source.width, source.height, flipX, flipY)
  return Promise.all(
    computeCellSourceRegions(crop, layout.rows, layout.cols)
      .map(region => encode(ctx =>
        ctx.drawImage(source, region.x, region.y, region.width, region.height, 0, 0, outW, outH),
      )),
  )
}

/**
 * Mirrors the crop rectangle for a flipped source. The preview flips around the
 * crop frame centre, which is the image centre shifted by the pan offset; that
 * is equivalent to mirroring the source and sampling at the mirrored rectangle.
 */
function mirrorCrop(crop: CropPixels, width: number, height: number, flipX: boolean, flipY: boolean): CropPixels {
  return {
    x: flipX ? width - crop.x - crop.width : crop.x,
    y: flipY ? height - crop.y - crop.height : crop.y,
    width: crop.width,
    height: crop.height,
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('toBlob returned null'))),
      'image/jpeg',
      0.92,
    )
  })
}
