import { CognitoJwtVerifier } from 'aws-jwt-verify'
import {
  CognitoJwtInvalidClientIdError,
  CognitoJwtInvalidTokenUseError,
  FailedAssertionError,
  JwtInvalidClaimError,
  JwtInvalidSignatureAlgorithmError,
  JwtInvalidSignatureError,
  JwtParseError,
  JwtWithoutValidKidError,
  KidNotFoundInJwksError,
  ParameterValidationError,
} from 'aws-jwt-verify/error'
import user, { AmbiguousClientError } from 'entityQueries/user.js'

export class AuthError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.statusCode = statusCode
  }
}

export function createIdTokenVerifier({ userPoolId, clientIds }) {
  const clientId = (clientIds ?? '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean)
  if (!userPoolId || clientId.length === 0) {
    throw new Error('COGNITO_USER_POOL_ID and COGNITO_CLIENT_IDS must be set')
  }
  return CognitoJwtVerifier.create({ userPoolId, tokenUse: 'id', clientId })
}

let verifier = null

function cognitoVerifier() {
  verifier ??= createIdTokenVerifier({
    userPoolId: process.env.COGNITO_USER_POOL_ID,
    clientIds: process.env.COGNITO_CLIENT_IDS,
  })
  return verifier
}

/** prime-web sends the raw ID token; other clients may prefix it with "Bearer ". */
export function bearerToken(authorization) {
  if (typeof authorization !== 'string') return null
  const token = authorization.replace(/^Bearer\s+/i, '').trim()
  return token || null
}

/** Token defects are 401. JWKS fetch and other verifier outages are not. */
export function isInvalidTokenError(error) {
  return (
    error instanceof JwtParseError ||
    error instanceof JwtInvalidSignatureError ||
    error instanceof JwtInvalidSignatureAlgorithmError ||
    error instanceof JwtInvalidClaimError ||
    error instanceof FailedAssertionError ||
    error instanceof JwtWithoutValidKidError ||
    error instanceof KidNotFoundInJwksError ||
    error instanceof CognitoJwtInvalidTokenUseError ||
    error instanceof CognitoJwtInvalidClientIdError ||
    error instanceof ParameterValidationError
  )
}

/**
 * Verifies a Cognito ID token and loads the user it belongs to.
 * The role comes from `usuarios.type`, not from the token's `profile` attribute,
 * because the primeWeb app client lets users write their own attributes.
 */
export async function authenticate(
  authorization,
  {
    verify = token => cognitoVerifier().verify(token),
    findUser = user.getUserByEmail,
  } = {}
) {
  const token = bearerToken(authorization)
  if (!token) throw new AuthError(401, 'Missing authorization token.')

  let claims
  try {
    claims = await verify(token)
  } catch (error) {
    if (isInvalidTokenError(error)) {
      throw new AuthError(401, 'Invalid or expired authorization token.')
    }
    throw new AuthError(503, 'Authentication is temporarily unavailable.')
  }

  const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : ''
  if (!email) throw new AuthError(401, 'Invalid or expired authorization token.')

  let record
  try {
    record = await findUser({ email })
  } catch (error) {
    if (error instanceof AmbiguousClientError || error?.code === 'AMBIGUOUS_CLIENT') {
      throw new AuthError(403, 'This account is linked to more than one casillero.')
    }
    throw error
  }

  if (!record || record.activo !== 'Y') {
    throw new AuthError(403, 'This account is not active.')
  }

  return {
    sub: claims.sub,
    userId: record.userId,
    email: record.email,
    name: record.name,
    role: record.type,
    clientId: record.clientId ?? null,
    phone: record.phone ?? null,
    mainAddress: record.mainAddress ?? null,
    nit: record.nit ?? null,
  }
}
