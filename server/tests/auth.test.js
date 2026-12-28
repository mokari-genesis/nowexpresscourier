import assert from 'node:assert/strict'
import { generateKeyPairSync, createSign } from 'node:crypto'
import { describe, it } from 'node:test'
import { FetchError } from 'aws-jwt-verify/error'
import { authenticate, AuthError, bearerToken, createIdTokenVerifier } from '../libs/auth.js'

const POOL_ID = 'us-east-1_TESTPOOL1'
const ISSUER = `https://cognito-idp.us-east-1.amazonaws.com/${POOL_ID}`
const WEB_CLIENT = 'webclient000000000000000000'
const MOBILE_CLIENT = 'mobileclient000000000000000'

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const jwk = {
  ...publicKey.export({ format: 'jwk' }),
  kid: 'test-key',
  alg: 'RS256',
  use: 'sig',
}

const base64url = value => Buffer.from(JSON.stringify(value)).toString('base64url')

function signToken(overrides = {}) {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'RS256', kid: 'test-key' }
  const payload = {
    sub: 'b1e2c3d4',
    iss: ISSUER,
    aud: MOBILE_CLIENT,
    token_use: 'id',
    email: 'Cliente@Example.com',
    profile: 'admin',
    iat: now,
    exp: now + 3600,
    ...overrides,
  }
  const unsigned = `${base64url(header)}.${base64url(payload)}`
  const signature = createSign('RSA-SHA256')
    .update(unsigned)
    .sign(privateKey, 'base64url')
  return `${unsigned}.${signature}`
}

const verifier = createIdTokenVerifier({
  userPoolId: POOL_ID,
  clientIds: `${WEB_CLIENT}, ${MOBILE_CLIENT}`,
})
verifier.cacheJwks({ keys: [jwk] })
const verify = token => verifier.verify(token)

const activeClient = {
  userId: 7,
  email: 'cliente@example.com',
  name: 'Andrea López',
  type: 'cliente',
  activo: 'Y',
  clientId: 'PN1042',
  phone: '55123456',
  mainAddress: 'Zona 10',
  nit: null,
}

const rejectsWith = (promise, statusCode) =>
  assert.rejects(
    promise,
    error => error instanceof AuthError && error.statusCode === statusCode
  )

describe('bearerToken', () => {
  it('accepts raw tokens and Bearer-prefixed tokens', () => {
    assert.equal(bearerToken('abc.def.ghi'), 'abc.def.ghi')
    assert.equal(bearerToken('Bearer abc.def.ghi'), 'abc.def.ghi')
    assert.equal(bearerToken('bearer   abc'), 'abc')
  })

  it('returns null when there is no token', () => {
    assert.equal(bearerToken(undefined), null)
    assert.equal(bearerToken('Bearer '), null)
  })
})

describe('authenticate', () => {
  it('returns the database user for a valid ID token from either app client', async () => {
    const findUser = async ({ email }) => {
      assert.equal(email, 'cliente@example.com')
      return activeClient
    }
    for (const aud of [WEB_CLIENT, MOBILE_CLIENT]) {
      const user = await authenticate(`Bearer ${signToken({ aud })}`, {
        verify,
        findUser,
      })
      assert.equal(user.userId, 7)
      assert.equal(user.clientId, 'PN1042')
    }
  })

  it('takes the role from usuarios.type, not from the token profile attribute', async () => {
    const user = await authenticate(signToken({ profile: 'admin' }), {
      verify,
      findUser: async () => activeClient,
    })
    assert.equal(user.role, 'cliente')
  })

  it('rejects a missing token with 401', async () => {
    await rejectsWith(
      authenticate(undefined, { verify, findUser: async () => activeClient }),
      401
    )
  })

  it('rejects tokens from another app client, expired tokens and access tokens with 401', async () => {
    const now = Math.floor(Date.now() / 1000)
    const findUser = async () => activeClient
    const bad = [
      signToken({ aud: 'otherclient0000000000000000' }),
      signToken({ iat: now - 7200, exp: now - 3600 }),
      signToken({ token_use: 'access', aud: undefined, client_id: MOBILE_CLIENT }),
      signToken({
        iss: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_OTHERPOOL',
      }),
      `${signToken().slice(0, -4)}AAAA`,
    ]
    for (const token of bad) {
      await rejectsWith(authenticate(token, { verify, findUser }), 401)
    }
  })

  it('rejects users that are missing or inactive in usuarios with 403', async () => {
    await rejectsWith(
      authenticate(signToken(), { verify, findUser: async () => null }),
      403
    )
    await rejectsWith(
      authenticate(signToken(), {
        verify,
        findUser: async () => ({ ...activeClient, activo: 'N' }),
      }),
      403
    )
  })

  it('returns 503 when the verifier cannot reach Cognito', async () => {
    await rejectsWith(
      authenticate(signToken(), {
        verify: async () => {
          throw new FetchError('https://cognito-idp.us-east-1.amazonaws.com', 'offline')
        },
        findUser: async () => activeClient,
      }),
      503
    )
  })

  it('rejects an account linked to more than one casillero with 403', async () => {
    const error = new Error('This account is linked to more than one casillero.')
    error.code = 'AMBIGUOUS_CLIENT'
    await rejectsWith(
      authenticate(signToken(), {
        verify,
        findUser: async () => {
          throw error
        },
      }),
      403
    )
  })
})
