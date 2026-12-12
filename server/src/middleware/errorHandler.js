// Express recognizes error middleware by its four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.code === 'INVALID_ISSUE_ID') return res.status(400).json({ error: 'Invalid issue ID' })
  if (error.name === 'ValidationError') {
    return res.status(400).json({ error: 'Invalid issue fields: ' + Object.keys(error.errors).join(', ') })
  }
  if (error.code === 'UNKNOWN_STATUS') return res.status(400).json({ error: 'Unknown issue status' })
  if (error.code === 'INVALID_TRANSITION') return res.status(409).json({ error: error.message })
  const status = error.status >= 400 && error.status < 500 ? error.status : 500
  if (status === 500) console.error('Unexpected request error', error.name)
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : error.publicMessage || 'Invalid request',
  })
}
