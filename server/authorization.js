const roles = ['DISPATCHER', 'TECHNICIAN'];

function respondError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function authorize(firebase, allowedRoles = roles) {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1];
    if (!token) {
      return respondError(res, 401, 'UNAUTHENTICATED', 'A Firebase ID token is required.');
    }

    const { auth, db } = firebase();
    let identity;
    try {
      identity = await auth.verifyIdToken(token);
    } catch (error) {
      if (['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired'].includes(error.code)) {
        return respondError(res, 401, 'UNAUTHENTICATED', 'The Firebase ID token is invalid or expired.');
      }
      throw error;
    }

    const profile = await db.doc(`users/${identity.uid}`).get();
    if (profile.data()?.isActive !== true) {
      return respondError(res, 403, 'ACCOUNT_INACTIVE', 'The account is inactive.');
    }
    if (!roles.includes(identity.role) || !allowedRoles.includes(identity.role)) {
      return respondError(res, 403, 'FORBIDDEN_ROLE', 'This role cannot perform the action.');
    }

    req.identity = { uid: identity.uid, role: identity.role };
    return next();
  };
}

module.exports = { authorize, respondError, roles };
