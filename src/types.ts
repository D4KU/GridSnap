/** How the photo is placed when a strip can't be divided into exact tiles. */
export type SplitMode = 'stretch' | 'squeeze' | 'left' | 'center' | 'right' | 'trim'

export interface GridLayout {
  id: string
  rows: number
  cols: number
  label: string
  /** Automatic 1×n strip: the column count comes from the photo and tile ratio. */
  auto?: 'strip'
}

export interface AspectRatio {
  id: string
  label: string
  width: number
  height: number
}

export interface CropPixels {
  x: number
  y: number
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}
