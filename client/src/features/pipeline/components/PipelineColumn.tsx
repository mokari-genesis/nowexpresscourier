import { STAGE_LABELS } from '../domain/labels'
import type { Opportunity, PipelineStage } from '../types'
import { OpportunityCard } from './OpportunityCard'

interface PipelineColumnProps {
  stage: PipelineStage
  opportunities: Opportunity[]
}

export function PipelineColumn({ stage, opportunities }: PipelineColumnProps) {
  const total = opportunities.reduce(
    (sum, item) => sum + item.estimatedValue,
    0
  )

  return (
    <section className='flex min-w-[260px] flex-1 flex-col rounded-xl border border-slate-200 bg-slate-50/80'>
      <header className='flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5'>
        <div>
          <h2 className='text-sm font-semibold text-slate-800'>
            {STAGE_LABELS[stage]}
          </h2>
          <p className='text-muted-foreground text-[11px]'>
            {opportunities.length} · ${total.toLocaleString('en-US')}
          </p>
        </div>
      </header>
      <div className='flex flex-1 flex-col gap-2 p-2'>
        {opportunities.length === 0 ? (
          <p className='text-muted-foreground rounded-md border border-dashed border-slate-200 bg-white/60 px-3 py-6 text-center text-xs'>
            Sin oportunidades
          </p>
        ) : (
          opportunities.map((opportunity) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} />
          ))
        )}
      </div>
    </section>
  )
}
