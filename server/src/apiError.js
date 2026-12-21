class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof ApiError) {
    const { status, code, message, details } = error
    return res.status(status).json({ error: { code, message, details } })
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(400).json({ error: { code: 'INVALID_BODY', message: 'Invalid request.' } })
  }
  console.error('Request failed', error.code || error.name)
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error.' } })
}

module.exports = { ApiError, handleError }
