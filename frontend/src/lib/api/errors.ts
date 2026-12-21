export type ApiErrorKind =
  | 'http'
  | 'network'
  | 'invalid-response'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null
  readonly details: unknown

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null = null,
    details: unknown = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.details = details
  }
}
