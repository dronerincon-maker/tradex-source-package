export class OracleError extends Error {
  status: number
  code: string
  details?: unknown
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'OracleError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function asOracleError(error: unknown): OracleError {
  if (error instanceof OracleError) return error
  const message = error instanceof Error ? error.message : 'Unexpected error'
  return new OracleError(500, 'INTERNAL_ERROR', message)
}
