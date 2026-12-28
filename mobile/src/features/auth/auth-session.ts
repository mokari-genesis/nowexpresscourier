import {
  CognitoAuthError,
  refreshSession,
  revokeRefreshToken,
  type CognitoTokens,
} from './cognito'
import { clearTokens, loadTokens, saveTokens } from './token-store'

/** Renew the ID token a minute before it expires so requests never race the expiry. */
const REFRESH_MARGIN_MS = 60_000

let tokens: CognitoTokens | null = null
let sessionId = 0
let refreshing: Promise<CognitoTokens> | null = null
const expiredListeners = new Set<() => void>()

export class SessionExpiredError extends Error {
  constructor() {
    super('Tu sesión expiró. Vuelve a iniciar sesión.')
  }
}

export async function startSession(next: CognitoTokens) {
  sessionId += 1
  tokens = next
  await saveTokens(next)
}

/** Loads tokens saved by a previous launch; returns false when there are none. */
export async function restoreSession() {
  const loaded = await loadTokens()
  if (!loaded) {
    tokens = null
    return false
  }
  sessionId += 1
  tokens = loaded
  return true
}

export async function endSession({ revoke }: { revoke: boolean }) {
  sessionId += 1
  const current = tokens
  tokens = null
  refreshing = null
  await clearTokens()
  if (revoke && current) {
    revokeRefreshToken(current.refreshToken).catch(() => {})
  }
}

/** Ends the session after the API or Cognito rejected it, and tells the UI to sign out. */
export function expireSession() {
  void endSession({ revoke: false })
  expiredListeners.forEach(listener => listener())
}

export function onSessionExpired(listener: () => void) {
  expiredListeners.add(listener)
  return () => {
    expiredListeners.delete(listener)
  }
}

export async function getValidIdToken() {
  const current = tokens
  if (!current) throw new SessionExpiredError()
  if (current.idTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS) return current.idToken

  const refreshSessionId = sessionId
  refreshing ??= refreshSession(current.refreshToken)
    .then(async next => {
      if (refreshSessionId !== sessionId) return next
      tokens = next
      await saveTokens(next)
      if (refreshSessionId !== sessionId) {
        if (tokens === next) {
          tokens = null
          await clearTokens()
        }
      }
      return next
    })
    .finally(() => {
      refreshing = null
    })

  try {
    const next = await refreshing
    if (refreshSessionId !== sessionId || !tokens) throw new SessionExpiredError()
    return next.idToken
  } catch (error) {
    if (error instanceof SessionExpiredError) throw error
    if (error instanceof CognitoAuthError && error.code !== 'Network') {
      expireSession()
      throw new SessionExpiredError()
    }
    throw error
  }
}
