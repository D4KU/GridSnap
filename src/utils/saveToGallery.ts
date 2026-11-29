import { zipSync } from 'fflate'

/**
 * Save an array of JPEG Blobs to the device photo library.
 *
 * iOS (Safari 15+): uses Web Share API — shows native share sheet,
 *   user taps "存储到照片图库".
 * Android / desktop: downloads a JPEG or one ZIP containing all tiles.
 * Fallback (old iOS): opens each blob in a new tab for manual long-press save.
 */
export async function saveToGallery(
  blobs: Blob[],
  onNativeShare?: () => void,
): Promise<'shared' | 'download-started' | 'opened' | 'ready'> {
  if (blobs.length === 0) throw new Error('No images to save')
  const files = blobs.map(
    (blob, i) => new File([blob], `gridsnap-${i + 1}.jpg`, { type: 'image/jpeg' }),
  )

  if (navigator.canShare && navigator.canShare({ files }) && navigator.share) {
    if (!hasShareActivation()) return 'ready'
    try {
      onNativeShare?.()
      await navigator.share({ files, title: 'GridSnap' })
    } catch (error) {
      if (error instanceof Error && error.name === 'NotAllowedError' && !hasShareActivation()) {
        return 'ready'
      }
      throw error
    }
    return 'shared'
  }

  // Android / desktop: programmatic download
  if (supportsDownload()) {
    if (files.length > 1) {
      const entries = await Promise.all(files.map(async file => [file.name, new Uint8Array(await file.arrayBuffer())] as const))
      const archive = zipSync(Object.fromEntries(entries), { level: 0 })
      downloadFile(new File([new Uint8Array(archive)], 'gridsnap-tiles.zip', { type: 'application/zip' }))
    } else {
      downloadFile(files[0])
    }
    return 'download-started'
  }

  // Fallback: open in new tab
  for (const file of files) {
    const url = URL.createObjectURL(file)
    const tab = window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    if (!tab) throw new Error('The image preview was blocked')
  }
  return 'opened'
}

function hasShareActivation(): boolean {
  return navigator.userActivation?.isActive !== false
}

function supportsDownload(): boolean {
  const a = document.createElement('a')
  return typeof a.download !== 'undefined'
}

function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 5_000)
}
