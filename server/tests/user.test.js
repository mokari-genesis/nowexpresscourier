import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AmbiguousClientError, userFromJoinRows } from '../entityQueries/user.js'

const staff = {
  userId: 3,
  email: 'kevin@example.com',
  name: 'Kevin',
  type: 'warehousemiami',
  activo: 'Y',
  clientId: null,
  phone: null,
  mainAddress: null,
  nit: null,
}

const client = {
  ...staff,
  userId: 7,
  email: 'andrea@example.com',
  type: 'cliente',
  clientId: 'PN1042',
  phone: '55123456',
}

describe('userFromJoinRows', () => {
  it('returns null when the email is not in usuarios', () => {
    assert.equal(userFromJoinRows([]), null)
  })

  it('returns a staff user with no casillero', () => {
    assert.deepEqual(userFromJoinRows([staff]), staff)
  })

  it('returns the single client row', () => {
    assert.equal(userFromJoinRows([client]).clientId, 'PN1042')
  })

  it('rejects a user linked to more than one casillero', () => {
    assert.throws(
      () => userFromJoinRows([client, { ...client, clientId: 'PN2048' }]),
      AmbiguousClientError
    )
  })
})
