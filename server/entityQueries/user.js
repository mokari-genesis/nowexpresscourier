import { fetchResult } from 'libs/db.js'

export class AmbiguousClientError extends Error {
  constructor() {
    super('This account is linked to more than one casillero.')
    this.code = 'AMBIGUOUS_CLIENT'
  }
}

/** Collapse the usuarios/clientes join. Staff have no client row. */
export function userFromJoinRows(rows) {
  if (!rows.length) return null

  const clientIds = [...new Set(rows.map(row => row.clientId).filter(Boolean))]
  if (clientIds.length > 1) throw new AmbiguousClientError()

  return rows.find(row => row.clientId) ?? rows[0]
}

const getUserRowsByEmail = fetchResult(async ({ email }, conn) =>
  conn.execute(
    `SELECT A.id AS user_id, A.name, A.email, A.type, A.activo,
              B.client_id, B.phone, B.main_address, B.nit
         FROM usuarios A
         LEFT JOIN clientes B ON B.id_usuario = A.id
        WHERE A.email = ?`,
    [email]
  )
)

/** Same join as the legacy `GET /users/profile`; `clientes` is empty for staff. */
export async function getUserByEmail({ email }) {
  return userFromJoinRows(await getUserRowsByEmail({ email }))
}

export default {
  getUserByEmail,
}
