import type { BarcodeRead } from '@/features/packages/barcode'
import { carrierFromTracking, carrierNames } from '@/features/packages/carrier'
import type {
  Carrier,
  LabelExtraction,
  PackageFieldKey,
  PackageFields,
  ScaleCapture,
} from '@/features/packages/types'
import { parseWeight } from '@/shared/format'
import { colors } from '@/shared/theme'

export interface FieldDefinition {
  key: PackageFieldKey
  label: string
  placeholder: string
  /** `customer` fields are picked from the customer search instead of typed. */
  input: 'text' | 'customer'
  optional?: boolean
  mono?: boolean
  multiline?: boolean
  suffix?: string
  keyboard: 'default' | 'decimal-pad'
  autoCapitalize: 'none' | 'characters' | 'words' | 'sentences'
}

export const fieldDefinitions: FieldDefinition[] = [
  {
    key: 'tracking',
    label: 'Tracking',
    placeholder: 'Ej. 1Z6Y2W940364518920',
    input: 'text',
    mono: true,
    keyboard: 'default',
    autoCapitalize: 'characters',
  },
  {
    key: 'weight',
    label: 'Peso',
    placeholder: '0.0',
    input: 'text',
    suffix: 'lb',
    keyboard: 'decimal-pad',
    autoCapitalize: 'none',
  },
  {
    key: 'description',
    label: 'Descripción',
    placeholder: 'Ej. Zapatos deportivos, 2 pares',
    input: 'text',
    multiline: true,
    keyboard: 'default',
    autoCapitalize: 'sentences',
  },
  {
    key: 'customer',
    label: 'Cliente',
    placeholder: 'Buscar cliente',
    input: 'customer',
    keyboard: 'default',
    autoCapitalize: 'words',
  },
  {
    key: 'locker',
    label: 'Código de casillero',
    placeholder: 'Buscar casillero',
    input: 'customer',
    mono: true,
    keyboard: 'default',
    autoCapitalize: 'characters',
  },
  {
    key: 'notes',
    label: 'Notas',
    placeholder: 'Ej. Caja golpeada en una esquina',
    input: 'text',
    optional: true,
    multiline: true,
    keyboard: 'default',
    autoCapitalize: 'sentences',
  },
]

const requiredFields = fieldDefinitions.filter(field => !field.optional)

export type ChipTone = 'success' | 'warning' | 'neutral'

export interface FieldStatus {
  chip: string
  tone: ChipTone
  help: string | null
  helpTone: ChipTone
}

export const toneColors: Record<ChipTone, { background: string; text: string }> = {
  success: { background: colors.successSoft, text: colors.success },
  warning: { background: colors.warningSoft, text: colors.warning },
  neutral: { background: colors.neutralSoft, text: colors.neutral },
}

function status(
  chip: string,
  tone: ChipTone,
  help: string | null = null,
  helpTone: ChipTone = 'neutral'
): FieldStatus {
  return { chip, tone, help, helpTone }
}

function weightsDiffer(a: string, b: string) {
  const first = parseWeight(a)
  const second = parseWeight(b)
  if (!Number.isFinite(first) || !Number.isFinite(second)) return false
  return Math.abs(first - second) > Math.max(0.3, second * 0.05)
}

function weightStatus(
  value: string,
  extraction: LabelExtraction | null,
  scale: ScaleCapture | null
): FieldStatus {
  const labelWeight = extraction?.fields.weight.trim() || null

  if (!scale) {
    return status(
      'Falta foto',
      'warning',
      labelWeight
        ? `La etiqueta indica ${labelWeight} lb. Toma la foto de la báscula para confirmar.`
        : 'Toma la foto de la pantalla de la báscula.',
      'warning'
    )
  }
  if (!scale.readWeightLb) {
    return status(
      value.trim() ? 'Ingresado' : 'Pendiente',
      'neutral',
      'No pudimos leer la báscula. Escribe el peso que muestra la foto.',
      'warning'
    )
  }
  if (value !== scale.readWeightLb) {
    return status('Editado', 'neutral', `La báscula marcó ${scale.readWeightLb} lb.`)
  }
  if (labelWeight && weightsDiffer(value, labelWeight)) {
    return status(
      'Revisar',
      'warning',
      `La etiqueta indica ${labelWeight} lb. Verifica que la foto sea de este paquete.`,
      'warning'
    )
  }
  return status(
    'Báscula',
    'success',
    labelWeight ? `Coincide con la etiqueta (${labelWeight} lb).` : null,
    'success'
  )
}

