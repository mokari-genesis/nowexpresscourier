export type ClientPackageStatus =
  | 'Pre-alertado'
  | 'En Miami'
  | 'En tránsito'
  | 'En aduana'
  | 'Listo para entrega'
  | 'Entregado'

export type DocumentKind = 'invoice' | 'paymentProof'

export interface AttachedFile {
  uri: string
  name: string
  mimeType: string | null
}

/** A bundled asset (`require`) in the mocks, a URL once the backend serves them. */
export type PackagePhoto = number | { uri: string }

export interface ClientPackage {
  id: string
  tracking: string
  description: string
  supplier: string | null
  priceQ: number
  weightLb: number | null
  status: ClientPackageStatus
  guide: string | null
  createdAt: string
  receivedAt: string | null
  deliveredAt: string | null
  freightQ: number
  taxesQ: number
  protectionFeeQ: number
  advanceQ: number
  invoice: AttachedFile | null
  paymentProof: AttachedFile | null
  /** Taken by the warehouse when the package is received; empty while pre-alerted. */
  photos: PackagePhoto[]
}

export type DeliveryPreference = 'home' | 'office'

export interface HomeDeliveryAddress {
  address: string
  office: string
  city: string
  department: string
  phone: string
}

export interface ClientProfile {
  clientId: string
  name: string
  email: string
  phone: string
  nit: string
  deliveryPreference: DeliveryPreference
  mainAddress: string
  homeDelivery: HomeDeliveryAddress
  notes: string
}

export type ClientProfileUpdate = Omit<ClientProfile, 'clientId' | 'email'>

export interface PreAlertInput {
  tracking: string
  priceQ: number
  description: string
  invoice: AttachedFile | null
  paymentProof: AttachedFile | null
}
