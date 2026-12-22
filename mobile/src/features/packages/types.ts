export type Carrier = 'AMZ' | 'UPS' | 'USPS' | 'FDX' | 'TMP' | 'PKG'

export interface Manifest {
  id: string
  code: string
  route: string
  detail: string
  packageCount: number
}

export interface PackageRecord {
  id: string
  manifestId: string
  tracking: string
  carrier: Carrier
  customer: string
  locker: string
  weightLb: string
  description: string
  notes: string
  labelPhotoUri: string | null
  scalePhotoUri: string | null
  contentsPhotoUri: string | null
  registeredAt: string
}

export interface PackageFields {
  tracking: string
  weight: string
  description: string
  customer: string
  locker: string
  notes: string
}

export interface CapturedPhoto {
  /** `null` when the device has no camera (e.g. the iOS simulator). */
  uri: string | null
  takenAt: string
}

export interface ScaleCapture extends CapturedPhoto {
  /** Weight read from the scale display, `null` when it could not be read. */
  readWeightLb: string | null
}

export type ScaleReadResult =
  { status: 'read'; weightLb: string } | { status: 'unreadable'; reason: string }

export interface Customer {
  id: string
  name: string
  locker: string
  country: string
}

export type PackageFieldKey = keyof PackageFields

export interface LabelExtraction {
  fields: PackageFields
  carrier: Carrier
  carrierLabel: string
  labelName: string
  /** Fields the reader is unsure about, with the message to show the operator. */
  warnings: Partial<Record<PackageFieldKey, string>>
  /** Customer registered to the detected locker, when the locker exists. */
  lockerOwner: string | null
}

export type ExtractionResult =
  | { status: 'read'; extraction: LabelExtraction }
  | { status: 'unreadable'; reason: string }

export interface ReadPackagePhotosInput {
  labelPhotoUri: string | null
  scalePhotoUri: string | null
  /** The operator skipped the label photo; only the scale is read. */
  skipLabel: boolean
  /** Tracking already decoded on the phone, so the service doesn't need to find it. */
  barcodeTracking?: string
  simulateLabelFailure?: boolean
}

export interface ReadPackagePhotosResult {
  /** `null` when the label photo was skipped. */
  label: ExtractionResult | null
  scale: ScaleReadResult
}

export interface RegisterPackageInput {
  manifestId: string
  carrier: Carrier
  fields: PackageFields
  labelPhotoUri: string | null
  scalePhotoUri: string | null
  contentsPhotoUri: string | null
}

export interface RegisterPackageResult {
  package: PackageRecord
  manifest: Manifest
}
