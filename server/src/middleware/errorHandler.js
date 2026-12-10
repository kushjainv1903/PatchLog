// Express recognizes error middleware by its four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  const status = error.status >= 400 && error.status < 500 ? error.status : 500
  if (status === 500) console.error('Unexpected request error', error.name)
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : 'Invalid request',
  })
}
