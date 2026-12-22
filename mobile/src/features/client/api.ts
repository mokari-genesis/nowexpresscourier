import { mockClientPackages, mockClientProfiles } from './mock-data'
import type {
  AttachedFile,
  ClientPackage,
  ClientProfile,
  ClientProfileUpdate,
  DocumentKind,
  PreAlertInput,
} from './types'

/**
 * Mock client API kept in memory. Mirrors the prime-web endpoints
 * (GET users/profile, PUT users/:id, GET users/:id/packages, POST packages)
 * so screens only depend on the React Query hooks in `queries.ts`.
 */

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const profiles = new Map(mockClientProfiles.map(profile => [profile.clientId, profile]))
const packagesByClient = new Map<string, ClientPackage[]>([
  ['PN1042', [...mockClientPackages]],
])
let nextPackageId = 100

const packagesOf = (clientId: string) => {
  let packages = packagesByClient.get(clientId)
  if (!packages) {
    packages = []
    packagesByClient.set(clientId, packages)
  }
  return packages
}

export async function getClientProfile(clientId: string): Promise<ClientProfile> {
  await wait(350)
  const profile = profiles.get(clientId)
  if (!profile) throw new Error('No encontramos tu perfil.')
  return { ...profile }
}

export async function updateClientProfile(
  clientId: string,
  update: ClientProfileUpdate
): Promise<ClientProfile> {
  await wait(700)
  const current = profiles.get(clientId)
  if (!current) throw new Error('No encontramos tu perfil.')
  const next = { ...current, ...update }
  profiles.set(clientId, next)
  return { ...next }
}

export async function listClientPackages(clientId: string): Promise<ClientPackage[]> {
  await wait(450)
  return [...packagesOf(clientId)].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getClientPackage(
  clientId: string,
  packageId: string
): Promise<ClientPackage> {
  await wait(250)
  const found = packagesOf(clientId).find(item => item.id === packageId)
  if (!found) throw new Error('No encontramos este paquete.')
  return { ...found }
}

export async function createPreAlert(
  clientId: string,
  input: PreAlertInput
): Promise<ClientPackage> {
  await wait(900)
  const tracking = input.tracking.trim().toUpperCase()
  const packages = packagesOf(clientId)
  if (packages.some(item => item.tracking === tracking)) {
    throw new Error('Ya pre-alertaste un paquete con este tracking.')
  }
  const created: ClientPackage = {
    id: `CP-${nextPackageId++}`,
    tracking,
    description: input.description.trim(),
    supplier: null,
    priceQ: input.priceQ,
    weightLb: null,
    status: 'Pre-alertado',
    guide: null,
    createdAt: new Date().toISOString(),
    receivedAt: null,
    deliveredAt: null,
    freightQ: 0,
    taxesQ: 0,
    protectionFeeQ: 0,
    advanceQ: 0,
    invoice: input.invoice,
    paymentProof: input.paymentProof,
    photos: [],
  }
  packages.push(created)
  return created
}

export async function attachPackageDocument(
  clientId: string,
  packageId: string,
  kind: DocumentKind,
  file: AttachedFile | null
): Promise<ClientPackage> {
  await wait(600)
  const packages = packagesOf(clientId)
  const index = packages.findIndex(item => item.id === packageId)
  if (index === -1) throw new Error('No encontramos este paquete.')
  const updated = { ...packages[index], [kind]: file }
  packages[index] = updated
  return { ...updated }
}
