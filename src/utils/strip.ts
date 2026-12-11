import type { SplitMode } from '../types'
import { sourceSize } from './imageCanvas'
import type { CanvasSource } from './imageCanvas'

/**
 * Geometry of the whole 1×n strip.
 *
 * The strip holds whole tiles of the selected ratio. When the photo width
 * isn't a whole number of tiles, the modes avoid a vertical band differently:
 * `stretch` scales the photo up horizontally into `ceil` tiles, `squeeze`
 * scales it down horizontally into `floor` tiles, `left`/`center`/`right` keep
 * the natural scale and align the photo to that edge (the black band sits
 * opposite for left/right), and `trim` (Clip) drops one tile's worth of the
 * photo. Stretch/Squeeze only change the width, so nothing is cropped
 * vertically and no black band appears.
 *
 * The preview and the export both draw the photo onto a black canvas of this
 * size, so the leftover band is real black pixels instead of a thinner cell.
 */
export interface StripPlan {
  /** Number of output tiles. */
  count: number
  /** Strip canvas size. */
  width: number
  height: number
  /** Where the photo is drawn on the strip canvas. */
  drawX: number
  drawY: number
  drawWidth: number
  drawHeight: number
}

/** Remainders below 0.1% of the width are treated as a rounding artefact. */
const NEGLIGIBLE_REMAINDER = 0.001

/** Longest side of the composed preview canvas; exports still use full resolution. */
export const STRIP_PREVIEW_MAX = 2000

/** Size of the on-screen preview for a strip plan (capped, never upscaled). */
export function previewSize(plan: StripPlan): { width: number; height: number } {
  const scale = Math.min(1, STRIP_PREVIEW_MAX / Math.max(plan.width, plan.height))
  return {
    width: Math.max(1, Math.round(plan.width * scale)),
    height: Math.max(1, Math.round(plan.height * scale)),
  }
}

/**
 * Lay out the automatic strip for a photo of `imageWidth`×`imageHeight`
 * (already rotated and mirrored) cut into tiles of `ratioW:ratioH`.
 */
export function computeStripPlan(
  imageWidth: number,
  imageHeight: number,
  ratioW: number,
  ratioH: number,
  mode: SplitMode,
): StripPlan {
  const fallbackWidth = Math.max(1, Math.round(imageWidth) || 1)
  const fallbackHeight = Math.max(1, Math.round(imageHeight) || 1)
  if (!(imageWidth > 0) || !(imageHeight > 0) || !(ratioW > 0) || !(ratioH > 0)) {
    return {
      count: 1,
      width: fallbackWidth,
      height: fallbackHeight,
      drawX: 0,
      drawY: 0,
      drawWidth: fallbackWidth,
      drawHeight: fallbackHeight,
    }
  }

  const tileWidth = imageHeight * (ratioW / ratioH)
  const tiles = imageWidth / tileWidth
  const stretchCount = Math.max(1, Math.ceil(tiles - 1e-6))
  const squeezeCount = Math.max(1, Math.floor(tiles + 1e-6))
  const count = mode === 'squeeze'
    ? squeezeCount
    : mode === 'trim'
      ? Math.max(1, stretchCount - 1)
      : stretchCount
  const width = Math.max(1, Math.round(count * tileWidth))
  const height = Math.max(1, Math.round(imageHeight))

  if (mode === 'stretch' || mode === 'squeeze') {
    // Only the width scales: Stretch widens the photo into the whole strip,
    // Squeeze narrows it into fewer tiles. Neither leaves a black band or
    // crops the photo vertically.
    return {
      count,
      width,
      height,
      drawX: 0,
      drawY: 0,
      drawWidth: width,
      drawHeight: height,
    }
  }

  const band = Math.max(0, width - imageWidth)
  // Left/Right name where the photo is aligned, so the band ends up opposite.
  const exact = band <= imageWidth * NEGLIGIBLE_REMAINDER
  const drawX = exact || mode === 'left' ? 0 : mode === 'right' ? band : band / 2
  return {
    count,
    width,
    height,
    drawX,
    drawY: 0,
    drawWidth: imageWidth,
    drawHeight: imageHeight,
  }
}

/** Number of tiles an automatic strip produces for the given photo. */
export function countStripTiles(
  imageWidth: number,
  imageHeight: number,
  ratioW: number,
  ratioH: number,
  mode: SplitMode,
): number {
  return computeStripPlan(imageWidth, imageHeight, ratioW, ratioH, mode).count
}

/** Draw the photo onto the black strip canvas described by its plan. */
export function renderStripCanvas(
  image: CanvasSource,
  ratioW: number,
  ratioH: number,
  mode: SplitMode,
): { canvas: HTMLCanvasElement; plan: StripPlan } {
  const size = sourceSize(image)
  const plan = computeStripPlan(size.width, size.height, ratioW, ratioH, mode)
  const canvas = document.createElement('canvas')
  canvas.width = plan.width
  canvas.height = plan.height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, plan.drawX, plan.drawY, plan.drawWidth, plan.drawHeight)
  }
  return { canvas, plan }
}
