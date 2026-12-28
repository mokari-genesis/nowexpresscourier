import { config } from '@/shared/config'

/**
 * Minimal client for the Cognito user pool API. USER_PASSWORD_AUTH is a plain
 * HTTPS call (no SRP math or native modules), so it works in Expo Go, and it is
 * the flow the pool's UserMigration trigger requires for not-yet-migrated users.
 */

export interface CognitoTokens {
  idToken: string
  refreshToken: string
  /** Epoch milliseconds when the ID token expires. */
  idTokenExpiresAt: number
}

export class CognitoAuthError extends Error {
  constructor(
    message: string,
    readonly code: string
  ) {
    super(message)
  }
}

const endpoint = `https://cognito-idp.${config.cognito.region}.amazonaws.com/`

async function call<T>(action: string, body: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new CognitoAuthError(
      'No pudimos conectar. Revisa tu conexión a internet.',
      'Network'
    )
  }

  const json = await response.json().catch(() => ({}))
  if (!response.ok) {
    const code =
      String(json.__type ?? 'Unknown')
        .split('#')
        .pop() ?? 'Unknown'
    throw new CognitoAuthError(friendlyMessage(code, String(json.message ?? '')), code)
  }
  return json as T
}

function friendlyMessage(code: string, message: string) {
  switch (code) {
    case 'NotAuthorizedException':
      return /attempts exceeded/i.test(message)
        ? 'Demasiados intentos fallidos. Espera unos minutos e intenta de nuevo.'
        : 'Correo o contraseña incorrectos.'
    case 'UserNotFoundException':
    case 'UserLambdaValidationException':
      return 'Correo o contraseña incorrectos.'
    case 'UserNotConfirmedException':
      return 'Tu cuenta aún no está confirmada. Confírmala desde el portal web.'
    case 'PasswordResetRequiredException':
      return 'Debes restablecer tu contraseña desde el portal web.'
    case 'TooManyRequestsException':
    case 'LimitExceededException':
      return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.'
    default:
      return 'No pudimos iniciar sesión. Intenta de nuevo.'
  }
}

interface AuthResponse {
  ChallengeName?: string
  AuthenticationResult?: {
    IdToken: string
    RefreshToken?: string
    ExpiresIn: number
  }
}

function tokensFrom(result: AuthResponse, previousRefreshToken?: string): CognitoTokens {
  if (result.ChallengeName === 'NEW_PASSWORD_REQUIRED') {
    throw new CognitoAuthError(
      'Debes cambiar tu contraseña temporal desde el portal web antes de entrar.',
      'NewPasswordRequired'
    )
  }
  const auth = result.AuthenticationResult
  const refreshToken = auth?.RefreshToken ?? previousRefreshToken
  if (!auth?.IdToken || !refreshToken) {
    throw new CognitoAuthError(
      'No pudimos iniciar sesión. Intenta de nuevo.',
      'Unexpected'
    )
  }
  return {
    idToken: auth.IdToken,
    refreshToken,
    idTokenExpiresAt: Date.now() + auth.ExpiresIn * 1000,
  }
}

export async function signInWithPassword(email: string, password: string) {
  const result = await call<AuthResponse>('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH',
    ClientId: config.cognito.clientId,
    AuthParameters: { USERNAME: email, PASSWORD: password },
  })
  return tokensFrom(result)
}

/** Cognito returns a new ID token but keeps the same refresh token. */
export async function refreshSession(refreshToken: string) {
  const result = await call<AuthResponse>('InitiateAuth', {
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    ClientId: config.cognito.clientId,
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  })
  return tokensFrom(result, refreshToken)
}

/** Invalidates the refresh token (and the tokens it issued) on sign-out. */
export async function revokeRefreshToken(refreshToken: string) {
  await call('RevokeToken', { Token: refreshToken, ClientId: config.cognito.clientId })
}
