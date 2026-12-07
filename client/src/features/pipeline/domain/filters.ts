import type { Opportunity, PipelineListFilters, PipelineStage } from '../types'

export function matchesOpportunityFilters(
  opportunity: Opportunity,
  filters: PipelineListFilters
): boolean {
  const search = filters.search?.trim().toLowerCase()
  if (search) {
    const haystack = [
      opportunity.publicCode,
      opportunity.title,
      opportunity.companyName,
      opportunity.contactName,
      opportunity.ownerName,
      opportunity.linkedClient?.clientId ?? '',
      opportunity.linkedClient?.clientName ?? '',
    ]
      .join(' ')
      .toLowerCase()

    if (!haystack.includes(search)) {
      return false
    }
  }

  if (
    filters.stage &&
    filters.stage !== 'all' &&
    opportunity.stage !== filters.stage
  ) {
    return false
  }

  if (
    filters.source &&
    filters.source !== 'all' &&
    opportunity.source !== filters.source
  ) {
    return false
  }

  if (
    filters.ownerName &&
    filters.ownerName !== 'all' &&
    opportunity.ownerName !== filters.ownerName
  ) {
    return false
  }

  return true
}

export function filterOpportunities(
  opportunities: Opportunity[],
  filters: PipelineListFilters
): Opportunity[] {
  return opportunities.filter((item) =>
    matchesOpportunityFilters(item, filters)
  )
}

export function groupByStage(
  opportunities: Opportunity[]
): Record<PipelineStage, Opportunity[]> {
  const groups: Record<PipelineStage, Opportunity[]> = {
    nuevo: [],
    contacto: [],
    cotizacion: [],
    negociacion: [],
    ganado: [],
    perdido: [],
  }

  for (const item of opportunities) {
    groups[item.stage].push(item)
  }

  return groups
}
