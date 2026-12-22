import { carrierFromTracking } from './carrier'
import type { Carrier } from './types'

export interface BarcodeRead {
  /** Same value the barcode gun sends to the system today. */
  tracking: string
  carrier: Carrier
  /** Short number printed on the label when the barcode carries more digits (FedEx TRK#). */
  printedTracking: string | null
  /** Raw decoded value, kept for troubleshooting misreads. */
  raw: string
  symbology: string
}

/** Barcode types decoded on carrier labels. UPS MaxiCode is not supported by the camera. */
export const labelBarcodeTypes = [
  'code128',
  'code39',
  'pdf417',
  'datamatrix',
  'qr',
] as const

const UPS = /^1Z[0-9A-Z]{16}$/
const AMAZON = /^TBA\d{12}$/
const TEMPES = /\bFA-ZN-\d+-\d+-\d+\b/
const USPS = /^9[1-5]\d{18,24}$/

function parseUsps(value: string): string | null {
  if (USPS.test(value)) return value
  if (!value.startsWith('420')) return null
  // GS1-128 IMpb: "420" + destination ZIP (5 or 9 digits) + tracking number.
  for (const zipLength of [9, 5]) {
    const tracking = value.slice(3 + zipLength)
    if (USPS.test(tracking)) return tracking
  }
  return null
}

/** Returns the TRK# printed on the label, or `null` when the value is not a FedEx barcode. */
function fedexPrintedTracking(value: string): string | null {
  if (!/^\d+$/.test(value)) return null
  // FedEx 1D barcode: 34 digits ending in the 12-digit TRK#.
  if (value.length === 34) return value.slice(-12)
  // Older FedEx Ground "96" barcode: 22 digits ending in the 15-digit TRK#.
  if (value.length === 22 && value.startsWith('96')) return value.slice(-15)
  if (value.length === 12 || value.length === 15) return value
  return null
}

/** Sorting and reference barcodes printed next to the tracking barcode. */
function isRoutingCode(value: string) {
  return (
    // Ship-to postal code: "420" + ZIP, or "421" + country + postal code.
    /^420\d{5}(\d{4})?$/.test(value) ||
    /^421\d{3}[0-9A-Z]{3,9}$/.test(value) ||
    // Shipper reference numbers with zero padding.
    /^0{4}/.test(value)
  )
}

/**
 * Turns a decoded label barcode into a tracking number, or `null` when the barcode is
 * not a tracking number (routing codes, ZIP-only postal barcodes, references, etc.).
 */
export function parseTrackingBarcode(
  symbology: string,
  data: string
): BarcodeRead | null {
  const upper = data.toUpperCase()
  const value = upper.replace(/[^0-9A-Z]/g, '')
  if (!value) return null
  const read = (
    tracking: string,
    carrier: Carrier,
    printedTracking: string | null = null
  ): BarcodeRead => ({
    tracking,
    carrier,
    printedTracking: printedTracking === tracking ? null : printedTracking,
    raw: data,
    symbology,
  })

  // Match whole fields: 2D codes join many fields with separators, and gluing them
  // together produces false matches (e.g. FedEx "31Z9632…" looks like "1Z…").
  const tokens = upper.split(/[^0-9A-Z]+/)
  const ups = tokens.find(token => UPS.test(token))
  if (ups) return read(ups, 'UPS')
  const amazon = tokens.find(token => AMAZON.test(token))
  if (amazon) return read(amazon, 'AMZ')
  // Tempes Delivery only encodes its tracking number in the QR code; keep the dashes.
  const tempes = upper.match(TEMPES)
  if (tempes) return read(tempes[0], 'TMP')

  const linear = symbology === 'code128' || symbology === 'code39'
  if (!linear && symbology !== 'datamatrix') return null

  const usps = parseUsps(value)
  if (usps) return read(usps, 'USPS')
  // 2D codes pack many fields; only trust them for the patterns above.
  if (!linear || isRoutingCode(value)) return null

  // The system stores the full FedEx barcode, as the gun sends it.
  const fedexPrinted = fedexPrintedTracking(value)
  if (fedexPrinted) return read(value, 'FDX', fedexPrinted)

  if (value.length >= 10 && value.length <= 30) {
    return read(value, carrierFromTracking(value))
  }
  return null
}

const carrierRank: Record<Carrier, number> = {
  AMZ: 3,
  UPS: 3,
  // FedEx Ground Economy labels also carry a USPS barcode; FedEx is the shipper's tracking.
  FDX: 3,
  TMP: 3,
  USPS: 2,
  PKG: 1,
}

/** Adds a read to the list, or returns `null` when that tracking number was already seen. */
export function addRead(reads: readonly BarcodeRead[], next: BarcodeRead) {
  if (reads.some(read => read.tracking === next.tracking)) return null
  return [...reads, next]
}

/** Known carriers win over generic package numbers; ties keep the first one seen. */
export function bestRead(reads: readonly BarcodeRead[]): BarcodeRead | null {
  let best: BarcodeRead | null = null
  for (const read of reads) {
    if (!best || carrierRank[read.carrier] > carrierRank[best.carrier]) best = read
  }
  return best
}

/** Other carrier tracking numbers on the same label the operator can switch to. */
export function alternateReads(reads: readonly BarcodeRead[], best: BarcodeRead | null) {
  return reads.filter(read => read !== best && read.carrier !== 'PKG')
}
