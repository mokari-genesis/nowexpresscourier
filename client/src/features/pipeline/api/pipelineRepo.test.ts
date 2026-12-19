import { beforeEach, describe, expect, it } from 'vitest'

import { pipelineRepo } from './pipelineRepo'

describe('pipelineRepo', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds opportunities and returns kpis', async () => {
    const items = await pipelineRepo.listOpportunities()
    expect(items.length).toBeGreaterThanOrEqual(8)

    const kpis = await pipelineRepo.getKpis()
    expect(kpis.openCount).toBeGreaterThan(0)
    expect(kpis.conversionRateLabel).toMatch(/%$/)
  })

  it('creates an opportunity in nuevo', async () => {
    const created = await pipelineRepo.createOpportunity({
      title: 'Demo PoC',
      companyName: 'Demo SA',
      contactName: 'Tester',
      source: 'visita',
      ownerName: 'Luis Rojas',
      estimatedValue: 500,
    })

    expect(created.stage).toBe('nuevo')
    expect(created.publicCode).toMatch(/^OPP-2026-\d{4}$/)
  })

  it('moves stage and enforces ganado client link', async () => {
    const [first] = await pipelineRepo.listOpportunities({ stage: 'nuevo' })
    expect(first).toBeDefined()

    await expect(
      pipelineRepo.moveStage(first.id, { stage: 'ganado' })
    ).rejects.toThrow(/cliente/i)

    const won = await pipelineRepo.moveStage(first.id, {
      stage: 'ganado',
      linkedClient: {
        clientId: 'C-10482',
        clientName: 'Acme Corp Logistics',
      },
    })
    expect(won.stage).toBe('ganado')
    expect(won.linkedClient?.clientId).toBe('C-10482')
  })

  it('requires loss reason for perdido', async () => {
    const items = await pipelineRepo.listOpportunities({ stage: 'contacto' })
    const target = items[0]
    expect(target).toBeDefined()

    await expect(
      pipelineRepo.moveStage(target.id, { stage: 'perdido' })
    ).rejects.toThrow(/motivo/i)

    const lost = await pipelineRepo.moveStage(target.id, {
      stage: 'perdido',
      lossReason: 'Sin presupuesto',
    })
    expect(lost.stage).toBe('perdido')
    expect(lost.lossReason).toBe('Sin presupuesto')
  })
})
