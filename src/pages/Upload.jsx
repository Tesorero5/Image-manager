import DropZone from '../components/DropZone.jsx'
import UploadPreviewItem from '../components/UploadPreviewItem.jsx'
import { useImages } from '../hooks/useImages.js'
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGES_PER_UPLOAD,
  MAX_IMAGE_SIZE_MB,
} from '../utils/validateImage.js'
import '../styles/Upload.css'

export default function Upload() {
  const {
    uploads,
    uploading,
    uploadError,
    enqueueFiles,
    removeUpload,
    startUploads,
    retryUploads,
    clearUploads,
  } = useImages()

  const pendingCount = uploads.filter(
    (item) => item.valid && item.status === 'pending',
  ).length
  const successCount = uploads.filter((item) => item.status === 'success').length
  const failedRetryableCount = uploads.filter(
    (item) => item.valid && item.status === 'error',
  ).length
  const isFull = uploads.length >= MAX_IMAGES_PER_UPLOAD

  const statsParts = []
  if (pendingCount > 0) statsParts.push(`${pendingCount} pendiente(s)`)
  if (successCount > 0) statsParts.push(`${successCount} subida(s)`)
  if (failedRetryableCount > 0) {
    statsParts.push(`${failedRetryableCount} con error`)
  }
  const statsText =
    statsParts.length > 0
      ? statsParts.join(' · ')
      : 'No hay archivos válidos pendientes por subir.'

  return (
    <section className="upload">
      <header className="upload__header">
        <h1>Subir imágenes</h1>

        {uploads.length > 0 && (
          <div className="upload__summary">
            <span className="upload__count">
              {uploads.length} / {MAX_IMAGES_PER_UPLOAD}
            </span>
            <button
              type="button"
              className="upload__clear"
              onClick={clearUploads}
              disabled={uploading}
            >
              Vaciar lista
            </button>
          </div>
        )}
      </header>

      <DropZone
        onFilesSelected={enqueueFiles}
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        multiple
        disabled={uploading || isFull}
        hint={`JPEG, PNG, WebP o AVIF · Máximo ${MAX_IMAGE_SIZE_MB} MB por imagen y hasta ${MAX_IMAGES_PER_UPLOAD} archivos.`}
      />

      {uploadError && (
        <p className="upload__alert" role="alert">
          {uploadError}
        </p>
      )}

      {uploads.length > 0 && (
        <>
          <div className="upload__toolbar">
            <p className="upload__stats">
              {uploading ? 'Subiendo imágenes...' : statsText}
            </p>

            <div className="upload__actions">
              {failedRetryableCount > 0 && (
                <button
                  type="button"
                  className="upload__secondary-btn"
                  onClick={() => retryUploads()}
                  disabled={uploading}
                >
                  Reintentar fallidas ({failedRetryableCount})
                </button>
              )}

              <button
                type="button"
                className="upload__submit"
                onClick={startUploads}
                disabled={uploading || pendingCount === 0}
              >
                {uploading ? 'Subiendo...' : 'Subir'}
              </button>
            </div>
          </div>

          <ul className="upload__list" aria-label="Archivos seleccionados">
            {uploads.map((item) => (
              <UploadPreviewItem
                key={item.id}
                item={item}
                onRemove={removeUpload}
                onRetry={retryUploads}
                disabled={uploading}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
