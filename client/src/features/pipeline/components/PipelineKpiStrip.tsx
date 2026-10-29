import { Card, CardContent } from '@/shared/ui/card'

import type { PipelineKpis } from '../types'

interface PipelineKpiStripProps {
  kpis: PipelineKpis
}

export function PipelineKpiStrip({ kpis }: PipelineKpiStripProps) {
  const cards = [
    {
      label: 'Abiertas',
      value: String(kpis.openCount),
      hint: `Valor abierto $${kpis.pipelineValue.toLocaleString('en-US')}`,
    },
    {
      label: 'Conversión',
      value: kpis.conversionRateLabel,
      hint: `${kpis.wonCount} opp. ganadas / ${kpis.lostCount} opp. perdidas`,
    },
    {
      label: 'Clientes nuevos',
      value: String(kpis.nuevos),
      hint: '≤ 30 días desde 1er paquete',
    },
    {
      label: 'Retenidos',
      value: String(kpis.retenidos),
      hint: `Inactivos 90d: ${kpis.perdidos}`,
    },
  ]

  return (
    <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
      {cards.map((card) => (
        <Card key={card.label} className='shadow-none'>
          <CardContent className='space-y-1 p-4'>
            <p className='text-muted-foreground text-xs font-medium'>
              {card.label}
            </p>
            <p className='text-2xl font-semibold tracking-tight'>
              {card.value}
            </p>
            <p className='text-muted-foreground text-xs'>{card.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
