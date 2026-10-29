import { z } from 'zod'

import { PIPELINE_SOURCES } from '../types'

export const createOpportunitySchema = z.object({
  title: z
    .string()
    .min(1, 'El título es requerido')
    .max(120, 'Máximo 120 caracteres'),
  companyName: z
    .string()
    .min(1, 'La empresa es requerida')
    .max(120, 'Máximo 120 caracteres'),
  contactName: z
    .string()
    .min(1, 'El contacto es requerido')
    .max(120, 'Máximo 120 caracteres'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  phone: z
    .string()
    .max(40, 'Máximo 40 caracteres')
    .optional()
    .or(z.literal('')),
  source: z.enum(PIPELINE_SOURCES),
  ownerName: z.string().min(1, 'Asigne un vendedor'),
  estimatedValue: z.coerce
    .number({ invalid_type_error: 'Ingrese un valor estimado' })
    .min(0, 'El valor no puede ser negativo'),
})

export type CreateOpportunityFormValues = z.infer<
  typeof createOpportunitySchema
>

export const addOpportunityNoteSchema = z.object({
  body: z
    .string()
    .min(1, 'La nota no puede estar vacía')
    .max(2000, 'Nota demasiado larga'),
})

export type AddOpportunityNoteFormValues = z.infer<
  typeof addOpportunityNoteSchema
>

export const markWonSchema = z.object({
  clientId: z.string().min(1, 'Seleccione un cliente'),
})

export type MarkWonFormValues = z.infer<typeof markWonSchema>

export const markLostSchema = z.object({
  lossReason: z
    .string()
    .min(3, 'Indique el motivo de pérdida')
    .max(500, 'Motivo demasiado largo'),
})

export type MarkLostFormValues = z.infer<typeof markLostSchema>
