import { useId, useRef } from 'react'
import { useDialogA11y } from '../hooks/useDialogA11y.js'
import { formatImageDate } from '../utils/formatDate.js'
import { formatFileSize } from '../utils/formatFileSize.js'
import '../styles/ImageDetailModal.css'

/**
 * Modal accesible para visualizar los detalles completos de una imagen.
 * @param {{
 *   image: {
 *     name: string,
 *     url: string,
 *     public_id: string,
 *     format?: string,
 *     size?: number,
 *     width?: number,
 *     height?: number,
 *     created_at?: string
 *   } | null,
 *   onClose: () => void,
 *   onCopyUrl?: (image: object) => void,
 *   copied?: boolean
 * }} props
 */
export default function ImageDetailModal({
  image,
  onClose,
  onCopyUrl,
  copied = false,
}) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)

  useDialogA11y({
    open: Boolean(image),
    dialogRef,
    initialFocusRef: closeButtonRef,
    onClose,
  })

  if (!image) return null

  const details = [
    { label: 'Nombre', value: image.name || 'Sin nombre', mono: false },
    {
      label: 'Formato',
      value: image.format ? image.format.toUpperCase() : '—',
      mono: true,
    },
    {
      label: 'Dimensiones',
      value:
        image.width && image.height
          ? `${image.width} × ${image.height} px`
          : 'No disponibles',
      mono: true,
    },
    {
      label: 'Peso',
      value:
        typeof image.size === 'number' ? formatFileSize(image.size) : '—',
      mono: true,
    },
    {
      label: 'Fecha',
      value: formatImageDate(image.created_at) ?? '—',
      mono: true,
    },
    {
      label: 'public_id',
      value: image.public_id || '—',
      mono: true,
    },
  ]

  return (
    <div
      className="image-modal__backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        className="image-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="image-modal__header">
          <h2 id={titleId} className="image-modal__title" title={image.name}>
            {image.name || 'Detalles de imagen'}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="image-modal__close"
            onClick={onClose}
            aria-label="Cerrar detalles"
          >
            Cerrar
          </button>
        </header>

        <div className="image-modal__content">
          <div className="image-modal__preview">
            <img
              className="image-modal__img"
              src={image.url}
              alt={
                image.name?.trim()
                  ? `Vista previa de ${image.name.trim()}`
                  : 'Imagen de la galería'
              }
            />
          </div>

          <div className="image-modal__details">
            <dl className="image-modal__list">
              {details.map(({ label, value, mono }) => (
                <div key={label} className="image-modal__row">
                  <dt className="image-modal__term">{label}</dt>
                  <dd
                    className={`image-modal__desc${mono ? ' image-modal__desc--mono' : ''}`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            {onCopyUrl && (
              <button
                type="button"
                className={`image-modal__copy${copied ? ' image-modal__copy--copied' : ''}`}
                onClick={() => onCopyUrl(image)}
              >
                {copied ? 'URL copiada' : 'Copiar URL'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
