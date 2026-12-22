export type UserRole = 'warehouse' | 'client'

/**
 * Cognito groups (`cognito:groups` claim of the ID token) allowed to use the app.
 * Users without any of these groups are rejected at sign-in.
 * Placeholder names until the final list from the user pool is confirmed.
 */
export const allowedGroups: Record<string, UserRole> = {
  warehouse: 'warehouse',
  warehousemiami: 'warehouse',
  cliente: 'client',
}

/** Warehouse wins when a user belongs to both kinds of groups. */
export function roleFromGroups(groups: readonly string[]): UserRole | null {
  const roles = groups.map(group => allowedGroups[group.toLowerCase()]).filter(Boolean)
  if (roles.includes('warehouse')) return 'warehouse'
  if (roles.includes('client')) return 'client'
  return null
}
