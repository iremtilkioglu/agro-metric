import type { ApiEndpoints } from '../../types/api.generated'
import { ApiError } from './errors'

export type ApiPath = Extract<keyof ApiEndpoints, `/api/${string}`>

export type ApiQuery<P extends ApiPath> =
  ApiEndpoints[P]['query']

export type ApiResponse<P extends ApiPath> =
  ApiEndpoints[P]['response']

interface RequestOptions {
  signal?: AbortSignal
}

function buildUrl(
  path: ApiPath,
  query: object,
): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue
    }

    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    ) {
      throw new TypeError(`Unsupported query parameter: ${key}`)
    }

    params.set(key, String(value))
  }

  const search = params.toString()

  return search ? `${path}?${search}` : path
}

export async function apiGet<P extends ApiPath>(
  path: P,
  query: ApiQuery<P>,
  options: RequestOptions = {},
): Promise<ApiResponse<P>> {
  const url = buildUrl(path, query)

  let response: Response

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: options.signal,
    })
  } catch (error) {
    if (options.signal?.aborted) {
      throw error
    }

    throw new ApiError(
      'Unable to connect to the API.',
      'network',
      null,
      error,
    )
  }

  if (!response.ok) {
    const details: unknown = await response
      .json()
      .catch(() => null)

    throw new ApiError(
      `API request failed with status ${response.status}.`,
      'http',
      response.status,
      details,
    )
  }

  try {
    return (await response.json()) as ApiResponse<P>
  } catch (error) {
    if (options.signal?.aborted) {
      throw error
    }

    throw new ApiError(
      'The API returned an invalid JSON response.',
      'invalid-response',
      response.status,
      error,
    )
  }
}
