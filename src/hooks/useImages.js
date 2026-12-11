import { useCallback, useEffect, useRef, useState } from 'react'
import { uploadToCloudinary } from '../services/cloudinaryService.js'
import {
  deleteImage,
  listImages,
  registerUpload,
} from '../services/imageService.js'
import {
  MAX_CONCURRENT_UPLOADS,
  MAX_IMAGES_PER_UPLOAD,
  validateImage,
} from '../utils/validateImage.js'

let sessionAdminToken = ''

async function fetchImagesResult() {
  try {
    const data = await listImages()
    return { data, error: null }
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las imágenes.',
    }
  }
}

function createUploadItem(file, index) {
  const validation = validateImage(file)
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${index}-${file.name}`
  const previewUrl =
    typeof URL !== 'undefined' && URL.createObjectURL
      ? URL.createObjectURL(file)
      : ''

  return {
    id,
    file,
    name: file.name,
    size: file.size,
    previewUrl,
    valid: validation.valid,
    status: validation.valid ? 'pending' : 'error',
    progress: 0,
    error: validation.valid ? null : validation.error,
    image: null,
  }
}

async function runWithConcurrency(items, limit, worker) {
  let nextIndex = 0
  const workerCount = Math.min(limit, items.length)

  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++
      await worker(items[currentIndex])
    }
  })

  await Promise.all(workers)
}

/**
 * Hook para consultar, subir y administrar imágenes coordinando Cloudinary y Supabase.
 * @returns {{
 *   images: Array<object>,
 *   loading: boolean,
 *   error: string | null,
 *   refetch: () => Promise<void>,
 *   uploads: Array<object>,
 *   uploading: boolean,
 *   uploadError: string | null,
 *   enqueueFiles: (fileList: FileList | Array<File>) => Array<object>,
 *   removeUpload: (id: string) => void,
 *   startUploads: () => Promise<void>,
 *   retryUploads: (targetId?: string) => Promise<void>,
 *   uploadFiles: (fileList: FileList | Array<File>) => Promise<Array<object>>,
 *   clearUploads: () => void,
 *   isAdmin: boolean,
 *   setAdminToken: (token: string) => boolean,
 *   clearAdminToken: () => void,
 *   deletingId: string | null,
 *   deleteError: string | null,
 *   removeImage: (image: object) => Promise<{ ok: boolean, error: string | null }>
 * }}
 */
export function useImages() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [uploads, setUploads] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const previewUrlsRef = useRef(new Set())

  const [adminToken, setAdminTokenState] = useState(() => sessionAdminToken)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState(null)

  const revokePreviewUrl = useCallback((url) => {
    if (!url) return
    URL.revokeObjectURL(url)
    previewUrlsRef.current.delete(url)
  }, [])

  const applyResult = useCallback((result) => {
    if (result.error) {
      setError(result.error)
    } else {
      setImages(result.data)
      setError(null)
    }
    setLoading(false)
  }, [])

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await fetchImagesResult()
    applyResult(result)
  }, [applyResult])

  useEffect(() => {
    let active = true
    const previewUrls = previewUrlsRef.current

    fetchImagesResult().then((result) => {
      if (active) {
        applyResult(result)
      }
    })

    return () => {
      active = false
      previewUrls.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.clear()
    }
  }, [applyResult])

  const updateUploadItem = useCallback((id, patch) => {
    setUploads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  }, [])

  const uploadSingleItem = useCallback(
    async (item) => {
      updateUploadItem(item.id, {
        status: 'uploading',
        progress: 0,
        error: null,
      })

      try {
        const cloudinaryResponse = await uploadToCloudinary(item.file, {
          onProgress: (progress) => {
            updateUploadItem(item.id, {
              progress: Math.round(progress * 0.85),
            })
          },
        })

        const registeredImage = await registerUpload(
          cloudinaryResponse.public_id,
        )

        updateUploadItem(item.id, {
          status: 'success',
          progress: 100,
          error: null,
          image: registeredImage,
        })

        setImages((prev) => [registeredImage, ...prev])
        return { status: 'success', image: registeredImage, error: null }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'No se pudo subir la imagen.'

        updateUploadItem(item.id, {
          status: 'error',
          progress: 0,
          error: message,
        })

        return { status: 'error', image: null, error: message }
      }
    },
    [updateUploadItem],
  )

  const processUploadBatch = useCallback(
    async (targetItems) => {
      if (targetItems.length === 0) return

      setUploading(true)
      try {
        await runWithConcurrency(
          targetItems,
          MAX_CONCURRENT_UPLOADS,
          uploadSingleItem,
        )
      } finally {
        setUploading(false)
      }
    },
    [uploadSingleItem],
  )

  const enqueueFiles = useCallback(
    (fileList) => {
      const incoming = Array.from(fileList ?? []).filter(Boolean)
      if (incoming.length === 0) return []

      const remainingSlots = MAX_IMAGES_PER_UPLOAD - uploads.length
      if (remainingSlots <= 0) {
        setUploadError(
          `Ya alcanzaste el límite de ${MAX_IMAGES_PER_UPLOAD} imágenes por operación.`,
        )
        return []
      }

      const acceptedFiles = incoming.slice(0, remainingSlots)
      if (incoming.length > remainingSlots) {
        setUploadError(
          `Solo se añadieron ${acceptedFiles.length} archivo(s). El máximo por operación es de ${MAX_IMAGES_PER_UPLOAD} imágenes.`,
        )
      } else {
        setUploadError(null)
      }

      const nextItems = acceptedFiles.map((file, index) => {
        const item = createUploadItem(file, index)
        if (item.previewUrl) {
          previewUrlsRef.current.add(item.previewUrl)
        }
        return item
      })

      setUploads((prev) => [...prev, ...nextItems])
      return nextItems
    },
    [uploads.length],
  )

  const removeUpload = useCallback(
    (id) => {
      setUploads((prev) => {
        const target = prev.find((item) => item.id === id)
        if (!target || target.status === 'uploading') return prev
        revokePreviewUrl(target.previewUrl)
        return prev.filter((item) => item.id !== id)
      })
      setUploadError(null)
    },
    [revokePreviewUrl],
  )

  const startUploads = useCallback(async () => {
    if (uploading) return
    const pendingItems = uploads.filter(
      (item) => item.valid && item.status === 'pending',
    )
    await processUploadBatch(pendingItems)
  }, [processUploadBatch, uploading, uploads])

  const retryUploads = useCallback(
    async (targetId) => {
      if (uploading) return
      const failedItems = uploads.filter(
        (item) =>
          item.valid &&
          item.status === 'error' &&
          (!targetId || item.id === targetId),
      )
      if (failedItems.length === 0) return

      const failedIds = new Set(failedItems.map((item) => item.id))
      setUploads((prev) =>
        prev.map((item) =>
          failedIds.has(item.id)
            ? { ...item, status: 'pending', progress: 0, error: null }
            : item,
        ),
      )

      await processUploadBatch(failedItems)
    },
    [processUploadBatch, uploading, uploads],
  )

  const clearUploads = useCallback(() => {
    if (uploading) return
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrlsRef.current.clear()
    setUploads([])
    setUploadError(null)
  }, [uploading])

  const uploadFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList ?? []).filter(Boolean)
      if (files.length === 0) return []

      if (files.length > MAX_IMAGES_PER_UPLOAD) {
        setUploadError(
          `Puedes subir un máximo de ${MAX_IMAGES_PER_UPLOAD} imágenes por operación.`,
        )
        return []
      }

      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrlsRef.current.clear()

      const initialItems = files.map((file, index) => {
        const item = createUploadItem(file, index)
        if (item.previewUrl) {
          previewUrlsRef.current.add(item.previewUrl)
        }
        return item
      })

      setUploadError(null)
      setUploads(initialItems)

      const pendingItems = initialItems.filter(
        (item) => item.valid && item.status === 'pending',
      )
      await processUploadBatch(pendingItems)

      return initialItems
    },
    [processUploadBatch],
  )

  const setAdminToken = useCallback((token) => {
    const normalized = typeof token === 'string' ? token.trim() : ''
    if (!normalized) return false
    sessionAdminToken = normalized
    setAdminTokenState(normalized)
    setDeleteError(null)
    return true
  }, [])

  const clearAdminToken = useCallback(() => {
    sessionAdminToken = ''
    setAdminTokenState('')
    setDeleteError(null)
  }, [])

  const removeImage = useCallback(async (image) => {
    if (!image) {
      return { ok: false, error: 'Imagen no válida.' }
    }

    const key = image.id ?? image.public_id
    setDeletingId(key)
    setDeleteError(null)

    try {
      const deleted = await deleteImage({
        id: image.id,
        publicId: image.public_id,
        adminToken: sessionAdminToken,
      })

      setImages((prev) =>
        prev.filter(
          (item) =>
            item.id !== deleted.id && item.public_id !== deleted.public_id,
        ),
      )
      return { ok: true, error: null }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo eliminar la imagen.'
      if (err?.status === 401) {
        sessionAdminToken = ''
        setAdminTokenState('')
      }
      setDeleteError(message)
      return { ok: false, error: message }
    } finally {
      setDeletingId(null)
    }
  }, [])

  return {
    images,
    loading,
    error,
    refetch,
    uploads,
    uploading,
    uploadError,
    enqueueFiles,
    removeUpload,
    startUploads,
    retryUploads,
    uploadFiles,
    clearUploads,
    isAdmin: Boolean(adminToken),
    setAdminToken,
    clearAdminToken,
    deletingId,
    deleteError,
    removeImage,
  }
}

export default useImages
