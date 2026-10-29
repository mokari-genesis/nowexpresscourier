import { describe, expect, it } from 'vitest'

import type { LifecycleAccount, Opportunity } from '../types'
import {
  classifyLifecycleAccount,
  computePipelineKpis,
  LOST_INACTIVITY_DAYS,
} from './lifecycle'

const asOf = '2026-03-20T00:00:00Z'

describe('classifyLifecycleAccount', () => {
  it('marks recent first-package accounts as nuevo', () => {
    expect(
      classifyLifecycleAccount(
        {
          id: '1',
          name: 'Acme',
          firstPackageAt: '2026-03-10T00:00:00Z',
          lastActivityAt: '2026-03-18T00:00:00Z',
        },
        asOf
      )
    ).toBe('nuevo')
  })

  it('marks active older accounts as retenido', () => {
    expect(
      classifyLifecycleAccount(
        {
          id: '2',
          name: 'Beta',
          firstPackageAt: '2025-01-01T00:00:00Z',
          lastActivityAt: '2026-03-15T00:00:00Z',
        },
        asOf
      )
    ).toBe('retenido')
  })

  it('marks long-inactive accounts as perdido', () => {
    expect(
      classifyLifecycleAccount(
        {
          id: '3',
          name: 'Gamma',
          firstPackageAt: '2024-01-01T00:00:00Z',
          lastActivityAt: '2025-11-01T00:00:00Z',
        },
        asOf
      )
    ).toBe('perdido')
    expect(LOST_INACTIVITY_DAYS).toBe(90)
  })
})

describe('computePipelineKpis', () => {
  it('computes conversion and lifecycle buckets', () => {
    const opportunities: Opportunity[] = [
      {
        id: 'a',
        publicCode: 'OPP-1',
        title: 'A',
        companyName: 'A',
        contactName: 'A',
        stage: 'ganado',
        source: 'web',
        ownerName: 'Ana',
        estimatedValue: 100,
        currency: 'USD',
        notes: [],
        linkedClient: { clientId: 'C1', clientName: 'A' },
        lossReason: null,
        lastActivityAt: asOf,
        createdAt: asOf,
        updatedAt: asOf,
      },
      {
        id: 'b',
        publicCode: 'OPP-2',
        title: 'B',
        companyName: 'B',
        contactName: 'B',
        stage: 'perdido',
        source: 'web',
        ownerName: 'Ana',
        estimatedValue: 50,
        currency: 'USD',
        notes: [],
        linkedClient: null,
        lossReason: 'Precio',
        lastActivityAt: asOf,
        createdAt: asOf,
        updatedAt: asOf,
      },
      {
        id: 'c',
        publicCode: 'OPP-3',
        title: 'C',
        companyName: 'C',
        contactName: 'C',
        stage: 'contacto',
        source: 'web',
        ownerName: 'Ana',
        estimatedValue: 200,
        currency: 'USD',
        notes: [],
        linkedClient: null,
        lossReason: null,
        lastActivityAt: asOf,
        createdAt: asOf,
        updatedAt: asOf,
      },
    ]

    const accounts: LifecycleAccount[] = [
      {
        id: '1',
        name: 'NewCo',
        firstPackageAt: '2026-03-10T00:00:00Z',
        lastActivityAt: '2026-03-18T00:00:00Z',
      },
      {
        id: '2',
        name: 'OldCo',
        firstPackageAt: '2024-01-01T00:00:00Z',
        lastActivityAt: '2025-10-01T00:00:00Z',
      },
    ]

    const kpis = computePipelineKpis(opportunities, accounts, asOf)
    expect(kpis.openCount).toBe(1)
    expect(kpis.wonCount).toBe(1)
    expect(kpis.lostCount).toBe(1)
    expect(kpis.conversionRateLabel).toBe('50%')
    expect(kpis.pipelineValue).toBe(200)
    expect(kpis.nuevos).toBe(1)
    expect(kpis.perdidos).toBe(1)
  })
})
