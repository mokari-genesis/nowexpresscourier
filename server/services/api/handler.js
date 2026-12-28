import * as util from 'libs/utils.js'
import { router } from './router.js'
import * as fn from 'libs/fn.js'
import { Logger } from 'libs/logger.js'
import { authenticate, AuthError } from 'libs/auth.js'

function logUser(user) {
  if (!user) return null
  return { userId: user.userId, role: user.role }
}

export const app = async (event, { authenticateUser = authenticate } = {}) => {
  try {
    const { authorization, ...request } = fn.parseEvent(event)

    const _routes = router()
    const route = fn.getRouteFromRequest({
      routes: fn.getRoutes(_routes),
      request,
    })

    if (!route) {
      return util.response(400, { message: 'Route not found.', request })
    }

    let user = null
    if (!route.public) {
      try {
        user = await authenticateUser(authorization)
      } catch (e) {
        if (!(e instanceof AuthError)) throw e
        Logger.info('auth rejected', { path: request.path, reason: e.message })
        return util.response(e.statusCode, null, e.message)
      }

      if (route.roles && !route.roles.includes(user.role)) {
        Logger.info('role rejected', { path: request.path, role: user.role })
        return util.response(403, null, 'This account cannot access this resource.')
      }
    }

    const params = fn.getParamsFromRequest(route, request)
    Logger.info('input', {
      path: request.path,
      method: request.httpMethod,
      user: logUser(user),
      params,
    })
    const rsp = await route.handler({ request: { ...request, user }, params })

    Logger.info('output', { status: rsp?.status, msg: rsp?.msg })
    return util.response(200, rsp, rsp?.msg || 'done')
  } catch (e) {
    Logger.unexpected(e, 'ERROR')
    return util.response(400, null, e.message || 'ERROR')
  }
}
