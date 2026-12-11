export type CanvasSource = HTMLImageElement | HTMLCanvasElement

/** Natural size of an image or canvas. */
export function sourceSize(source: CanvasSource): { width: number; height: number } {
  return source instanceof HTMLCanvasElement
    ? { width: source.width, height: source.height }
    : { width: source.naturalWidth, height: source.naturalHeight }
}

/** Draws `image` rotated by `rotation` degrees (90/180/270) onto a new canvas. */
export function rotateImageToCanvas(image: CanvasSource, rotation: number): HTMLCanvasElement {
  const { width, height } = sourceSize(image)
  const swap = rotation === 90 || rotation === 270
  const canvas = document.createElement('canvas')
  canvas.width = swap ? height : width
  canvas.height = swap ? width : height
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.drawImage(image, -width / 2, -height / 2)
  return canvas
}

/** Draws `source` mirrored horizontally and/or vertically onto a new canvas. */
export function mirrorImage(source: CanvasSource, flipX: boolean, flipY: boolean): HTMLCanvasElement {
  const { width, height } = sourceSize(source)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.translate(flipX ? canvas.width : 0, flipY ? canvas.height : 0)
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1)
  ctx.drawImage(source, 0, 0)
  return canvas
}

/**
 * Rotate then mirror an image, matching the preview and export pipelines.
 * Returns the original media untouched when there is nothing to apply.
 */
export function prepareSource(
  image: CanvasSource,
  rotation: number,
  flipX: boolean,
  flipY: boolean,
): CanvasSource {
  const rotated = rotation === 0 ? image : rotateImageToCanvas(image, rotation)
  return flipX || flipY ? mirrorImage(rotated, flipX, flipY) : rotated
}

/** Draws `source` at an exact pixel size (used to cap the preview canvas). */
export function scaleCanvas(source: CanvasSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(source, 0, 0, width, height)
  return canvas
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
