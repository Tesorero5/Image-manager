const SIZE_UNITS = ['B', 'KB', 'MB', 'GB']

/**
 * Formatea un tamaño en bytes a una cadena legible (B, KB, MB, GB).
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '0 B'
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`
  }

  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    SIZE_UNITS.length - 1,
  )
  const value = bytes / 1024 ** unitIndex
  const decimals = unitIndex >= 2 ? 2 : 1
  const formatted = Number.isInteger(value)
    ? String(value)
    : value.toFixed(decimals).replace(/\.?0+$/, '')

  return `${formatted} ${SIZE_UNITS[unitIndex]}`
}

export default formatFileSize
