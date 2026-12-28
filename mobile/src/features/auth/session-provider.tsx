import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { ApiError, apiRequest } from '@/shared/api/client'
import { config } from '@/shared/config'

import {
  endSession,
  onSessionExpired,
  restoreSession,
  SessionExpiredError,
  startSession,
} from './auth-session'
import { CognitoAuthError, signInWithPassword } from './cognito'
import { roleFromProfile, type UserRole } from './roles'

export type { UserRole } from './roles'

export interface SessionUser {
  name: string
  email: string
  role: UserRole
  /** Warehouse name for staff, e.g. "Bodega Miami". */
  warehouse: string | null
  /** Casillero for clients, e.g. "PN1042". */
  clientId: string | null
}

interface SessionContextValue {
  user: SessionUser | null
  /** True while a saved session is being restored at launch. */
  restoring: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

interface MockAccount {
  password: string
  name: string
  profile: string
  warehouse?: string
  clientId?: string
}

/** Demo accounts used while `EXPO_PUBLIC_AUTH_MODE` is not `cognito`. */
const mockAccounts: Record<string, MockAccount> = {
  'kevin.morales@primenowexpress.com': {
    password: 'bodega2026',
    name: 'Kevin Morales',
    profile: 'warehousemiami',
    warehouse: 'Bodega Miami',
  },
  'andrea.lopez@gmail.com': {
    password: 'cliente2026',
    name: 'Andrea López',
    profile: 'cliente',
    clientId: 'PN1042',
  },
  'laura.mejia@primenowexpress.com': {
    password: 'admin2026',
    name: 'Laura Mejía',
    profile: 'admin',
  },
}

const NO_ACCESS = 'Tu cuenta no tiene acceso a esta aplicación.'
const NO_CASILLERO =
  'Tu cuenta no tiene un casillero asignado. Contacta a Prime Now Express.'

async function mockSignIn(email: string, password: string): Promise<SessionUser> {
  await wait(750)
  const account = mockAccounts[email.toLowerCase()]
  if (!account || account.password !== password) {
    throw new Error('Correo o contraseña incorrectos.')
  }
  const role = roleFromProfile(account.profile)
  if (!role) throw new Error(NO_ACCESS)
  return {
    name: account.name,
    email: email.toLowerCase(),
    role,
    warehouse: role === 'warehouse' ? (account.warehouse ?? null) : null,
    clientId: role === 'client' ? (account.clientId ?? null) : null,
  }
}

interface MeResponse {
  name: string | null
  email: string
  role: string
  clientId: string | null
  warehouse: string | null
}

/** The role comes from `usuarios.type` via the API, never from the token. */
async function loadSessionUser(): Promise<SessionUser> {
  const me = await apiRequest<MeResponse>('users/me')
  const role = roleFromProfile(me.role)
  if (!role) throw new Error(NO_ACCESS)
  if (role === 'client' && !me.clientId) {
    throw new Error(NO_CASILLERO)
  }
  return {
    name: me.name?.trim() || me.email,
    email: me.email,
    role,
    warehouse: role === 'warehouse' ? me.warehouse : null,
    clientId: role === 'client' ? me.clientId : null,
  }
}

async function cognitoSignIn(email: string, password: string) {
  await startSession(await signInWithPassword(email, password))
  try {
    return await loadSessionUser()
  } catch (error) {
    if (isRejectedSession(error)) await endSession({ revoke: true })
    throw error
  }
}

const isRejectedSession = (error: unknown) =>
  error instanceof SessionExpiredError ||
  (error instanceof CognitoAuthError && error.code !== 'Network') ||
  (error instanceof ApiError && (error.status === 401 || error.status === 403)) ||
  (error instanceof Error &&
    (error.message === NO_ACCESS || error.message === NO_CASILLERO))

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [restoring, setRestoring] = useState(config.authMode === 'cognito')

  useEffect(() => {
    if (config.authMode !== 'cognito') return
    let active = true

    const restore = async () => {
      try {
        if (await restoreSession()) {
          const restored = await loadSessionUser()
          if (active) setUser(restored)
        }
      } catch (error) {
        // Offline at launch keeps the saved tokens for the next attempt.
        if (isRejectedSession(error)) await endSession({ revoke: false })
      } finally {
        if (active) setRestoring(false)
      }
    }
    restore()

    const unsubscribe = onSessionExpired(() => setUser(null))
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const value: SessionContextValue = {
    user,
    restoring,
    signIn: async (email, password) => {
      const trimmed = email.trim()
      if (!trimmed || !password) throw new Error('Ingresa tu correo y contraseña.')
      setUser(
        config.authMode === 'cognito'
          ? await cognitoSignIn(trimmed, password)
          : await mockSignIn(trimmed, password)
      )
    },
    signOut: () => {
      setUser(null)
      if (config.authMode === 'cognito') void endSession({ revoke: true })
    },
  }

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside SessionProvider')
  return context
}

export function useClientSession() {
  const { user } = useSession()
  if (!user || user.role !== 'client' || !user.clientId) {
    throw new Error('useClientSession requires a signed-in client')
  }
  return { ...user, clientId: user.clientId }
}
