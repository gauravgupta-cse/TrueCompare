import type {
  DiscoveryResponse,
} from '../schemas/discovery-response.schema.js'

import type {
  DiscoveryRequest,
} from '../schemas/discovery-request.schema.js'

interface CacheEntry {
  response: DiscoveryResponse
  createdAt: number
  expiresAt: number
}

const DEFAULT_TTL_MS = 10 * 60 * 1000

const DEFAULT_MAX_ENTRIES = 100

export function createSearchCacheKey(
  request: DiscoveryRequest,
  normalizedQuery: string
): string {

  return JSON.stringify({

    query:
      request.searchMode === 'PRODUCT_URL'
        ? normalizedQuery
        : normalizedQuery.toLowerCase(),

    searchMode: request.searchMode,

    category: request.category ?? null,

    retailers: [
      ...new Set(request.retailers),
    ].sort(),

    minPrice: request.minPrice ?? null,

    maxPrice: request.maxPrice ?? null,

    limit: request.limit,

    currency: request.currency,

    country: request.country,
  })
}

export class SearchCache {

  private readonly entries =
    new Map<string, CacheEntry>()

  private hits = 0

  private misses = 0

  constructor(
    private readonly ttlMs = DEFAULT_TTL_MS,
    private readonly maxEntries = DEFAULT_MAX_ENTRIES
  ) {

    if (
      !Number.isFinite(ttlMs) ||
      ttlMs <= 0
    ) {
      throw new Error('Invalid cache TTL.')
    }

    if (
      !Number.isInteger(maxEntries) ||
      maxEntries <= 0
    ) {
      throw new Error('Invalid cache capacity.')
    }
  }

  get(key: string): DiscoveryResponse | null {

    const entry = this.entries.get(key)

    if (!entry) {
      this.misses++
      return null
    }

    if (Date.now() >= entry.expiresAt) {

      this.entries.delete(key)

      this.misses++

      return null
    }

    // Move recently accessed entry to the end.

    this.entries.delete(key)

    this.entries.set(key, entry)

    this.hits++

    return structuredClone(entry.response)
  }

  set(
    key: string,
    response: DiscoveryResponse
  ): boolean {

    // Do not cache failed or incomplete searches.

    if (response.status !== 'SUCCESS') {
      return false
    }

    if (
      response.totalResults === 0 &&
      response.totalCandidates === 0
    ) {
      return false
    }

    this.removeExpired()

    this.entries.delete(key)

    // Remove least recently used entries.

    while (this.entries.size >= this.maxEntries) {

      const oldestKey =
        this.entries.keys().next().value

      if (oldestKey === undefined) {
        break
      }

      this.entries.delete(oldestKey)
    }

    const now = Date.now()

    this.entries.set(key, {

      response: structuredClone(response),

      createdAt: now,

      expiresAt: now + this.ttlMs,
    })

    return true
  }

  removeExpired(): number {

    const now = Date.now()

    let removed = 0

    for (const [key, entry] of this.entries) {

      if (now >= entry.expiresAt) {

        this.entries.delete(key)

        removed++
      }
    }

    return removed
  }

  clear(): void {

    this.entries.clear()

    this.hits = 0

    this.misses = 0
  }

  getStats() {

    this.removeExpired()

    const totalRequests =
      this.hits + this.misses

    return {

      entries: this.entries.size,

      maxEntries: this.maxEntries,

      ttlMs: this.ttlMs,

      hits: this.hits,

      misses: this.misses,

      hitRate:
        totalRequests === 0
          ? 0
          : Math.round(
              (this.hits / totalRequests) * 100
            ),
    }
  }
}

export const searchCache = new SearchCache()