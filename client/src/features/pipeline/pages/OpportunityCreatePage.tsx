import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Plus } from 'lucide-react'

import { ROUTES } from '@/app/config/routes'

import { Form } from '@/shared/components/form/Form'
import { SelectField } from '@/shared/components/form/SelectField'
import { TextInputField } from '@/shared/components/form/TextInputField'
import { useToast } from '@/shared/hooks/use-toast'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'

import { useCreateOpportunityMutation } from '../api/usePipelineQueries'
import { SEED_OWNERS } from '../data/seedPipeline'
import { SOURCE_LABELS } from '../domain/labels'
import {
  type CreateOpportunityFormValues,
  createOpportunitySchema,
} from '../schemas/opportunitySchema'
import { PIPELINE_SOURCES } from '../types'

const defaultValues: CreateOpportunityFormValues = {
  title: '',
  companyName: '',
  contactName: '',
  email: '',
  phone: '',
  source: 'web',
  ownerName: SEED_OWNERS[0],
  estimatedValue: 0,
}

export function OpportunityCreatePage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const createMutation = useCreateOpportunityMutation()

  const form = useForm<CreateOpportunityFormValues>({
    resolver: zodResolver(createOpportunitySchema),
    defaultValues,
  })

  const onSubmit = async (values: CreateOpportunityFormValues) => {
    try {
      const opportunity = await createMutation.mutateAsync({
        ...values,
        email: values.email || undefined,
        phone: values.phone || undefined,
      })
      toast({
        title: 'Oportunidad creada',
        description: `${opportunity.publicCode} registrada.`,
      })
      navigate(ROUTES.pipelineDetail(opportunity.id))
    } catch {
      toast({
        title: 'Error',
        description: 'No se pudo crear la oportunidad.',
        variant: 'destructive',
      })
    }
  }

  const isSubmitting = form.formState.isSubmitting || createMutation.isPending

  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-2'>
        <Button variant='ghost' size='icon' asChild>
          <Link to={ROUTES.pipeline} aria-label='Volver al pipeline'>
            <ArrowLeft className='h-4 w-4' />
          </Link>
        </Button>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>
            Nueva oportunidad
          </h1>
          <p className='text-muted-foreground text-sm'>
            Registre un lead o cuenta prospecto en etapa Nuevo.
          </p>
        </div>
      </div>

      <Card className='mx-auto max-w-2xl shadow-none'>
        <CardHeader>
          <CardTitle>Datos comerciales</CardTitle>
        </CardHeader>
        <CardContent>
          <Form form={form} onSubmit={onSubmit}>
            <div className='space-y-5'>
              <TextInputField<CreateOpportunityFormValues>
                name='title'
                label='Título'
                required
                placeholder='Ej. Cuenta B2B zona industrial'
              />
              <TextInputField<CreateOpportunityFormValues>
                name='companyName'
                label='Empresa'
                required
                placeholder='Razón social o nombre comercial'
              />
              <TextInputField<CreateOpportunityFormValues>
                name='contactName'
                label='Contacto'
                required
                placeholder='Nombre de la persona de contacto'
              />
              <div className='grid gap-5 sm:grid-cols-2'>
                <TextInputField<CreateOpportunityFormValues>
                  name='email'
                  label='Email'
                  placeholder='correo@empresa.com'
                />
                <TextInputField<CreateOpportunityFormValues>
                  name='phone'
                  label='Teléfono'
                  placeholder='+506 …'
                />
              </div>
              <div className='grid gap-5 sm:grid-cols-2'>
                <SelectField<CreateOpportunityFormValues>
                  name='source'
                  label='Fuente'
                  required
                  options={PIPELINE_SOURCES.map((source) => ({
                    value: source,
                    label: SOURCE_LABELS[source],
                  }))}
                />
                <SelectField<CreateOpportunityFormValues>
                  name='ownerName'
                  label='Vendedor'
                  required
                  options={SEED_OWNERS.map((owner) => ({
                    value: owner,
                    label: owner,
                  }))}
                />
              </div>
              <TextInputField<CreateOpportunityFormValues>
                name='estimatedValue'
                label='Valor estimado (USD)'
                required
                type='number'
                placeholder='0'
              />
            </div>

            <div className='mt-8 flex justify-end gap-2 border-t pt-4'>
              <Button type='button' variant='outline' asChild>
                <Link to={ROUTES.pipeline}>Cancelar</Link>
              </Button>
              <Button type='submit' disabled={isSubmitting}>
                <Plus className='mr-2 h-4 w-4' />
                {isSubmitting ? 'Creando…' : 'Crear oportunidad'}
              </Button>
            </div>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
