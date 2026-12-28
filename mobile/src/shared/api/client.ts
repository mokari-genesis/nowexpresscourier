import { expireSession, getValidIdToken } from '@/features/auth/auth-session'
import { config } from '@/shared/config'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

interface Envelope<T> {
  data: T
  msg: string
  status: 'SUCCESS' | 'FAILURE'
}

/** Calls `server/services/api`, which wraps every response as `{ data, msg, status }`. */
export async function apiRequest<T>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  if (!config.apiUrl) {
    throw new ApiError(0, 'Falta configurar la URL del servidor (EXPO_PUBLIC_API_URL).')
  }
  const token = await getValidIdToken()

  let response: Response
  try {
    response = await fetch(`${config.apiUrl}/api/${path.replace(/^\/+/, '')}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'No pudimos conectar con el servidor. Revisa tu conexión.')
  }

  const json = (await response.json().catch(() => null)) as Envelope<T> | null
  if (response.status === 401) {
    expireSession()
    throw new ApiError(401, 'Tu sesión expiró. Vuelve a iniciar sesión.')
  }
  if (!response.ok || json?.status !== 'SUCCESS') {
    throw new ApiError(response.status, json?.msg || 'Ocurrió un error en el servidor.')
  }
  return json.data
}
