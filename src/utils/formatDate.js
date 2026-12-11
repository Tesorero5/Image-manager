const DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

/**
 * Formatea una fecha ISO a formato corto legible (ej. "10 dic 2026").
 * @param {string | number | Date | null | undefined} value
 * @returns {string | null}
 */
export function formatImageDate(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return DATE_FORMATTER.format(date).replace(/\./g, '')
}

export default formatImageDate
