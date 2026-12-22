const DAYS_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const DAYS_LONG = [
  'DOMINGO',
  'LUNES',
  'MARTES',
  'MIÉRCOLES',
  'JUEVES',
  'VIERNES',
  'SÁBADO',
]
const MONTHS_SHORT = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
]
const MONTHS_LONG = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE',
]

export function formatShortDate(date: Date) {
  return `${DAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`
}

export function formatLongDate(date: Date) {
  return `${DAYS_LONG[date.getDay()]} ${date.getDate()} DE ${MONTHS_LONG[date.getMonth()]}`
}

export function formatClock(date: Date) {
  const hours = date.getHours() % 12 || 12
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function formatClockWithPeriod(date: Date) {
  return `${formatClock(date)} ${date.getHours() < 12 ? 'a. m.' : 'p. m.'}`
}

export function normalizeForSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function matchesSearch(text: string, query: string) {
  const haystack = normalizeForSearch(text)
  return normalizeForSearch(query)
    .split(/\s+/)
    .filter(Boolean)
    .every(term => haystack.includes(term))
}

export function parseWeight(value: string) {
  return Number(value.trim().replace(',', '.'))
}

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
}
