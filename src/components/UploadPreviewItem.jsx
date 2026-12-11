import { formatFileSize } from '../utils/formatFileSize.js'
import '../styles/UploadPreviewItem.css'

const STATUS_LABELS = {
  pending: 'Pendiente',
  uploading: 'Subiendo...',
  success: 'Subida',
  error: 'Error',
}

/**
 * Elemento de previsualización y estado individual para un archivo en cola.
 * @param {{
 *   item: {
 *     id: string,
 *     name: string,
 *     size: number,
 *     previewUrl: string,
 *     valid: boolean,
 *     status: 'pending' | 'uploading' | 'success' | 'error',
 *     progress?: number,
 *     error: string | null
 *   },
 *   onRemove: (id: string) => void,
 *   onRetry?: (id: string) => void,
 *   disabled?: boolean
 * }} props
 */
export default function UploadPreviewItem({
  item,
  onRemove,
  onRetry,
  disabled = false,
}) {
  const status = item.status ?? 'pending'
  const statusLabel = STATUS_LABELS[status] ?? STATUS_LABELS.pending
  const progress = Math.max(0, Math.min(100, item.progress ?? 0))
  const showProgress = status === 'uploading' || status === 'success'
  const canRetry = status === 'error' && item.valid && Boolean(onRetry)

  return (
    <li className={`upload-item upload-item--${status}`}>
      <div className="upload-item__thumb">
        <img
          className="upload-item__img"
          src={item.previewUrl}
          alt={
            item.name?.trim()
              ? `Vista previa de ${item.name.trim()}`
              : 'Vista previa de imagen seleccionada'
          }
        />
      </div>

      <div className="upload-item__info">
        <div className="upload-item__top">
          <span className="upload-item__name" title={item.name}>
            {item.name}
          </span>
          <span className={`upload-item__status upload-item__status--${status}`}>
            {status === 'uploading' && (
              <span className="upload-item__spinner" aria-hidden="true" />
            )}
            {statusLabel}
          </span>
        </div>

        <div className="upload-item__meta">
          <span className="upload-item__size">{formatFileSize(item.size)}</span>
          {showProgress && (
            <span className="upload-item__percent">{progress}%</span>
          )}
        </div>

        {showProgress && (
          <div
            className="upload-item__progress"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progreso de ${item.name}`}
          >
            <div
              className="upload-item__progress-bar"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {status === 'error' && item.error && (
          <p className="upload-item__error">{item.error}</p>
        )}
      </div>

      <div className="upload-item__actions">
        {canRetry && (
          <button
            type="button"
            className="upload-item__btn upload-item__btn--retry"
            onClick={() => onRetry(item.id)}
            disabled={disabled}
            aria-label={`Reintentar ${item.name}`}
          >
            Reintentar
          </button>
        )}

        <button
          type="button"
          className="upload-item__btn"
          onClick={() => onRemove(item.id)}
          disabled={disabled || status === 'uploading'}
          aria-label={`Retirar ${item.name}`}
        >
          Retirar
        </button>
      </div>
    </li>
  )
}