function trackingStatus(
  value: string,
  extraction: LabelExtraction | null,
  barcode: BarcodeRead
): FieldStatus {
  if (value !== barcode.tracking) {
    return status('Editado', 'neutral', `El código de barras dice ${barcode.tracking}.`)
  }
  const printed = extraction?.fields.tracking.replace(/\s/g, '')
  if (printed && !barcode.tracking.includes(printed)) {
    return status(
      'Código de barras',
      'success',
      `El texto de la foto dice otro número (${printed}). Se usa el del código de barras.`,
      'neutral'
    )
  }
  if (barcode.printedTracking) {
    return status(
      'Código de barras',
      'success',
      `TRK# en la etiqueta: ${barcode.printedTracking.replace(/(\d{4})(?=\d)/g, '$1 ')}`,
      'neutral'
    )
  }
  return status('Código de barras', 'success')
}

export function fieldStatus(
  key: PackageFieldKey,
  values: PackageFields,
  extraction: LabelExtraction | null,
  scale: ScaleCapture | null,
  barcode: BarcodeRead | null = null
): FieldStatus {
  const value = values[key]
  const field = fieldDefinitions.find(f => f.key === key)

  if (key === 'weight') return weightStatus(value, extraction, scale)
  if (key === 'tracking' && barcode) return trackingStatus(value, extraction, barcode)
  if (field?.optional) return status(value.trim() ? 'Ingresado' : 'Opcional', 'neutral')
  if (!extraction || !extraction.fields[key].trim()) {
    return status(value.trim() ? 'Ingresado' : 'Pendiente', 'neutral')
  }
  if (value !== extraction.fields[key]) return status('Editado', 'neutral')

  const warning = extraction.warnings[key]
  if (warning) return status('Revisar', 'warning', warning, 'warning')

  const lockerUnchanged = values.locker === extraction.fields.locker
  if (key === 'customer' && lockerUnchanged && extraction.lockerOwner === value) {
    return status(
      'Detectado',
      'success',
      `Coincide con el titular del casillero ${extraction.fields.locker}`,
      'success'
    )
  }
  return status('Detectado', 'success')
}

export type CarrierSource = 'barcode' | 'label' | 'tracking'

/** Carrier detected for the current tracking, and where it came from. */
export function detectCarrier(
  tracking: string,
  extraction: LabelExtraction | null,
  barcode: BarcodeRead | null
): { carrier: Carrier; source: CarrierSource } {
  if (barcode && tracking === barcode.tracking) {
    return { carrier: barcode.carrier, source: 'barcode' }
  }
  const fromTracking = carrierFromTracking(tracking)
  if (fromTracking === 'PKG' && extraction && extraction.carrier !== 'PKG') {
    return { carrier: extraction.carrier, source: 'label' }
  }
  return { carrier: fromTracking, source: 'tracking' }
}

export function carrierStatus(
  selected: Carrier | null,
  detected: { carrier: Carrier; source: CarrierSource },
  tracking: string
): FieldStatus {
  if (selected && selected !== detected.carrier) {
    return status(
      'Editado',
      'neutral',
      detected.carrier === 'PKG' ? null : `Detectado: ${carrierNames[detected.carrier]}.`
    )
  }
  if (selected) return status('Seleccionado', 'neutral')
  if (detected.carrier === 'PKG') {
    return tracking.trim()
      ? status(
          'Revisar',
          'warning',
          'No reconocimos el transportista. Selecciónalo.',
          'warning'
        )
      : status('Pendiente', 'neutral')
  }
  if (detected.source === 'barcode') return status('Código de barras', 'success')
  if (detected.source === 'label') return status('Detectado', 'success')
  return status('Detectado', 'success', 'Según el formato del tracking.')
}

export function validateFields(
  values: PackageFields,
  scale: ScaleCapture | null
): string | null {
  if (requiredFields.some(field => !values[field.key].trim())) {
    return 'Completa los campos obligatorios.'
  }
  if (!scale) {
    return 'Toma la foto de la báscula.'
  }
  const weight = parseWeight(values.weight)
  if (!Number.isFinite(weight) || weight <= 0) {
    return 'El peso debe ser un número mayor a 0.'
  }
  return null
}

export function detectedCount(extraction: LabelExtraction) {
  return requiredFields.filter(field => extraction.fields[field.key].trim()).length
}

export const detectableFieldCount = requiredFields.length
