import { describe, expect, it } from 'vitest'

import {
  createOpportunitySchema,
  markLostSchema,
  markWonSchema,
} from './opportunitySchema'

describe('opportunitySchema', () => {
  it('requires title, company, contact, owner and non-negative value', () => {
    const result = createOpportunitySchema.safeParse({
      title: '',
      companyName: 'Acme',
      contactName: 'Ana',
      source: 'web',
      ownerName: 'Carlos Montero',
      estimatedValue: -1,
    })

    expect(result.success).toBe(false)
  })

  it('accepts a valid create payload', () => {
    const result = createOpportunitySchema.safeParse({
      title: 'Cuenta B2B',
      companyName: 'Acme',
      contactName: 'Ana',
      email: '',
      phone: '',
      source: 'referido',
      ownerName: 'Ana Vargas',
      estimatedValue: '1500',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.estimatedValue).toBe(1500)
    }
  })

  it('requires clientId for ganado', () => {
    expect(markWonSchema.safeParse({ clientId: '' }).success).toBe(false)
    expect(markWonSchema.safeParse({ clientId: 'C-1' }).success).toBe(true)
  })

  it('requires loss reason for perdido', () => {
    expect(markLostSchema.safeParse({ lossReason: 'ab' }).success).toBe(false)
    expect(
      markLostSchema.safeParse({ lossReason: 'Eligió otro courier' }).success
    ).toBe(true)
  })
})
