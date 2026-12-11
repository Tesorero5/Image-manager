import { supabase } from '../config/supabase.js'
import { validateImage } from '../utils/validateImage.js'

const SIGNATURE_FUNCTION_NAME = 'create-upload-signature'

/**
 * Solicita a la Edge Function una firma válida para subir imágenes a Cloudinary.
 * @returns {Promise<{
 *   signature: string,
 *   timestamp: number,
 *   api_key: string,
 *   cloud_name: string,
 *   folder: string
 * }>}
 */
export async function getUploadSignature() {
  const { data, error } = await supabase.functions.invoke(
    SIGNATURE_FUNCTION_NAME,
    { method: 'POST' },
  )

  if (error) {
    throw new Error(error.message || 'No se pudo obtener la firma de subida.')
  }

  const cloudName =
    data?.cloud_name || import.meta.env.VITE_CLOUDINARY_CLOUD_NAME

  if (
    !data?.signature ||
    !data?.timestamp ||
    !data?.api_key ||
    !data?.folder ||
    !cloudName
  ) {
    throw new Error('La respuesta de firma de Cloudinary está incompleta.')
  }

  return {
    signature: data.signature,
    timestamp: data.timestamp,
    api_key: data.api_key,
    cloud_name: cloudName,
    folder: data.folder,
  }
}

/**
 * Sube una imagen directamente a Cloudinary usando Fetch API y firma del servidor.
 * Reutilizable para subidas individuales y múltiples.
 * @param {File} file
 * @param {{
 *   onProgress?: (progress: number) => void,
 *   signal?: AbortSignal,
 *   signatureData?: Awaited<ReturnType<typeof getUploadSignature>>
 * }} [options]
 * @returns {Promise<object>}
 */
export async function uploadToCloudinary(file, options = {}) {
  const { onProgress, signal, signatureData } = options

  const validation = validateImage(file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  onProgress?.(0)

  const auth = signatureData ?? (await getUploadSignature())
  onProgress?.(30)

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', auth.api_key)
  formData.append('timestamp', String(auth.timestamp))
  formData.append('signature', auth.signature)
  formData.append('folder', auth.folder)

  const uploadUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(auth.cloud_name)}/image/upload`
  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
    signal,
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      payload?.error?.message || 'No se pudo subir la imagen a Cloudinary.',
    )
  }

  onProgress?.(100)
  return payload
}
