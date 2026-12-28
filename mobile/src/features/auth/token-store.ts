import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

import type { CognitoTokens } from './cognito'

/** Stored as separate keys: Android warns about SecureStore values over 2 KB. */
const KEYS = {
  idToken: 'auth.idToken',
  refreshToken: 'auth.refreshToken',
  idTokenExpiresAt: 'auth.idTokenExpiresAt',
} as const

/**
 * expo-secure-store has no web implementation. The web build is only for
 * development, so tokens stay in sessionStorage and disappear with the tab.
 */
const storage =
  Platform.OS === 'web'
    ? {
        get: async (key: string) => {
          globalThis.localStorage?.removeItem(key)
          return globalThis.sessionStorage?.getItem(key) ?? null
        },
        set: async (key: string, value: string) => {
          globalThis.localStorage?.removeItem(key)
          globalThis.sessionStorage?.setItem(key, value)
        },
        remove: async (key: string) => {
          globalThis.localStorage?.removeItem(key)
          globalThis.sessionStorage?.removeItem(key)
        },
      }
    : {
        get: (key: string) => SecureStore.getItemAsync(key),
        set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
        remove: (key: string) => SecureStore.deleteItemAsync(key),
      }

export async function saveTokens(tokens: CognitoTokens) {
  await Promise.all([
    storage.set(KEYS.idToken, tokens.idToken),
    storage.set(KEYS.refreshToken, tokens.refreshToken),
    storage.set(KEYS.idTokenExpiresAt, String(tokens.idTokenExpiresAt)),
  ])
}

export async function loadTokens(): Promise<CognitoTokens | null> {
  const [idToken, refreshToken, expiresAt] = await Promise.all([
    storage.get(KEYS.idToken),
    storage.get(KEYS.refreshToken),
    storage.get(KEYS.idTokenExpiresAt),
  ])
  if (!idToken || !refreshToken) return null
  return { idToken, refreshToken, idTokenExpiresAt: Number(expiresAt) || 0 }
}

export async function clearTokens() {
  await Promise.all(Object.values(KEYS).map(key => storage.remove(key)))
}
