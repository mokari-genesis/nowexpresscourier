import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form } from '@/shared/components/form/Form'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

import {
  type AddOpportunityNoteFormValues,
  addOpportunityNoteSchema,
} from '../schemas/opportunitySchema'
import type { OpportunityNote } from '../types'

interface OpportunityNotesThreadProps {
  notes: OpportunityNote[]
  isSubmitting?: boolean
  onAddNote: (values: AddOpportunityNoteFormValues) => Promise<void>
}

function formatRelative(iso: string): string {
  return new Date(iso).toLocaleString('es-CR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function OpportunityNotesThread({
  notes,
  isSubmitting,
  onAddNote,
}: OpportunityNotesThreadProps) {
  const form = useForm<AddOpportunityNoteFormValues>({
    resolver: zodResolver(addOpportunityNoteSchema),
    defaultValues: { body: '' },
  })

  const handleSubmit = async (values: AddOpportunityNoteFormValues) => {
    await onAddNote(values)
    form.reset({ body: '' })
  }

  return (
    <section className='space-y-4'>
      <h2 className='text-sm font-semibold uppercase tracking-wide text-slate-500'>
        Notas de la oportunidad
      </h2>

      <ol className='space-y-4 border-l border-slate-200 pl-4'>
        {notes.length === 0 ? (
          <li className='text-muted-foreground text-sm'>Sin notas aún.</li>
        ) : (
          notes.map((note) => (
            <li key={note.id} className='relative space-y-1'>
              <span className='absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-400' />
              <div className='flex flex-wrap items-center gap-2 text-sm'>
                <span className='font-medium'>{note.authorName}</span>
                <span className='text-muted-foreground text-xs'>
                  {formatRelative(note.createdAt)}
                </span>
              </div>
              <p className='text-sm text-slate-700'>{note.body}</p>
            </li>
          ))
        )}
      </ol>

      <div className='rounded-lg border bg-slate-50 p-4'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500'>
          Agregar nota
        </p>
        <Form form={form} onSubmit={handleSubmit}>
          <Textarea
            {...form.register('body')}
            placeholder='Actualización comercial, siguiente paso, objeciones…'
            rows={3}
          />
          {form.formState.errors.body ? (
            <p className='text-destructive mt-1 text-sm'>
              {form.formState.errors.body.message}
            </p>
          ) : null}
          <div className='mt-3 flex justify-end'>
            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting ? 'Agregando…' : 'Agregar nota'}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  )
}
