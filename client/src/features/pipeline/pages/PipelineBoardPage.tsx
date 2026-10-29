import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Plus } from 'lucide-react'

import { ROUTES } from '@/app/config/routes'

import { EmptyState } from '@/shared/components/EmptyState'
import { LoadingState } from '@/shared/components/LoadingState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/ui/button'
import { Card, CardContent } from '@/shared/ui/card'

import {
  useOpportunitiesQuery,
  usePipelineKpisQuery,
} from '../api/usePipelineQueries'
import { PipelineColumn } from '../components/PipelineColumn'
import { PipelineFiltersBar } from '../components/PipelineFilters'
import { PipelineKpiStrip } from '../components/PipelineKpiStrip'
import { groupByStage } from '../domain/filters'
import { BOARD_STAGES } from '../domain/labels'
import type { PipelineListFilters } from '../types'

const DEFAULT_FILTERS: PipelineListFilters = {
  search: '',
  stage: 'all',
  source: 'all',
  ownerName: 'all',
}

export function PipelineBoardPage() {
  const [filters, setFilters] = useState<PipelineListFilters>(DEFAULT_FILTERS)
  const listQuery = useOpportunitiesQuery(filters)
  const kpisQuery = usePipelineKpisQuery()

  const opportunities = listQuery.data ?? []
  const grouped = groupByStage(opportunities)
  const visibleStages =
    filters.stage && filters.stage !== 'all'
      ? BOARD_STAGES.filter((stage) => stage === filters.stage)
      : BOARD_STAGES

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Pipeline'
        description='Oportunidades comerciales: del primer contacto a ganado o perdido.'>
        <Button asChild>
          <Link to={ROUTES.pipelineNew}>
            <Plus className='mr-2 h-4 w-4' />
            Nueva oportunidad
          </Link>
        </Button>
      </PageHeader>

      {kpisQuery.data ? <PipelineKpiStrip kpis={kpisQuery.data} /> : null}

      <Card className='shadow-none'>
        <CardContent className='space-y-4 pt-6'>
          <PipelineFiltersBar
            value={filters}
            resultLabel={
              listQuery.isLoading
                ? 'Cargando…'
                : `${opportunities.length} oportunidad${opportunities.length === 1 ? '' : 'es'}`
            }
            onChange={setFilters}
            onClear={() => setFilters(DEFAULT_FILTERS)}
          />

          {listQuery.isLoading ? (
            <LoadingState message='Cargando pipeline…' />
          ) : listQuery.isError ? (
            <p className='text-destructive py-8 text-center text-sm'>
              No se pudo cargar el pipeline.
            </p>
          ) : opportunities.length === 0 ? (
            <EmptyState
              title='Sin oportunidades'
              description='Ajuste los filtros o cree una nueva oportunidad.'
              action={
                <Button asChild>
                  <Link to={ROUTES.pipelineNew}>Nueva oportunidad</Link>
                </Button>
              }
            />
          ) : (
            <div className='flex gap-3 overflow-x-auto pb-2'>
              {visibleStages.map((stage) => (
                <PipelineColumn
                  key={stage}
                  stage={stage}
                  opportunities={grouped[stage]}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
