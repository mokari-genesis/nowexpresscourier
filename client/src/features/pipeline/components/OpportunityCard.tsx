import { Link } from 'react-router-dom'

import { ROUTES } from '@/app/config/routes'

import { SOURCE_LABELS } from '../domain/labels'
import type { Opportunity } from '../types'

interface OpportunityCardProps {
  opportunity: Opportunity
}

export function OpportunityCard({ opportunity }: OpportunityCardProps) {
  return (
    <Link
      to={ROUTES.pipelineDetail(opportunity.id)}
      className='hover:border-primary/40 block rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md'>
      <p className='line-clamp-2 text-sm font-semibold text-slate-900'>
        {opportunity.title}
      </p>
      <p className='text-muted-foreground mt-1 text-xs'>
        {opportunity.companyName} · {opportunity.contactName}
      </p>
      <div className='mt-3 flex items-center justify-between gap-2 text-xs'>
        <span className='font-medium text-slate-700'>
          ${opportunity.estimatedValue.toLocaleString('en-US')}
        </span>
        <span className='text-muted-foreground truncate'>
          {opportunity.ownerName}
        </span>
      </div>
      <p className='text-muted-foreground mt-2 text-[11px]'>
        {SOURCE_LABELS[opportunity.source]}
      </p>
    </Link>
  )
}
