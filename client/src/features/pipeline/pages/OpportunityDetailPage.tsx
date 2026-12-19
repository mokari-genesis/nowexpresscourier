import { Link, useParams } from 'react-router-dom'

import { ArrowLeft } from 'lucide-react'

import { ROUTES } from '@/app/config/routes'

import { LoadingState } from '@/shared/components/LoadingState'
import { useToast } from '@/shared/hooks/use-toast'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'

import {
  useAddOpportunityNoteMutation,
  useMoveOpportunityStageMutation,
  useOpportunityQuery,
} from '../api/usePipelineQueries'
import { LinkedClientCard } from '../components/LinkedClientCard'
import { OpportunityNotesThread } from '../components/OpportunityNotesThread'
import { StageBadge } from '../components/StageBadge'
import { StageMovePanel } from '../components/StageMovePanel'
import { SOURCE_LABELS, STAGE_LABELS } from '../domain/labels'
import type { MoveStageInput } from '../types'

export function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()
  const opportunityQuery = useOpportunityQuery(id ?? '')
  const moveMutation = useMoveOpportunityStageMutation()
  const noteMutation = useAddOpportunityNoteMutation()

  if (!id) {
    return (
      <div className='space-y-4'>
        <p className='text-muted-foreground'>Falta el ID de la oportunidad.</p>
        <Button asChild variant='outline'>
          <Link to={ROUTES.pipeline}>Volver</Link>
        </Button>
      </div>
    )
  }

  if (opportunityQuery.isLoading) {
    return <LoadingState message='Cargando oportunidad…' />
  }

  const opportunity = opportunityQuery.data
  if (opportunityQuery.isError || !opportunity) {
    return (
      <div className='space-y-4'>
        <p className='text-destructive'>Oportunidad no encontrada.</p>
        <Button asChild variant='outline'>
          <Link to={ROUTES.pipeline}>Volver</Link>
        </Button>
      </div>
    )
  }

  const handleMove = async (input: MoveStageInput) => {
    try {
      await moveMutation.mutateAsync({ id: opportunity.id, input })
      toast({
        title: 'Etapa actualizada',
        description: `Movida a ${STAGE_LABELS[input.stage]}.`,
      })
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error
            ? error.message
            : 'No se pudo cambiar la etapa.',
        variant: 'destructive',
      })
      throw error
    }
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
        <div className='space-y-3'>
          <div className='flex items-center gap-2'>
            <Button variant='ghost' size='icon' asChild>
              <Link to={ROUTES.pipeline} aria-label='Volver al pipeline'>
                <ArrowLeft className='h-4 w-4' />
              </Link>
            </Button>
            <p className='text-muted-foreground font-mono text-sm font-semibold'>
              {opportunity.publicCode}
            </p>
          </div>
          <h1 className='max-w-3xl text-2xl font-bold tracking-tight'>
            {opportunity.title}
          </h1>
          <div className='flex flex-wrap items-center gap-2'>
            <StageBadge stage={opportunity.stage} />
            <span className='rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600'>
              {SOURCE_LABELS[opportunity.source]}
            </span>
          </div>
        </div>
      </div>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]'>
        <div className='space-y-6'>
          <Card className='shadow-none'>
            <CardHeader>
              <CardTitle className='text-base'>Resumen</CardTitle>
            </CardHeader>
            <CardContent className='grid gap-3 text-sm sm:grid-cols-2'>
              <div>
                <p className='text-muted-foreground text-xs'>Empresa</p>
                <p className='font-medium'>{opportunity.companyName}</p>
              </div>
              <div>
                <p className='text-muted-foreground text-xs'>Contacto</p>
                <p className='font-medium'>{opportunity.contactName}</p>
              </div>
              <div>
                <p className='text-muted-foreground text-xs'>Email</p>
                <p>{opportunity.email ?? '—'}</p>
              </div>
              <div>
                <p className='text-muted-foreground text-xs'>Teléfono</p>
                <p>{opportunity.phone ?? '—'}</p>
              </div>
              <div>
                <p className='text-muted-foreground text-xs'>Valor estimado</p>
                <p className='font-semibold'>
                  ${opportunity.estimatedValue.toLocaleString('en-US')}{' '}
                  {opportunity.currency}
                </p>
              </div>
              <div>
                <p className='text-muted-foreground text-xs'>Vendedor</p>
                <p>{opportunity.ownerName}</p>
              </div>
              {opportunity.lossReason ? (
                <div className='sm:col-span-2'>
                  <p className='text-muted-foreground text-xs'>
                    Motivo de pérdida
                  </p>
                  <p className='text-red-700'>{opportunity.lossReason}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <StageMovePanel
            key={opportunity.id}
            opportunity={opportunity}
            isPending={moveMutation.isPending}
            onMove={handleMove}
          />

          <Card className='shadow-none'>
            <CardContent className='pt-6'>
              <OpportunityNotesThread
                notes={opportunity.notes}
                isSubmitting={noteMutation.isPending}
                onAddNote={async (values) => {
                  try {
                    await noteMutation.mutateAsync({
                      id: opportunity.id,
                      input: values,
                    })
                    toast({ title: 'Nota agregada' })
                  } catch (error) {
                    toast({
                      title: 'Error',
                      description: 'No se pudo agregar la nota.',
                      variant: 'destructive',
                    })
                    throw error
                  }
                }}
              />
            </CardContent>
          </Card>
        </div>

        <aside className='space-y-4'>
          <LinkedClientCard linkedClient={opportunity.linkedClient} />
          <Card className='shadow-none'>
            <CardHeader className='pb-2'>
              <CardTitle className='text-base'>Actividad</CardTitle>
            </CardHeader>
            <CardContent className='text-muted-foreground space-y-2 text-sm'>
              <p>
                Creada:{' '}
                {new Date(opportunity.createdAt).toLocaleString('es-CR')}
              </p>
              <p>
                Última actividad:{' '}
                {new Date(opportunity.lastActivityAt).toLocaleString('es-CR')}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
