import { useId, useRef, useState } from 'react'
import '../styles/DropZone.css'

/**
 * Zona reutilizable de arrastrar/soltar y selector de archivos.
 * @param {{
 *   onFilesSelected: (files: FileList) => void,
 *   accept?: string,
 *   multiple?: boolean,
 *   disabled?: boolean,
 *   hint?: string
 * }} props
 */
export default function DropZone({
  onFilesSelected,
  accept,
  multiple = true,
  disabled = false,
  hint = 'JPEG, PNG, WebP o AVIF · Máximo 10 MB por imagen y hasta 10 archivos.',
}) {
  const inputRef = useRef(null)
  const inputId = useId()
  const [isDragging, setIsDragging] = useState(false)

  const handleOpenPicker = () => {
    if (disabled) return
    inputRef.current?.click()
  }

  const handleInputChange = (event) => {
    const { files } = event.target
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
    event.target.value = ''
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    if (!disabled && !isDragging) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    if (disabled) return

    const { files } = event.dataTransfer
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
  }

  const classNames = [
    'dropzone',
    isDragging ? 'dropzone--dragging' : '',
    disabled ? 'dropzone--disabled' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={classNames}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        id={inputId}
        ref={inputRef}
        className="dropzone__input"
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={handleInputChange}
      />

      <div className="dropzone__copy">
        <p className="dropzone__title">Arrastra tus imágenes aquí</p>
        <p className="dropzone__hint">{hint}</p>
      </div>

      <button
        type="button"
        className="dropzone__button"
        onClick={handleOpenPicker}
        disabled={disabled}
      >
        Seleccionar archivos
      </button>
    </div>
  )
}
