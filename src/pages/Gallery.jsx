import { useCallback, useEffect, useId, useRef, useState } from 'react'
import ConfirmModal from '../components/ConfirmModal.jsx'
import ImageCard from '../components/ImageCard.jsx'
import ImageDetailModal from '../components/ImageDetailModal.jsx'
import StateMessage from '../components/StateMessage.jsx'
import { useImages } from '../hooks/useImages.js'
import '../styles/Gallery.css'

const COPY_FEEDBACK_MS = 2000

export default function Gallery() {
  const {
    images,
    loading,
    error,
    refetch,
    isAdmin,
    setAdminToken,
    clearAdminToken,
    deletingId,
    deleteError,
    removeImage,
  } = useImages()

  const [copiedKey, setCopiedKey] = useState(null)
  const [copyError, setCopyError] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)

  const [showAdminPrompt, setShowAdminPrompt] = useState(false)
  const [tokenInput, setTokenInput] = useState('')
  const [tokenFormError, setTokenFormError] = useState(null)
  const [imageToDelete, setImageToDelete] = useState(null)

  const tokenInputId = useId()
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleCopyUrl = useCallback(async (image) => {
    if (!image?.url) return
    const key = image.id ?? image.public_id

    try {
      await navigator.clipboard.writeText(image.url)
      setCopyError(null)
      setCopiedKey(key)

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }

      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current))
      }, COPY_FEEDBACK_MS)
    } catch {
      setCopyError('No se pudo copiar la URL al portapapeles.')
    }
  }, [])

  const handleCloseModal = useCallback(() => {
    setSelectedImage(null)
  }, [])

  const handleAdminSubmit = (event) => {
    event.preventDefault()
    if (!setAdminToken(tokenInput)) {
      setTokenFormError('Ingresa un token administrativo válido.')
      return
    }
    setTokenInput('')
    setTokenFormError(null)
    setShowAdminPrompt(false)
  }

  const handleConfirmDelete = async () => {
    if (!imageToDelete) return
    const target = imageToDelete
    const result = await removeImage(target)

    setImageToDelete(null)
    if (
      result.ok &&
      selectedImage &&
      (selectedImage.id ?? selectedImage.public_id) ===
        (target.id ?? target.public_id)
    ) {
      setSelectedImage(null)
    }
  }

  const countLabel =
    images.length === 1 ? '1 imagen' : `${images.length} imágenes`

  const selectedKey = selectedImage
    ? (selectedImage.id ?? selectedImage.public_id)
    : null

  const activeAlert = deleteError || copyError

  return (
    <section className="gallery">
      <header className="gallery__header">
        <h1>Galería</h1>

        <div className="gallery__controls">
          {!loading && !error && images.length > 0 && (
            <span className="gallery__count">{countLabel}</span>
          )}

          {isAdmin ? (
            <>
              <span className="gallery__admin-badge">Modo administrador</span>
              <button
                type="button"
                className="gallery__admin-btn"
                onClick={clearAdminToken}
              >
                Salir de administrador
              </button>
            </>
          ) : (
            <button
              type="button"
              className="gallery__admin-btn"
              onClick={() => {
                setShowAdminPrompt((prev) => !prev)
                setTokenFormError(null)
              }}
            >
              Modo administrador
            </button>
          )}
        </div>
      </header>

      {!isAdmin && showAdminPrompt && (
        <form className="gallery__admin-form" onSubmit={handleAdminSubmit}>
          <div className="gallery__admin-field">
            <label className="gallery__admin-label" htmlFor={tokenInputId}>
              Token de administrador
            </label>
            <input
              id={tokenInputId}
              type="password"
              className="gallery__admin-input"
              value={tokenInput}
              onChange={(event) => {
                setTokenInput(event.target.value)
                setTokenFormError(null)
              }}
              placeholder="Ingresa el token para habilitar eliminación"
              autoComplete="off"
            />
          </div>

          <div className="gallery__admin-actions">
            <button
              type="button"
              className="gallery__admin-btn"
              onClick={() => {
                setShowAdminPrompt(false)
                setTokenInput('')
                setTokenFormError(null)
              }}
            >
              Cancelar
            </button>
            <button type="submit" className="gallery__admin-submit">
              Activar
            </button>
          </div>
        </form>
      )}

      {(tokenFormError || activeAlert) && (
        <p className="gallery__alert" role="alert">
          {tokenFormError || activeAlert}
        </p>
      )}

      {loading && (
        <StateMessage
          variant="loading"
          title="Cargando imágenes..."
          description="Consultando el catálogo disponible."
        />
      )}

      {!loading && error && (
        <StateMessage
          variant="error"
          title="No se pudieron cargar las imágenes"
          description={error}
          actionLabel="Reintentar"
          onAction={refetch}
        />
      )}

      {!loading && !error && images.length === 0 && (
        <StateMessage
          variant="empty"
          title="Aún no hay imágenes"
          description="Sube tus primeras imágenes para verlas organizadas en la galería."
          actionLabel="Subir imágenes"
          actionTo="/upload"
        />
      )}

      {!loading && !error && images.length > 0 && (
        <div className="gallery__grid">
          {images.map((image) => {
            const key = image.id ?? image.public_id
            return (
              <ImageCard
                key={key}
                image={image}
                onCopyUrl={handleCopyUrl}
                copied={copiedKey === key}
                onSelect={setSelectedImage}
                onDelete={isAdmin ? setImageToDelete : undefined}
                deleting={deletingId === key}
              />
            )
          })}
        </div>
      )}

      <ImageDetailModal
        image={selectedImage}
        onClose={handleCloseModal}
        onCopyUrl={handleCopyUrl}
        copied={Boolean(selectedKey && copiedKey === selectedKey)}
      />

      <ConfirmModal
        open={Boolean(imageToDelete)}
        title="Eliminar imagen"
        description={
          imageToDelete
            ? `¿Seguro que deseas eliminar "${imageToDelete.name}"? Se borrará de Cloudinary y de la galería.`
            : ''
        }
        confirmLabel={deletingId ? 'Eliminando...' : 'Eliminar'}
        busy={Boolean(deletingId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setImageToDelete(null)}
      />
    </section>
  )
}
