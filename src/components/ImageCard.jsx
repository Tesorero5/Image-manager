import { formatImageDate } from '../utils/formatDate.js'
import { formatFileSize } from '../utils/formatFileSize.js'
import '../styles/ImageCard.css'

/**
 * Tarjeta de presentación para una imagen registrada.
 * @param {{
 *   image: {
 *     name: string,
 *     url: string,
 *     format?: string,
 *     size?: number,
 *     width?: number,
 *     height?: number,
 *     created_at?: string
 *   },
 *   onCopyUrl?: (image: object) => void,
 *   copied?: boolean,
 *   onSelect?: (image: object) => void,
 *   onDelete?: (image: object) => void,
 *   deleting?: boolean
 * }} props
 */
export default function ImageCard({
  image,
  onCopyUrl,
  copied = false,
  onSelect,
  onDelete,
  deleting = false,
}) {
  const formatLabel = image.format ? image.format.toUpperCase() : 'IMG'
  const sizeLabel =
    typeof image.size === 'number' ? formatFileSize(image.size) : null
  const dimensionsLabel =
    image.width && image.height ? `${image.width}×${image.height}` : null
  const dateLabel = formatImageDate(image.created_at)

  const metaItems = [sizeLabel, dimensionsLabel, dateLabel].filter(Boolean)
  const hasActions = Boolean(onCopyUrl || onSelect || onDelete)

  return (
    <article className="image-card">
      <div className="image-card__preview">
        <img
          className="image-card__img"
          src={image.url}
          alt={
            image.name?.trim()
              ? `Vista previa de ${image.name.trim()}`
              : 'Imagen de la galería'
          }
          loading="lazy"
        />
      </div>

      <div className="image-card__body">
        <div className="image-card__header">
          <h2 className="image-card__name" title={image.name}>
            {image.name}
          </h2>
          <span className="image-card__badge">{formatLabel}</span>
        </div>

        {metaItems.length > 0 && (
          <div className="image-card__meta">
            {metaItems.map((item, index) => (
              <span key={item}>
                {index > 0 && (
                  <span className="image-card__meta-sep" aria-hidden="true">
                    ·{' '}
                  </span>
                )}
                {item}
              </span>
            ))}
          </div>
        )}

        {hasActions && (
          <div className="image-card__actions">
            {onCopyUrl && (
              <button
                type="button"
                className={`image-card__btn${copied ? ' image-card__btn--copied' : ''}`}
                onClick={() => onCopyUrl(image)}
                aria-label={`Copiar URL de ${image.name}`}
              >
                {copied ? 'URL copiada' : 'Copiar URL'}
              </button>
            )}

            {onSelect && (
              <button
                type="button"
                className="image-card__btn image-card__btn--primary"
                onClick={() => onSelect(image)}
                aria-label={`Ver detalles de ${image.name}`}
              >
                Ver detalles
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                className="image-card__btn image-card__btn--danger"
                onClick={() => onDelete(image)}
                disabled={deleting}
                aria-label={`Eliminar ${image.name}`}
              >
                Eliminar
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
