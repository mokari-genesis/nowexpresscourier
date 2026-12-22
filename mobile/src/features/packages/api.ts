import { matchesSearch, parseWeight } from '@/shared/format'

import { carrierFromTracking } from './carrier'
import {
  createSeedPackages,
  mockCustomers,
  mockExtractions,
  mockManifests,
  mockTodayBaseCount,
} from './mock-data'
import type {
  Customer,
  ExtractionResult,
  Manifest,
  PackageRecord,
  RegisterPackageInput,
  RegisterPackageResult,
  ReadPackagePhotosInput,
  ReadPackagePhotosResult,
  ScaleReadResult,
} from './types'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const packages: PackageRecord[] = createSeedPackages()
let extractionIndex = 0

function toManifest(id: string): Manifest {
  const manifest = mockManifests.find(m => m.id === id)
  if (!manifest) throw new Error(`Manifiesto ${id} no existe`)
  const { baseCount, ...rest } = manifest
  return {
    ...rest,
    packageCount: baseCount + packages.filter(p => p.manifestId === id).length,
  }
}

export async function listManifests(): Promise<Manifest[]> {
  await wait(250)
  return mockManifests.map(m => toManifest(m.id))
}

export async function listRecentPackages(
  manifestId: string,
  limit: number
): Promise<PackageRecord[]> {
  await wait(250)
  return packages
    .filter(p => p.manifestId === manifestId)
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
    .slice(0, limit)
}

export async function getTodayCount(): Promise<number> {
  await wait(150)
  return mockTodayBaseCount + packages.length
}

function mockExtractLabel(
  barcodeTracking: string | undefined,
  simulateFailure: boolean
): ExtractionResult {
  if (simulateFailure) {
    return {
      status: 'unreadable',
      reason:
        'La foto salió borrosa y el asistente no encontró el tracking ni el casillero.',
    }
  }
  const extraction = mockExtractions[extractionIndex % mockExtractions.length]
  extractionIndex += 1
  // The mock can't read the photo, so the tracking only ever comes from the real barcode.
  const tracking = barcodeTracking ?? ''
  return {
    status: 'read',
    extraction: {
      ...extraction,
      carrier: carrierFromTracking(tracking),
      fields: { ...extraction.fields, tracking },
    },
  }
}

const SCALE_OFFSETS_LB = [0.4, 0, 0.1]
let scaleReadIndex = 0

function mockReadScale(labelWeightLb: string | undefined): ScaleReadResult {
  const offset = SCALE_OFFSETS_LB[scaleReadIndex % SCALE_OFFSETS_LB.length]
  scaleReadIndex += 1
  const labelWeight = labelWeightLb ? parseWeight(labelWeightLb) : NaN
  const base = Number.isFinite(labelWeight) ? labelWeight : 3 + (scaleReadIndex % 7) * 1.3
  return { status: 'read', weightLb: (base + offset).toFixed(1) }
}

/**
 * Reads the label and the scale photos in a single request, once both are captured.
 * `labelPhotoUri` is omitted when the operator skipped the label photo.
 */
export async function readPackagePhotos(
  input: ReadPackagePhotosInput
): Promise<ReadPackagePhotosResult> {
  await wait(2200)
  const label = input.skipLabel
    ? null
    : mockExtractLabel(input.barcodeTracking, !!input.simulateLabelFailure)
  const labelWeight =
    label?.status === 'read' ? label.extraction.fields.weight : undefined
  return { label, scale: mockReadScale(labelWeight) }
}

/** Re-reads only the scale, used when the operator retakes that photo from review. */
export async function readScale(
  _photoUri: string | null,
  options: { labelWeightLb?: string } = {}
): Promise<ScaleReadResult> {
  await wait(1200)
  return mockReadScale(options.labelWeightLb)
}

export async function searchCustomers(query: string): Promise<Customer[]> {
  await wait(250)
  return mockCustomers
    .filter(c => matchesSearch(`${c.name} ${c.locker} ${c.country}`, query))
    .slice(0, 30)
}

export async function registerPackage(
  input: RegisterPackageInput
): Promise<RegisterPackageResult> {
  await wait(1100)
  const tracking = input.fields.tracking.trim().toUpperCase()
  if (packages.some(p => p.tracking === tracking)) {
    throw new Error(`El tracking ${tracking} ya está registrado.`)
  }
  const record: PackageRecord = {
    id: `${tracking}-${Date.now()}`,
    manifestId: input.manifestId,
    tracking,
    carrier: input.carrier,
    customer: input.fields.customer.trim(),
    locker: input.fields.locker.trim().toUpperCase(),
    weightLb: String(parseWeight(input.fields.weight)),
    description: input.fields.description.trim(),
    notes: input.fields.notes.trim(),
    labelPhotoUri: input.labelPhotoUri,
    scalePhotoUri: input.scalePhotoUri,
    contentsPhotoUri: input.contentsPhotoUri,
    registeredAt: new Date().toISOString(),
  }
  packages.push(record)
  return { package: record, manifest: toManifest(input.manifestId) }
}
