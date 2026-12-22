import test from 'node:test'
import assert from 'node:assert/strict'

import {
  SearchCache,
  createSearchCacheKey,
} from '../src/discovery/search-cache.js'

import type {
  DiscoveryResponse,
} from '../src/schemas/discovery-response.schema.js'

import {
  discoveryRequestSchema,
} from '../src/schemas/discovery-request.schema.js'

function createResponse(
  overrides: Record<string, unknown> = {}
): DiscoveryResponse {
  return {
    query: 'Samsung Galaxy S25',
    normalizedQuery: 'Samsung Galaxy S25',
    status: 'SUCCESS',
    products: [{}],
    candidates: [],
    providers: [],
    totalResults: 1,
    totalCandidates: 0,
    searchedAt: new Date().toISOString(),
    durationMs: 100,
    warnings: [],
    ...overrides,
  } as unknown as DiscoveryResponse
}

function createRequest(overrides: Record<string, unknown> = {}) {
  return discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25',
    ...overrides,
  })
}

test('rejects zero and negative cache TTL', () => {
  assert.throws(() => new SearchCache(0), /Invalid cache TTL/)
  assert.throws(() => new SearchCache(-1), /Invalid cache TTL/)
})
test('rejects invalid cache capacity', () => {
  assert.throws(() => new SearchCache(1000, 0), /Invalid cache capacity/)
  assert.throws(() => new SearchCache(1000, 1.5), /Invalid cache capacity/)
})
test('starts with empty cache statistics', () => {
  const cache = new SearchCache()
  assert.deepEqual(cache.getStats(), {
    entries: 0,
    maxEntries: 100,
    ttlMs: 600000,
    hits: 0,
    misses: 0,
    hitRate: 0,
  })
})
test('tracks cache misses for unknown keys', () => {
  const cache = new SearchCache()
  assert.equal(cache.get('missing'), null)
  assert.equal(cache.getStats().misses, 1)
})
test('returns a cloned response on cache hits', () => {
  const cache = new SearchCache()
  assert.equal(cache.set('item', createResponse()), true)

  const first = cache.get('item')
  assert.ok(first)
  first.warnings.push('local mutation')

  const second = cache.get('item')
  assert.ok(second)
  assert.deepEqual(second.warnings, [])
})
test('does not cache unsuccessful responses', () => {
  const cache = new SearchCache()
  assert.equal(cache.set('failed', createResponse({ status: 'NO_RESULTS' })), false)
  assert.equal(cache.get('failed'), null)
})
test('does not cache empty successful responses', () => {
  const cache = new SearchCache()
  assert.equal(cache.set('empty', createResponse({
    products: [],
    totalResults: 0,
    candidates: [],
    totalCandidates: 0,
  })), false)
  assert.equal(cache.get('empty'), null)
})
test('removes expired cache entries', () => {
  const cache = new SearchCache(1000)
  const originalNow = Date.now
  let now = 10000

  try {
    Date.now = () => now
    cache.set('temporary', createResponse())
    assert.equal(cache.getStats().entries, 1)
    now = 11000
    assert.equal(cache.get('temporary'), null)
    assert.equal(cache.getStats().entries, 0)
  } finally {
    Date.now = originalNow
  }
})
test('evicts the least recently used entry at capacity', () => {
  const cache = new SearchCache(60000, 2)
  cache.set('first', createResponse())
  cache.set('second', createResponse())

  assert.ok(cache.get('first'))
  cache.set('third', createResponse())

  assert.equal(cache.get('second'), null)
  assert.ok(cache.get('first'))
  assert.ok(cache.get('third'))
})
test('normalizes query case and retailer ordering in cache keys', () => {
  const first = createRequest({ retailers: ['AMAZON', 'FLIPKART'] })
  const second = createRequest({
    query: 'samsung galaxy s25',
    retailers: ['FLIPKART', 'AMAZON'],
  })

  assert.equal(
    createSearchCacheKey(first, 'Samsung Galaxy S25'),
    createSearchCacheKey(second, 'samsung galaxy s25')
  )
})
