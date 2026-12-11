import { formatFileSize } from './formatFileSize.js'

export const MAX_IMAGE_SIZE_MB = 10
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
export const MAX_IMAGES_PER_UPLOAD = 10
export const MAX_CONCURRENT_UPLOADS = 3

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]

export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'avif']

function hasAllowedFormat(file) {
  const mimeType = file.type?.toLowerCase().trim()
  if (mimeType) {
    return ALLOWED_IMAGE_TYPES.includes(mimeType)
  }

  const extension = file.name?.split('.').pop()?.toLowerCase()
  return Boolean(extension && ALLOWED_IMAGE_EXTENSIONS.includes(extension))
}

/**
 * Valida formato y tamaño máximo de un archivo de imagen.
 * @param {File} file
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateImage(file) {
  if (!file) {
    return { valid: false, error: 'No se seleccionó ningún archivo.' }
  }

  if (!hasAllowedFormat(file)) {
    return {
      valid: false,
      error: 'Formato no permitido. Usa JPEG, PNG, WebP o AVIF.',
    }
  }

  if (typeof file.size !== 'number' || file.size <= 0) {
    return { valid: false, error: 'El archivo está vacío o no es válido.' }
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `La imagen supera el límite de ${MAX_IMAGE_SIZE_MB} MB (${formatFileSize(file.size)}).`,
    }
  }

  return { valid: true, error: null }
}

export default validateImage
