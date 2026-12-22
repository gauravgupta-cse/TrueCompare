import { URL } from 'node:url'

import type {
  DiscoveryRequest,
} from '../schemas/discovery-request.schema.js'

export interface NormalizedQuery {
  originalQuery: string
  normalizedQuery: string
  searchMode: DiscoveryRequest['searchMode']
  tokens: string[]
  isUrl: boolean
  hostname: string | null
}

const standardUnits: Record<string, string> = {
  gb: 'GB',
  tb: 'TB',
  mb: 'MB',
  mah: 'mAh',
  hz: 'Hz',
  ghz: 'GHz',
  mhz: 'MHz',
  w: 'W',
}

function normalizeText(query: string): string {

  return query
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(
      /(\d+(?:\.\d+)?)\s*(GB|TB|MB|mAh|Hz|GHz|MHz|W)\b/gi,
      (_match, amount: string, unit: string) =>
        `${amount}${standardUnits[unit.toLowerCase()]}`
    )
}

export function normalizeSearchQuery(
  request: DiscoveryRequest
): NormalizedQuery {

  const originalQuery = request.query

  if (request.searchMode === 'PRODUCT_URL') {

    const trimmedQuery = originalQuery.trim()

    const url = new URL(trimmedQuery)

    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password
    ) {
      throw new Error(
        'Only HTTPS product URLs without credentials are supported.'
      )
    }

    return {
      originalQuery,

      normalizedQuery: trimmedQuery,

      searchMode: request.searchMode,

      tokens: [],

      isUrl: true,

      hostname: url.hostname.toLowerCase(),
    }
  }

  const normalizedQuery =
    normalizeText(originalQuery)

  if (normalizedQuery.length === 0) {
    throw new Error('Search query cannot be empty.')
  }

  const tokens = normalizedQuery
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  return {
    originalQuery,

    normalizedQuery,

    searchMode: request.searchMode,

    tokens,

    isUrl: false,

    hostname: null,
  }
}