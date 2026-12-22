import {
  discoveryRequestSchema,
} from '../schemas/discovery-request.schema.js'

import type {
  DiscoveryResponse,
} from '../schemas/discovery-response.schema.js'

import {
  normalizeSearchQuery,
} from './query-normalizer.js'

import {
  discoverProducts,
} from './discovery-engine.js'

import {
  searchCache,
  createSearchCacheKey,
} from './search-cache.js'

export type DiscoveryCacheStatus =
  | 'HIT'
  | 'MISS'
  | 'COALESCED'

export interface CachedDiscoveryResult {

  data: DiscoveryResponse

  cacheStatus: DiscoveryCacheStatus

  responseTimeMs: number
}

const pendingSearches =
  new Map<string, Promise<DiscoveryResponse>>()

export async function discoverProductsCached(
  input: unknown
): Promise<CachedDiscoveryResult> {

  const startedAt = Date.now()

  const request =
    discoveryRequestSchema.parse(input)

  const normalized =
    normalizeSearchQuery(request)

  const cacheKey = createSearchCacheKey(
    request,
    normalized.normalizedQuery
  )

  // Check existing cached response.

  const cachedResponse =
    searchCache.get(cacheKey)

  if (cachedResponse) {

    return {

      data: {
        ...cachedResponse,
        query: request.query,
        normalizedQuery: normalized.normalizedQuery,
      },

      cacheStatus: 'HIT',

      responseTimeMs: Date.now() - startedAt,
    }
  }

  // Check whether an identical search is running.

  const pendingSearch =
    pendingSearches.get(cacheKey)

  if (pendingSearch) {

    const response = await pendingSearch

    return {

      data: {
        ...structuredClone(response),
        query: request.query,
        normalizedQuery: normalized.normalizedQuery,
      },

      cacheStatus: 'COALESCED',

      responseTimeMs: Date.now() - startedAt,
    }
  }

  // Start a new discovery request.

  const searchPromise = (async () => {

    const response =
      await discoverProducts(request)

    searchCache.set(cacheKey, response)

    return response

  })()

  pendingSearches.set(
    cacheKey,
    searchPromise
  )

  try {

    const response = await searchPromise

    return {

      data: structuredClone(response),

      cacheStatus: 'MISS',

      responseTimeMs: Date.now() - startedAt,
    }

  } finally {

    pendingSearches.delete(cacheKey)
  }
}

export function getDiscoveryCacheStats() {

  return {

    ...searchCache.getStats(),

    pendingSearches: pendingSearches.size,
  }
}