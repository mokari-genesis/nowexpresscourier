/**
 * `EXPO_PUBLIC_*` values are inlined when the bundle is built (dev server or
 * `eas update`), so changing them requires restarting Metro or republishing.
 */
const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')

export const config = {
  /** `cognito` signs in against the shared "prime" pool; `mock` uses the demo accounts. */
  authMode: process.env.EXPO_PUBLIC_AUTH_MODE === 'cognito' ? 'cognito' : 'mock',
  /** Base URL of `server/services/api`, including the stage, e.g. https://…/dev */
  apiUrl,
  cognito: {
    region: 'us-east-1',
    userPoolId: 'us-east-1_DTPqTFeuB',
    /** primeMobile app client: no secret, USER_PASSWORD_AUTH + refresh tokens. */
    clientId: '2mn86ckfngvac50657j7b06r0f',
  },
} as const
