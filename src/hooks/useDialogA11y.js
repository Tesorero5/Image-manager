import { useEffect } from 'react'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Gestiona foco inicial, trampa de Tab, tecla Escape y scroll del body en un modal.
 * @param {{
 *   open: boolean,
 *   dialogRef: { current: HTMLElement | null },
 *   initialFocusRef: { current: HTMLElement | null },
 *   onClose: () => void,
 *   canClose?: boolean
 * }} options
 */
export function useDialogA11y({
  open,
  dialogRef,
  initialFocusRef,
  onClose,
  canClose = true,
}) {
  useEffect(() => {
    if (!open) return undefined

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    initialFocusRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (canClose) {
          event.preventDefault()
          onClose()
        }
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) return

      const focusable = Array.from(
        dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR),
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [canClose, dialogRef, initialFocusRef, onClose, open])
}

export default useDialogA11y
