import {
  env,
  isSerpApiConfigured,
} from '../config/env.js'

import {
  serpApiResponseSchema,
  serpApiShoppingItemSchema,
  type SerpApiShoppingItem,
} from '../schemas/serpapi-response.schema.js'

export type SerpApiSearchStatus =
  | 'SUCCESS'
  | 'NO_RESULTS'
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UNAVAILABLE'
  | 'ERROR'

export interface SerpApiSearchResult {
  status: SerpApiSearchStatus
  items: SerpApiShoppingItem[]
  retrievedAt: string
  searchId: string | null
  message: string | null
  warnings: string[]
}

const SERPAPI_ENDPOINT =
  'https://serpapi.com/search.json'

const REQUEST_TIMEOUT_MS = 15000

export async function searchGoogleShopping(
  query: string,
  signal?: AbortSignal
): Promise<SerpApiSearchResult> {

  const createResult = (
    status: SerpApiSearchStatus,
    message: string | null = null,
    items: SerpApiShoppingItem[] = [],
    warnings: string[] = [],
    searchId: string | null = null
  ): SerpApiSearchResult => ({
    status,
    items,
    retrievedAt: new Date().toISOString(),
    searchId,
    message,
    warnings,
  })

  if (!isSerpApiConfigured) {
    return createResult(
      'NOT_CONFIGURED',
      'SerpApi API key is not configured.'
    )
  }

  const normalizedQuery = query.trim()

  if (
    normalizedQuery.length < 2 ||
    normalizedQuery.length > 500
  ) {
    return createResult(
      'ERROR',
      'Invalid product search query.'
    )
  }

  const params = new URLSearchParams({
    engine: 'google_shopping',
    q: normalizedQuery,
    gl: 'in',
    hl: 'en',
    google_domain: 'google.co.in',
    device: 'desktop',
    no_cache: 'false',
    api_key: env.SERPAPI_API_KEY,
  })

  const timeoutSignal = AbortSignal.timeout(
    REQUEST_TIMEOUT_MS
  )

  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal

  try {
    const response = await fetch(
      `${SERPAPI_ENDPOINT}?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: requestSignal,
        redirect: 'error',
      }
    )

    if (response.status === 429) {
      return createResult(
        'RATE_LIMITED',
        'SerpApi search quota or rate limit reached.'
      )
    }

    if (
      response.status === 401 ||
      response.status === 403
    ) {
      return createResult(
        'ERROR',
        'SerpApi authentication failed.'
      )
    }

    if (response.status >= 500) {
      return createResult(
        'UNAVAILABLE',
        'SerpApi is temporarily unavailable.'
      )
    }

    if (!response.ok) {
      return createResult(
        'ERROR',
        `SerpApi returned HTTP ${response.status}.`
      )
    }

    const rawData: unknown = await response.json()

    const validation =
      serpApiResponseSchema.safeParse(rawData)

    if (!validation.success) {
      return createResult(
        'ERROR',
        'Invalid SerpApi response structure.'
      )
    }

    const data = validation.data

    const searchId =
      data.search_metadata?.id ?? null

    const searchStatus =
      data.search_metadata?.status

    if (searchStatus !== 'Success') {
      return createResult(
        'ERROR',
        'SerpApi search did not complete successfully.'
      )
    }

    if (data.shopping_results.length === 0) {
      return createResult(
        'NO_RESULTS',
        'No shopping results found.',
        [],
        [],
        searchId
      )
    }

    if (data.error) {
      return createResult(
        'ERROR',
        'SerpApi reported a search error.'
      )
    }

    const validItems: SerpApiShoppingItem[] = []
    const warnings: string[] = []

    let invalidCount = 0

    for (const rawItem of data.shopping_results) {
      const itemValidation =
        serpApiShoppingItemSchema.safeParse(rawItem)

      if (!itemValidation.success) {
        invalidCount++
        continue
      }

      validItems.push(itemValidation.data)
    }

    if (invalidCount > 0) {
      warnings.push(
        `${invalidCount} invalid shopping listings skipped.`
      )
    }

    if (validItems.length === 0) {
      return createResult(
        'ERROR',
        'No valid shopping listings received.',
        [],
        warnings,
        searchId
      )
    }

    return createResult(
      'SUCCESS',
      null,
      validItems,
      warnings,
      searchId
    )

  } catch {
    if (requestSignal.aborted) {
      return createResult(
        'TIMEOUT',
        'SerpApi request timed out or was cancelled.'
      )
    }

    return createResult(
      'ERROR',
      'Unable to retrieve shopping results.'
    )
  }
}