import { describe, it, expect } from 'vitest'
import { GRID_LAYOUTS, ASPECT_RATIOS } from './constants'

describe('GRID_LAYOUTS', () => {
  it('has 8 layouts', () => {
    expect(GRID_LAYOUTS).toHaveLength(8)
  })
  it('each layout has rows, cols, id, label', () => {
    for (const layout of GRID_LAYOUTS) {
      expect(layout.id).toBeTruthy()
      expect(layout.rows).toBeGreaterThan(0)
      expect(layout.cols).toBeGreaterThan(0)
      expect(layout.label).toBeTruthy()
    }
  })
  it('includes a single-cell crop alongside the grid layouts', () => {
    const ids = GRID_LAYOUTS.map(l => l.id)
    expect(GRID_LAYOUTS.find(l => l.id === '1x1')).toMatchObject({ rows: 1, cols: 1, label: '1×1' })
    expect(ids).toContain('3x3')
    expect(ids).toContain('2x2')
    expect(ids).toContain('1x2')
    expect(ids).toContain('1x3')
    expect(ids).toContain('1x4')
    expect(ids).toContain('1xn')
    expect(ids).toContain('2x3')
  })
  it('marks only the 1×n layout as an automatic strip', () => {
    const strips = GRID_LAYOUTS.filter(l => l.auto === 'strip')
    expect(strips).toHaveLength(1)
    expect(strips[0].label).toBe('1×n')
  })
})

describe('ASPECT_RATIOS', () => {
  it('has 4 ratios', () => {
    expect(ASPECT_RATIOS).toHaveLength(4)
  })
  it('includes square 1:1', () => {
    const square = ASPECT_RATIOS.find(r => r.id === 'square')
    expect(square).toBeDefined()
    expect(square!.width).toBe(1)
    expect(square!.height).toBe(1)
  })
})
