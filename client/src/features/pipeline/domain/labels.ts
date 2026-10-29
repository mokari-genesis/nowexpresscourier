import type { PipelineSource, PipelineStage } from '../types'

export const STAGE_LABELS: Record<PipelineStage, string> = {
  nuevo: 'Nuevo',
  contacto: 'Contacto',
  cotizacion: 'Cotización',
  negociacion: 'Negociación',
  ganado: 'Ganado',
  perdido: 'Perdido',
}

export const SOURCE_LABELS: Record<PipelineSource, string> = {
  referido: 'Referido',
  web: 'Web',
  whatsapp: 'WhatsApp',
  visita: 'Visita',
}

export const BOARD_STAGES: PipelineStage[] = [
  'nuevo',
  'contacto',
  'cotizacion',
  'negociacion',
  'ganado',
  'perdido',
]
