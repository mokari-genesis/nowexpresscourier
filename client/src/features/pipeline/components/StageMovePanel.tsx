import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form } from '@/shared/components/form/Form'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Textarea } from '@/shared/ui/textarea'

import { STAGE_LABELS } from '../domain/labels'
import {
  getAllowedNextStages,
  getPrimaryAdvanceAction,
  requiresLinkedClient,
  requiresLossReason,
} from '../domain/stages'
import {
  type MarkLostFormValues,
  markLostSchema,
  type MarkWonFormValues,
  markWonSchema,
} from '../schemas/opportunitySchema'
import type {
  LinkedClient,
  MoveStageInput,
  Opportunity,
  PipelineStage,
} from '../types'
import { ClientLinkField } from './ClientLinkField'

interface StageMovePanelProps {
  opportunity: Opportunity
  isPending?: boolean
  onMove: (input: MoveStageInput) => Promise<void>
}

export function StageMovePanel({
  opportunity,
  isPending,
  onMove,
}: StageMovePanelProps) {
  const allowed = getAllowedNextStages(opportunity.stage)
  const primary = getPrimaryAdvanceAction(opportunity.stage)
  const [targetStage, setTargetStage] = useState<PipelineStage | null>(null)
  const [linkedClient, setLinkedClient] = useState<LinkedClient | null>(null)
  const [clientError, setClientError] = useState<string | undefined>()

  const lostForm = useForm<MarkLostFormValues>({
    resolver: zodResolver(markLostSchema),
    defaultValues: { lossReason: '' },
  })

  const wonForm = useForm<MarkWonFormValues>({
    resolver: zodResolver(markWonSchema),
    defaultValues: { clientId: '' },
  })

  if (allowed.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader className='pb-2'>
          <CardTitle className='text-base'>Etapa</CardTitle>
        </CardHeader>
        <CardContent className='text-muted-foreground text-sm'>
          Esta oportunidad está cerrada ({STAGE_LABELS[opportunity.stage]}).
        </CardContent>
      </Card>
    )
  }

  const resetDialog = () => {
    setTargetStage(null)
    setLinkedClient(null)
    setClientError(undefined)
    lostForm.reset({ lossReason: '' })
    wonForm.reset({ clientId: '' })
  }

  const handleSimpleMove = async (stage: PipelineStage) => {
    if (requiresLinkedClient(stage) || requiresLossReason(stage)) {
      setTargetStage(stage)
      return
    }
    try {
      await onMove({ stage })
    } catch {
      // Parent already toasts; avoid unhandled rejection on button click.
    }
  }

  const handleWonSubmit = async () => {
    if (!linkedClient) {
      setClientError('Seleccione un cliente')
      wonForm.setError('clientId', { message: 'Seleccione un cliente' })
      return
    }
    setClientError(undefined)
    try {
      await onMove({ stage: 'ganado', linkedClient })
      resetDialog()
    } catch {
      // Keep dialog open so the user can retry.
    }
  }

  const handleLostSubmit = async (values: MarkLostFormValues) => {
    try {
      await onMove({ stage: 'perdido', lossReason: values.lossReason })
      resetDialog()
    } catch {
      // Keep dialog open so the user can retry.
    }
  }

  return (
    <Card className='shadow-none'>
      <CardHeader className='pb-2'>
        <CardTitle className='text-base'>Mover etapa</CardTitle>
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='flex flex-wrap gap-2'>
          {allowed.map((stage) => (
            <Button
              key={stage}
              type='button'
              size='sm'
              variant={
                primary?.nextStage === stage
                  ? 'default'
                  : stage === 'perdido'
                    ? 'destructive'
                    : 'outline'
              }
              disabled={isPending}
              onClick={() => void handleSimpleMove(stage)}>
              {stage === 'ganado'
                ? 'Marcar ganado'
                : stage === 'perdido'
                  ? 'Marcar perdido'
                  : `Mover a ${STAGE_LABELS[stage]}`}
            </Button>
          ))}
        </div>

        {targetStage === 'ganado' ? (
          <div className='space-y-3 rounded-md border bg-slate-50 p-3'>
            <p className='text-sm font-medium'>Vincular cliente para ganado</p>
            <Form form={wonForm} onSubmit={handleWonSubmit}>
              <ClientLinkField
                value={linkedClient}
                required
                error={
                  clientError ?? wonForm.formState.errors.clientId?.message
                }
                onChange={(client) => {
                  setLinkedClient(client)
                  setClientError(undefined)
                  wonForm.setValue('clientId', client?.clientId ?? '', {
                    shouldValidate: true,
                  })
                }}
              />
              <div className='mt-3 flex justify-end gap-2'>
                <Button type='button' variant='ghost' onClick={resetDialog}>
                  Cancelar
                </Button>
                <Button type='submit' disabled={isPending}>
                  Confirmar ganado
                </Button>
              </div>
            </Form>
          </div>
        ) : null}

        {targetStage === 'perdido' ? (
          <div className='space-y-3 rounded-md border bg-slate-50 p-3'>
            <p className='text-sm font-medium'>Motivo de pérdida</p>
            <Form form={lostForm} onSubmit={handleLostSubmit}>
              <Textarea
                {...lostForm.register('lossReason')}
                rows={3}
                placeholder='Ej. Precio, eligió otro courier, sin respuesta…'
              />
              {lostForm.formState.errors.lossReason ? (
                <p className='text-destructive mt-1 text-sm'>
                  {lostForm.formState.errors.lossReason.message}
                </p>
              ) : null}
              <div className='mt-3 flex justify-end gap-2'>
                <Button type='button' variant='ghost' onClick={resetDialog}>
                  Cancelar
                </Button>
                <Button
                  type='submit'
                  variant='destructive'
                  disabled={isPending}>
                  Confirmar perdido
                </Button>
              </div>
            </Form>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
