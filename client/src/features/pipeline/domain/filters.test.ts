import { describe, expect, it } from 'vitest'

import type { Opportunity } from '../types'
import { filterOpportunities, groupByStage } from './filters'

function makeOpp(overrides: Partial<Opportunity>): Opportunity {
  return {
    id: '1',
    publicCode: 'OPP-2026-0001',
    title: 'Envíos B2B',
    companyName: 'Acme',
    contactName: 'Luis',
    stage: 'nuevo',
    source: 'web',
    ownerName: 'Carlos Montero',
    estimatedValue: 500,
    currency: 'USD',
    notes: [],
    linkedClient: null,
    lossReason: null,
    lastActivityAt: '2026-03-01T00:00:00Z',
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
    ...overrides,
  }
}

describe('filterOpportunities', () => {
  const items = [
    makeOpp({ id: '1', companyName: 'Acme', stage: 'contacto', source: 'web' }),
    makeOpp({
      id: '2',
      publicCode: 'OPP-2026-0002',
      companyName: 'Beta',
      stage: 'ganado',
      source: 'referido',
      ownerName: 'Ana Vargas',
    }),
  ]

  it('filters by search stage source and owner', () => {
    expect(filterOpportunities(items, { search: 'beta' })).toHaveLength(1)
    expect(filterOpportunities(items, { stage: 'contacto' })).toHaveLength(1)
    expect(filterOpportunities(items, { source: 'referido' })).toHaveLength(1)
    expect(
      filterOpportunities(items, { ownerName: 'Ana Vargas' })
    ).toHaveLength(1)
  })
})

describe('groupByStage', () => {
  it('buckets opportunities by stage', () => {
    const groups = groupByStage([
      makeOpp({ id: '1', stage: 'nuevo' }),
      makeOpp({ id: '2', stage: 'nuevo' }),
      makeOpp({ id: '3', stage: 'ganado' }),
    ])
    expect(groups.nuevo).toHaveLength(2)
    expect(groups.ganado).toHaveLength(1)
    expect(groups.perdido).toHaveLength(0)
  })
})
