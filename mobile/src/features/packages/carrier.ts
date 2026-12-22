import type { Carrier } from './types'

export function carrierFromTracking(tracking: string): Carrier {
  const value = tracking.trim().toUpperCase()
  if (value.startsWith('TBA')) return 'AMZ'
  if (value.startsWith('FA-ZN-')) return 'TMP'
  if (value.startsWith('1Z')) return 'UPS'
  if (/^\d{34}$/.test(value) || /^96\d{20}$/.test(value)) return 'FDX'
  if (/^9\d{19,}$/.test(value)) return 'USPS'
  if (/^\d{12}$|^\d{15}$/.test(value)) return 'FDX'
  return 'PKG'
}

export const carrierNames: Record<Carrier, string> = {
  FDX: 'FedEx',
  UPS: 'UPS',
  USPS: 'USPS',
  AMZ: 'Amazon',
  TMP: 'Tempes',
  PKG: 'Otro',
}

export const carrierOptions = Object.keys(carrierNames) as Carrier[]

export const carrierColors: Record<Carrier, { background: string; text: string }> = {
  AMZ: { background: '#FFF1DC', text: '#8A4B00' },
  UPS: { background: '#F1E9E1', text: '#5B3A1E' },
  USPS: { background: '#E8F0FD', text: '#14284B' },
  FDX: { background: '#EFE8FB', text: '#4B2A86' },
  TMP: { background: '#FDE8E6', text: '#8A2318' },
  PKG: { background: '#ECEFF4', text: '#44506A' },
}
