import type { OpenPipelineStage, PipelineStage } from '../types'
import { OPEN_PIPELINE_STAGES } from '../types'
import { STAGE_LABELS } from './labels'

const LINEAR_NEXT: Record<OpenPipelineStage, OpenPipelineStage | null> = {
  nuevo: 'contacto',
  contacto: 'cotizacion',
  cotizacion: 'negociacion',
  negociacion: null,
}

export function isOpenStage(stage: PipelineStage): stage is OpenPipelineStage {
  return (OPEN_PIPELINE_STAGES as readonly string[]).includes(stage)
}

export function isTerminalStage(stage: PipelineStage): boolean {
  return stage === 'ganado' || stage === 'perdido'
}

export function getAllowedNextStages(stage: PipelineStage): PipelineStage[] {
  if (isTerminalStage(stage)) {
    return []
  }

  const next: PipelineStage[] = []
  const linear = LINEAR_NEXT[stage]
  if (linear) {
    next.push(linear)
  }
  next.push('ganado', 'perdido')
  return next
}

export function canTransitionTo(
  from: PipelineStage,
  to: PipelineStage
): boolean {
  return getAllowedNextStages(from).includes(to)
}

export function getPrimaryAdvanceAction(
  stage: PipelineStage
): { nextStage: PipelineStage; label: string } | null {
  if (!isOpenStage(stage)) {
    return null
  }

  const linear = LINEAR_NEXT[stage]
  if (!linear) {
    return {
      nextStage: 'ganado',
      label: 'Marcar ganado',
    }
  }

  return {
    nextStage: linear,
    label: `Mover a ${STAGE_LABELS[linear]}`,
  }
}

export function requiresLinkedClient(stage: PipelineStage): boolean {
  return stage === 'ganado'
}

export function requiresLossReason(stage: PipelineStage): boolean {
  return stage === 'perdido'
}
