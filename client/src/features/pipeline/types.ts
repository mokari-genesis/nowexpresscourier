export const PIPELINE_STAGES = [
  'nuevo',
  'contacto',
  'cotizacion',
  'negociacion',
  'ganado',
  'perdido',
] as const

export type PipelineStage = (typeof PIPELINE_STAGES)[number]

export const OPEN_PIPELINE_STAGES = [
  'nuevo',
  'contacto',
  'cotizacion',
  'negociacion',
] as const

export type OpenPipelineStage = (typeof OPEN_PIPELINE_STAGES)[number]

export const PIPELINE_SOURCES = [
  'referido',
  'web',
  'whatsapp',
  'visita',
] as const

export type PipelineSource = (typeof PIPELINE_SOURCES)[number]

export interface LinkedClient {
  clientId: string
  clientName: string
  contactName?: string
}

export interface OpportunityNote {
  id: string
  authorName: string
  body: string
  createdAt: string
}

export interface Opportunity {
  id: string
  publicCode: string
  title: string
  companyName: string
  contactName: string
  email?: string
  phone?: string
  stage: PipelineStage
  source: PipelineSource
  ownerName: string
  estimatedValue: number
  currency: 'USD' | 'CRC'
  notes: OpportunityNote[]
  linkedClient: LinkedClient | null
  lossReason: string | null
  lastActivityAt: string
  createdAt: string
  updatedAt: string
}

export interface PipelineListFilters {
  search?: string
  stage?: PipelineStage | 'all'
  source?: PipelineSource | 'all'
  ownerName?: string | 'all'
}

export interface CreateOpportunityInput {
  title: string
  companyName: string
  contactName: string
  email?: string
  phone?: string
  source: PipelineSource
  ownerName: string
  estimatedValue: number
}

export interface AddOpportunityNoteInput {
  body: string
}

export interface MoveStageInput {
  stage: PipelineStage
  linkedClient?: LinkedClient | null
  lossReason?: string | null
}

export interface LifecycleAccount {
  id: string
  name: string
  firstPackageAt: string
  lastActivityAt: string
}

export type LifecycleBucket = 'nuevo' | 'retenido' | 'perdido'

export interface PipelineKpis {
  openCount: number
  wonCount: number
  lostCount: number
  conversionRateLabel: string
  nuevos: number
  retenidos: number
  perdidos: number
  pipelineValue: number
}
