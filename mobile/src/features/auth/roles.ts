export type UserRole = 'warehouse' | 'client'

/**
 * `usuarios.type` values (mirrored in the Cognito `profile` attribute) allowed
 * to use the app. Everyone else is rejected at sign-in.
 */
export const allowedProfiles: Record<string, UserRole> = {
  warehousemiami: 'warehouse',
  cliente: 'client',
}

export function roleFromProfile(profile: string | null | undefined): UserRole | null {
  return allowedProfiles[profile?.trim().toLowerCase() ?? ''] ?? null
}
