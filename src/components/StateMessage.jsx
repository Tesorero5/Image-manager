import { Link } from 'react-router-dom'
import '../styles/StateMessage.css'

/**
 * Mensaje reutilizable para estados de carga, error o contenido vacío.
 * @param {{
 *   variant?: 'loading' | 'error' | 'empty',
 *   title: string,
 *   description?: string,
 *   actionLabel?: string,
 *   onAction?: () => void,
 *   actionTo?: string
 * }} props
 */
export default function StateMessage({
  variant = 'empty',
  title,
  description,
  actionLabel,
  onAction,
  actionTo,
}) {
  const isError = variant === 'error'
  const isLoading = variant === 'loading'

  return (
    <div
      className={`state-message state-message--${variant}`}
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
    >
      {isLoading && <span className="state-message__spinner" aria-hidden="true" />}

      <h2 className="state-message__title">{title}</h2>

      {description && <p className="state-message__description">{description}</p>}

      {actionLabel && actionTo && (
        <Link className="state-message__action" to={actionTo}>
          {actionLabel}
        </Link>
      )}

      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          className="state-message__action"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
