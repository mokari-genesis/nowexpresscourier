import { createContext, useContext, useState, type ReactNode } from 'react'

import { alternateReads, bestRead, type BarcodeRead } from '@/features/packages/barcode'
import type {
  CapturedPhoto,
  Carrier,
  LabelExtraction,
  PackageFields,
  RegisterPackageResult,
  ScaleCapture,
} from '@/features/packages/types'

export interface IntakeDraft {
  photoUri: string | null
  photoTakenAt: string
  /** `null` when the operator chose to enter the data manually. */
  extraction: LabelExtraction | null
  /** Tracking decoded from the label barcode; takes precedence over the extraction. */
  barcode: BarcodeRead | null
  /** Other tracking numbers on the same label (e.g. USPS on FedEx Ground Economy). */
  barcodeAlternates: BarcodeRead[]
  /** Carrier picked by the operator; `null` uses the detected one. */
  carrier: Carrier | null
  /** Current values in the review form. */
  fields: PackageFields
  scale: ScaleCapture | null
  contentsPhoto: CapturedPhoto | null
}

interface IntakeContextValue {
  manifestId: string
  setManifestId: (id: string) => void
  draft: IntakeDraft | null
  setDraft: (draft: IntakeDraft | null) => void
  updateDraft: (patch: Partial<Omit<IntakeDraft, 'fields'>>) => void
  updateDraftFields: (patch: Partial<PackageFields>) => void
  lastRegistered: RegisterPackageResult | null
  setLastRegistered: (result: RegisterPackageResult) => void
  simulateReadError: boolean
  setSimulateReadError: (value: boolean) => void
}

const IntakeContext = createContext<IntakeContextValue | null>(null)

export function IntakeProvider({ children }: { children: ReactNode }) {
  const [manifestId, setManifestId] = useState('A')
  const [draft, setDraft] = useState<IntakeDraft | null>(null)
  const [lastRegistered, setLastRegistered] = useState<RegisterPackageResult | null>(null)
  const [simulateReadError, setSimulateReadError] = useState(false)

  const updateDraft = (patch: Partial<Omit<IntakeDraft, 'fields'>>) =>
    setDraft(current => (current ? { ...current, ...patch } : current))

  const updateDraftFields = (patch: Partial<PackageFields>) =>
    setDraft(current =>
      current ? { ...current, fields: { ...current.fields, ...patch } } : current
    )

  return (
    <IntakeContext.Provider
      value={{
        manifestId,
        setManifestId,
        draft,
        setDraft,
        updateDraft,
        updateDraftFields,
        lastRegistered,
        setLastRegistered,
        simulateReadError,
        setSimulateReadError,
      }}
    >
      {children}
    </IntakeContext.Provider>
  )
}

export function useIntake() {
  const context = useContext(IntakeContext)
  if (!context) throw new Error('useIntake must be used inside IntakeProvider')
  return context
}

export const emptyFields: PackageFields = {
  tracking: '',
  weight: '',
  description: '',
  customer: '',
  locker: '',
  notes: '',
}

function barcodeDraft(reads: readonly BarcodeRead[]) {
  const barcode = bestRead(reads)
  return { barcode, barcodeAlternates: alternateReads(reads, barcode), carrier: null }
}

export function manualDraft(
  photoUri: string | null = null,
  reads: readonly BarcodeRead[] = []
): IntakeDraft {
  const { barcode, barcodeAlternates, carrier } = barcodeDraft(reads)
  return {
    photoUri,
    photoTakenAt: new Date().toISOString(),
    extraction: null,
    barcode,
    barcodeAlternates,
    carrier,
    fields: { ...emptyFields, tracking: barcode?.tracking ?? '' },
    scale: null,
    contentsPhoto: null,
  }
}

export function extractedDraft(
  photoUri: string | null,
  photoTakenAt: string,
  extraction: LabelExtraction,
  reads: readonly BarcodeRead[] = []
): IntakeDraft {
  const { barcode, barcodeAlternates, carrier } = barcodeDraft(reads)
  return {
    photoUri,
    photoTakenAt,
    extraction,
    barcode,
    barcodeAlternates,
    carrier,
    fields: {
      ...extraction.fields,
      tracking: barcode?.tracking ?? extraction.fields.tracking,
      weight: '',
    },
    scale: null,
    contentsPhoto: null,
  }
}
