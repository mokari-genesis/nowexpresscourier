import { describe, expect, it } from 'vitest'

import {
  canTransitionTo,
  getAllowedNextStages,
  getPrimaryAdvanceAction,
  requiresLinkedClient,
  requiresLossReason,
} from './stages'

describe('pipeline stage transitions', () => {
  it('allows linear next plus ganado/perdido from open stages', () => {
    expect(getAllowedNextStages('nuevo')).toEqual([
      'contacto',
      'ganado',
      'perdido',
    ])
    expect(getAllowedNextStages('negociacion')).toEqual(['ganado', 'perdido'])
    expect(getAllowedNextStages('ganado')).toEqual([])
    expect(getAllowedNextStages('perdido')).toEqual([])
  })

  it('rejects invalid jumps', () => {
    expect(canTransitionTo('nuevo', 'cotizacion')).toBe(false)
    expect(canTransitionTo('ganado', 'contacto')).toBe(false)
  })

  it('returns a primary advance action for open stages', () => {
    expect(getPrimaryAdvanceAction('nuevo')).toEqual({
      nextStage: 'contacto',
      label: 'Mover a Contacto',
    })
    expect(getPrimaryAdvanceAction('negociacion')).toEqual({
      nextStage: 'ganado',
      label: 'Marcar ganado',
    })
    expect(getPrimaryAdvanceAction('ganado')).toBeNull()
  })

  it('requires client for ganado and reason for perdido', () => {
    expect(requiresLinkedClient('ganado')).toBe(true)
    expect(requiresLinkedClient('contacto')).toBe(false)
    expect(requiresLossReason('perdido')).toBe(true)
    expect(requiresLossReason('ganado')).toBe(false)
  })
})
