/* -------------------------------------------------------------------------- */
/*  Photo upload — reads a local image file, downscales it and hands back a    */
/*  compact data URL that is safe to keep in localStorage.                     */
/* -------------------------------------------------------------------------- */

/** The only shapes we ever render: an inline image data URL, nothing else. */
const PHOTO_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/

const ACCEPTED_TYPES = /^image\/(png|jpe?g|webp)$/i
const MAX_INPUT_BYTES = 10 * 1024 * 1024
/** Anything longer than this would choke the ~5 MB localStorage budget. */
export const MAX_PHOTO_DATA_URL_CHARS = 400_000

/** Longest edge of the stored photo — ~350 dpi at the 43 mm Cobalt header size. */
const MAX_DIMENSION = 600

export class PhotoError extends Error {}

/** True when `value` is an inline image data URL we are willing to render. */
export function isPhotoDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_PHOTO_DATA_URL_CHARS &&
    PHOTO_DATA_URL.test(value.replace(/\s/g, ''))
  )
}

/**
 * Reads a picked file into a downscaled JPEG data URL.
 * Throws `PhotoError` with a user-facing message on anything unexpected.
 */
export async function readPhotoFile(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.test(file.type)) {
    throw new PhotoError('Please choose a PNG, JPEG or WebP image.')
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError('That image is larger than 10 MB. Please pick a smaller file.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const dataUrl = downscale(image)
    if (!isPhotoDataUrl(dataUrl)) {
      throw new PhotoError('That image could not be processed. Try a different one.')
    }
    return dataUrl
  } catch (error) {
    if (error instanceof PhotoError) throw error
    throw new PhotoError('That image could not be read. It may be corrupted.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new PhotoError('That image could not be read. It may be corrupted.'))
    image.src = src
  })
}

function downscale(image: HTMLImageElement): string {
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new PhotoError('This browser cannot process images.')

  // Flatten transparency onto white so JPEG output never turns transparent.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  for (const quality of [0.9, 0.82, 0.72, 0.62]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (isPhotoDataUrl(dataUrl)) return dataUrl
  }
  throw new PhotoError('That image is too large to store. Try a smaller or simpler photo.')
}
