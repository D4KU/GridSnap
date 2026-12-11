import { describe, it, expect } from 'vitest'
import { computeStripPlan, countStripTiles, previewSize, STRIP_PREVIEW_MAX } from './strip'

const square = [1, 1] as const

describe('computeStripPlan', () => {
  it('fits a photo narrower than one tile into a single tile without cropping', () => {
    // 800×1200 photo, square tiles → one 1200px tile; the photo is stretched
    // horizontally to the tile width while its height stays intact.
    const plan = computeStripPlan(800, 1200, ...square, 'stretch')
    expect(plan).toEqual({
      count: 1,
      width: 1200,
      height: 1200,
      drawX: 0,
      drawY: 0,
      drawWidth: 1200,
      drawHeight: 1200,
    })
  })

  it('divides evenly when the photo width is a whole number of tiles', () => {
    const plan = computeStripPlan(3000, 1000, ...square, 'left')
    expect(plan.count).toBe(3)
    expect(plan.width).toBe(3000)
    expect(plan.height).toBe(1000)
    expect(plan.drawX).toBe(0)
    expect(plan.drawWidth).toBe(3000)
  })

  it('uses the requested tile ratio, not just squares', () => {
    // 2:1 photo, 9:16 tiles → tile width 562.5 → 4 tiles.
    const plan = computeStripPlan(2000, 1000, 9, 16, 'stretch')
    expect(plan.count).toBe(4)
    expect(plan.width).toBe(2250)
    expect(plan.drawWidth).toBe(2250)
    expect(plan.drawHeight).toBe(1000)
  })
})

describe('leftover band placement', () => {
  // 7:3 photo (2100×900) with square tiles → 3 tiles of 900px and a 600px gap.
  it('aligns the photo to the left edge in left mode, leaving the band on the right', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'left')
    expect(plan.count).toBe(3)
    expect(plan.width).toBe(2700)
    expect(plan.drawX).toBe(0)
    expect(plan.drawWidth).toBe(2100)
    expect(plan.width - (plan.drawX + plan.drawWidth)).toBe(600)
  })

  it('aligns the photo to the right edge in right mode, leaving the band on the left', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'right')
    expect(plan.drawX).toBe(600)
    expect(plan.drawWidth).toBe(2100)
  })

  it('splits the band between both ends in center mode', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'center')
    expect(plan.drawX).toBe(300)
    expect(plan.width - (plan.drawX + plan.drawWidth)).toBe(300)
  })
})

describe('stretch and squeeze', () => {
  it('stretches the photo up into the full ceil-based strip', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'stretch')
    expect(plan.count).toBe(3)
    expect(plan.width).toBe(2700)
    expect(plan.drawX).toBe(0)
    expect(plan.drawWidth).toBe(2700)
    // Only the width changes, so the height is untouched and nothing is cropped.
    expect(plan.drawHeight).toBe(900)
    expect(plan.drawY).toBe(0)
  })

  it('squeezes the photo down into the floor-based strip', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'squeeze')
    expect(plan.count).toBe(2)
    expect(plan.width).toBe(1800)
    expect(plan.drawX).toBe(0)
    expect(plan.drawWidth).toBe(1800)
    expect(plan.drawHeight).toBe(900)
  })

  it('keeps the full tile count when squeezing an exact division', () => {
    const plan = computeStripPlan(2700, 900, ...square, 'squeeze')
    expect(plan.count).toBe(3)
    expect(plan.width).toBe(2700)
    expect(plan.drawWidth).toBe(2700)
  })

  it('still produces one tile when the photo is narrower than a tile', () => {
    const plan = computeStripPlan(800, 1200, ...square, 'squeeze')
    expect(plan.count).toBe(1)
    expect(plan.drawWidth).toBe(1200)
  })
})

describe('clip', () => {
  it('drops one tile and clips the photo in clip mode', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'trim')
    expect(plan.count).toBe(2)
    expect(plan.width).toBe(1800)
    expect(plan.drawX).toBe(0)
    // The photo is wider than the strip and is clipped on the right.
    expect(plan.drawWidth).toBe(2100)
  })

  it('treats a negligible remainder as an exact division', () => {
    const plan = computeStripPlan(3000.0001, 1000, ...square, 'left')
    expect(plan.count).toBe(3)
    expect(plan.drawX).toBe(0)
    expect(plan.width).toBe(3000)
  })

  it('falls back to one tile for invalid input', () => {
    const plan = computeStripPlan(0, 0, ...square, 'left')
    expect(plan.count).toBe(1)
    expect(plan.width).toBeGreaterThan(0)
    expect(plan.height).toBeGreaterThan(0)
  })
})

describe('previewSize', () => {
  it('leaves small strips at full resolution', () => {
    const plan = computeStripPlan(1200, 900, ...square, 'stretch')
    expect(previewSize(plan)).toEqual({ width: plan.width, height: plan.height })
  })

  it('caps the longest preview side without changing the aspect', () => {
    const plan = computeStripPlan(2100, 900, ...square, 'stretch')
    const preview = previewSize(plan)
    expect(Math.max(preview.width, preview.height)).toBe(STRIP_PREVIEW_MAX)
    expect(preview.width / preview.height).toBeCloseTo(plan.width / plan.height, 2)
  })
})

describe('countStripTiles', () => {
  it('counts ceil tiles for stretch, floor tiles for squeeze, and one fewer for clip', () => {
    expect(countStripTiles(2100, 900, ...square, 'stretch')).toBe(3)
    expect(countStripTiles(2100, 900, ...square, 'squeeze')).toBe(2)
    expect(countStripTiles(2100, 900, ...square, 'trim')).toBe(2)
  })

  it('never returns zero tiles for a photo narrower than one tile', () => {
    expect(countStripTiles(800, 1200, ...square, 'squeeze')).toBe(1)
    expect(countStripTiles(800, 1200, ...square, 'trim')).toBe(1)
  })
})
