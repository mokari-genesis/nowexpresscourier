import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AuthError } from 'libs/auth.js'
import { app } from '../services/api/handler.js'
import { me } from '../services/api/users.js'
import reportsRoutes from '../services/api/routes/reports.js'

const event = ({ path, authorization } = {}) => ({
  httpMethod: 'GET',
  path,
  headers: authorization ? { Authorization: authorization } : {},
  queryStringParameters: null,
  body: null,
  requestContext: { identity: { sourceIp: '127.0.0.1' } },
})

const warehouseUser = {
  userId: 3,
  email: 'kevin@example.com',
  name: 'Kevin Morales',
  role: 'warehousemiami',
  clientId: null,
  phone: '555',
  mainAddress: 'Miami',
  nit: '123',
}

const clientUser = {
  ...warehouseUser,
  userId: 7,
  email: 'andrea@example.com',
  name: 'Andrea López',
  role: 'cliente',
  clientId: 'PN1042',
}

describe('reports routes', () => {
  it('requires a warehouse account for guide listing and export', () => {
    for (const route of reportsRoutes) {
      assert.equal(route.public, false)
      assert.deepEqual(route.roles, ['warehousemiami'])
    }
  })
})

describe('users.me', () => {
  it('maps the authenticated user and warehouse label', async () => {
    const warehouse = await me({ request: { user: warehouseUser } })
    assert.equal(warehouse.warehouse, 'Bodega Miami')
    assert.equal(warehouse.clientId, null)

    const client = await me({ request: { user: clientUser } })
    assert.equal(client.warehouse, null)
    assert.equal(client.clientId, 'PN1042')
    assert.equal(client.role, 'cliente')
  })
})

describe('handler auth', () => {
  it('lets the public health route through without a token', async () => {
    const response = await app(event({ path: '/api/health' }))
    assert.equal(response.statusCode, 200)
  })

  it('returns 401 when a private route has no token', async () => {
    const response = await app(event({ path: '/api/users/me' }), {
      authenticateUser: async () => {
        throw new AuthError(401, 'Missing authorization token.')
      },
    })
    assert.equal(response.statusCode, 401)
  })

  it('returns 403 when the account role is not allowed on the route', async () => {
    const response = await app(event({ path: '/api/reports/guides' }), {
      authenticateUser: async () => clientUser,
    })
    assert.equal(response.statusCode, 403)
  })

  it('does not log authorization, email, phone, address or nit', async () => {
    const lines = []
    const original = console.log
    console.log = (...args) => {
      lines.push(
        args.map(arg => (typeof arg === 'string' ? arg : JSON.stringify(arg))).join(' ')
      )
    }
    try {
      await app(
        event({
          path: '/api/users/me',
          authorization: 'Bearer secret-token',
        }),
        { authenticateUser: async () => warehouseUser }
      )
    } finally {
      console.log = original
    }

    const logged = lines.join('\n')
    assert.equal(logged.includes('secret-token'), false)
    assert.equal(logged.includes('kevin@example.com'), false)
    assert.equal(logged.includes('555'), false)
    assert.equal(logged.includes('Miami'), false)
    assert.equal(logged.includes('123'), false)
    assert.equal(logged.includes('"userId":3'), true)
  })
})
