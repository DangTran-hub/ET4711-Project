const { ApiError } = require('../apiError')

function requireRole(auth, ...roles) {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get('authorization') || '')?.[1]
    if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Missing token.')
    let claims
    try {
      claims = await auth.verifyIdToken(token, true)
    } catch (error) {
      if (error.code === 'auth/user-disabled') {
        throw new ApiError(403, 'ACCOUNT_INACTIVE', 'Inactive account.')
      }
      if (!['auth/argument-error', 'auth/id-token-expired', 'auth/id-token-revoked',
        'auth/invalid-id-token', 'auth/user-not-found'].includes(error.code)) throw error
      throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid token.')
    }
    if (!roles.includes(claims.role)) {
      throw new ApiError(403, 'FORBIDDEN_ROLE', 'Insufficient permissions.')
    }
    req.actorUid = claims.uid
    next()
  }
}

module.exports = { requireDispatcher: auth => requireRole(auth, 'DISPATCHER'), requireRole }
