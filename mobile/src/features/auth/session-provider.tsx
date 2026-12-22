import { createContext, useContext, useState, type ReactNode } from 'react'

import { roleFromGroups, type UserRole } from './cognito-groups'

export type { UserRole } from './cognito-groups'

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
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

interface MockCognitoUser {
  password: string
  name: string
  groups: string[]
  warehouse?: string
  clientId?: string
}

/** Stand-in for the Cognito user pool until Amplify Auth is wired. */
const mockUserPool: Record<string, MockCognitoUser> = {
  'kevin.morales@primenowexpress.com': {
    password: 'bodega2026',
    name: 'Kevin Morales',
    groups: ['warehousemiami'],
    warehouse: 'Bodega Miami',
  },
  'andrea.lopez@gmail.com': {
    password: 'cliente2026',
    name: 'Andrea López',
    groups: ['cliente'],
    clientId: 'PN1042',
  },
  'laura.mejia@primenowexpress.com': {
    password: 'admin2026',
    name: 'Laura Mejía',
    groups: ['admin'],
  },
}

async function mockSignIn(email: string, password: string): Promise<SessionUser> {
  await wait(750)
  const normalized = email.trim().toLowerCase()
  if (!normalized || !password) {
    throw new Error('Ingresa tu correo y contraseña.')
  }
  const account = mockUserPool[normalized]
  if (!account || account.password !== password) {
    throw new Error('Correo o contraseña incorrectos.')
  }
  const role = roleFromGroups(account.groups)
  if (!role) {
    throw new Error('Tu cuenta no tiene acceso a esta aplicación.')
  }
  return {
    name: account.name,
    email: normalized,
    role,
    warehouse: role === 'warehouse' ? (account.warehouse ?? null) : null,
    clientId: role === 'client' ? (account.clientId ?? null) : null,
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)

  const value: SessionContextValue = {
    user,
    signIn: async (email, password) => setUser(await mockSignIn(email, password)),
    signOut: () => setUser(null),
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
