import { cn } from '@/shared/utils/cn'

import { STAGE_LABELS } from '../domain/labels'
import type { PipelineStage } from '../types'

const STYLES: Record<PipelineStage, string> = {
  nuevo: 'border-slate-200 bg-slate-50 text-slate-700',
  contacto: 'border-blue-200 bg-blue-50 text-blue-700',
  cotizacion: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  negociacion: 'border-amber-200 bg-amber-50 text-amber-700',
  ganado: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  perdido: 'border-red-200 bg-red-50 text-red-700',
}

interface StageBadgeProps {
  stage: PipelineStage
  className?: string
}

export function StageBadge({ stage, className }: StageBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold',
        STYLES[stage],
        className
      )}>
      {STAGE_LABELS[stage]}
    </span>
  )
}
