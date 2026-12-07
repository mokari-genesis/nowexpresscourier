import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select'

import { SEED_OWNERS } from '../data/seedPipeline'
import { BOARD_STAGES, SOURCE_LABELS, STAGE_LABELS } from '../domain/labels'
import {
  PIPELINE_SOURCES,
  type PipelineListFilters,
  type PipelineSource,
  type PipelineStage,
} from '../types'

interface PipelineFiltersProps {
  value: PipelineListFilters
  resultLabel: string
  onChange: (next: PipelineListFilters) => void
  onClear: () => void
}

export function PipelineFiltersBar({
  value,
  resultLabel,
  onChange,
  onClear,
}: PipelineFiltersProps) {
  const hasActiveFilters =
    !!value.search?.trim() ||
    (value.stage && value.stage !== 'all') ||
    (value.source && value.source !== 'all') ||
    (value.ownerName && value.ownerName !== 'all')

  return (
    <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
      <div className='flex flex-1 flex-col gap-2 sm:flex-row sm:items-center'>
        <Input
          value={value.search ?? ''}
          onChange={(event) =>
            onChange({ ...value, search: event.target.value })
          }
          placeholder='Buscar por código, título o empresa...'
          className='sm:max-w-xs'
        />

        <Select
          value={value.stage ?? 'all'}
          onValueChange={(stage) =>
            onChange({ ...value, stage: stage as PipelineStage | 'all' })
          }>
          <SelectTrigger className='sm:w-[180px]'>
            <SelectValue placeholder='Etapa' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Etapa: Todas</SelectItem>
            {BOARD_STAGES.map((stage) => (
              <SelectItem key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={value.source ?? 'all'}
          onValueChange={(source) =>
            onChange({ ...value, source: source as PipelineSource | 'all' })
          }>
          <SelectTrigger className='sm:w-[180px]'>
            <SelectValue placeholder='Fuente' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Fuente: Todas</SelectItem>
            {PIPELINE_SOURCES.map((source) => (
              <SelectItem key={source} value={source}>
                {SOURCE_LABELS[source]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={value.ownerName ?? 'all'}
          onValueChange={(ownerName) => onChange({ ...value, ownerName })}>
          <SelectTrigger className='sm:w-[200px]'>
            <SelectValue placeholder='Vendedor' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Vendedor: Todos</SelectItem>
            {SEED_OWNERS.map((owner) => (
              <SelectItem key={owner} value={owner}>
                {owner}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className='text-muted-foreground flex items-center gap-3 text-sm'>
        {hasActiveFilters ? (
          <Button type='button' variant='ghost' size='sm' onClick={onClear}>
            Limpiar filtros
          </Button>
        ) : null}
        <span>{resultLabel}</span>
      </div>
    </div>
  )
}
