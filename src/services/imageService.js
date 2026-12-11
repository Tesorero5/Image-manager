import { supabase } from '../config/supabase.js'

const IMAGES_SELECT =
  'id, name, url, public_id, asset_id, format, size, width, height, status, created_at'
const REGISTER_FUNCTION_NAME = 'register-upload'
const DELETE_FUNCTION_NAME = 'delete-image'

async function extractFunctionError(error, fallbackMessage) {
  let message = error?.message || fallbackMessage
  let status = null

  const context = error?.context
  if (context && typeof context.json === 'function') {
    status = typeof context.status === 'number' ? context.status : null
    const payload = await context.json().catch(() => null)
    if (payload?.error) {
      message = payload.error
    }
  }

  const wrapped = new Error(message)
  if (status !== null) {
    wrapped.status = status
  }
  return wrapped
}

/**
 * Lista las imágenes registradas en Supabase ordenadas de la más reciente a la más antigua.
 * @returns {Promise<Array<object>>}
 */
export async function listImages() {
  const { data, error } = await supabase
    .from('images')
    .select(IMAGES_SELECT)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'No se pudieron obtener las imágenes.')
  }

  return data ?? []
}

/**
 * Registra en Supabase una imagen previamente subida a Cloudinary mediante la Edge Function.
 * @param {string} publicId
 * @returns {Promise<object>}
 */
export async function registerUpload(publicId) {
  if (!publicId || typeof publicId !== 'string') {
    throw new Error('Falta el public_id para registrar la imagen.')
  }

  const { data, error } = await supabase.functions.invoke(
    REGISTER_FUNCTION_NAME,
    {
      method: 'POST',
      body: { public_id: publicId },
    },
  )

  if (error) {
    throw await extractFunctionError(error, 'No se pudo registrar la imagen.')
  }

  if (!data?.image) {
    throw new Error('La respuesta del registro de imagen está incompleta.')
  }

  return data.image
}

/**
 * Elimina una imagen en Cloudinary y Supabase mediante la Edge Function protegida.
 * @param {{ id?: string, publicId?: string, adminToken: string }} params
 * @returns {Promise<{ id: string, public_id: string }>}
 */
export async function deleteImage({ id, publicId, adminToken }) {
  const token = typeof adminToken === 'string' ? adminToken.trim() : ''
  if (!token) {
    throw new Error('Se requiere el token de administrador.')
  }

  if (!id && !publicId) {
    throw new Error('Falta el identificador de la imagen a eliminar.')
  }

  const { data, error } = await supabase.functions.invoke(DELETE_FUNCTION_NAME, {
    method: 'POST',
    headers: {
      'x-admin-token': token,
    },
    body: {
      ...(id ? { id } : {}),
      ...(publicId ? { public_id: publicId } : {}),
    },
  })

  if (error) {
    throw await extractFunctionError(error, 'No se pudo eliminar la imagen.')
  }

  if (!data?.deleted) {
    throw new Error('La respuesta de eliminación está incompleta.')
  }

  return data.deleted
}
