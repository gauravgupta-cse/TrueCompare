import test from 'node:test'
import assert from 'node:assert/strict'

import {
  discoveryRequestSchema,
} from '../src/schemas/discovery-request.schema.js'

import {
  normalizeSearchQuery,
} from '../src/discovery/query-normalizer.js'

test('normalizes extra whitespace', () => {
  const request = discoveryRequestSchema.parse({
    query: '  Samsung   Galaxy S25  ',
  })

  const result = normalizeSearchQuery(request)

  assert.equal(
    result.normalizedQuery,
    'Samsung Galaxy S25'
  )
})

test('normalizes storage units', () => {
  const request = discoveryRequestSchema.parse({
    query: 'Laptop 16 gb RAM 512 gb SSD',
  })

  assert.equal(
    normalizeSearchQuery(request).normalizedQuery,
    'Laptop 16GB RAM 512GB SSD'
  )
})

test('normalizes decimal values', () => {
  const request = discoveryRequestSchema.parse({
    query: 'Processor 2.5 GHz',
  })

  assert.equal(
    normalizeSearchQuery(request).normalizedQuery,
    'Processor 2.5GHz'
  )
})

test('generates lowercase search tokens', () => {
  const request = discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25',
  })

  assert.deepEqual(
    normalizeSearchQuery(request).tokens,
    ['samsung', 'galaxy', 's25']
  )
})

test('preserves product URL parameters', () => {
  const url =
    'https://www.amazon.in/dp/example?tag=test'

  const request = discoveryRequestSchema.parse({
    query: url,
    searchMode: 'PRODUCT_URL',
  })

  const result = normalizeSearchQuery(request)

  assert.equal(result.normalizedQuery, url)
  assert.equal(result.hostname, 'www.amazon.in')
  assert.equal(result.isUrl, true)
})

test('rejects insecure product URLs', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'http://example.com/product',
    searchMode: 'PRODUCT_URL',
  })

  assert.equal(result.success, false)
})

test('rejects invalid budget ranges', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Gaming Laptop',
    minPrice: 80000,
    maxPrice: 50000,
  })

  assert.equal(result.success, false)
})

test('rejects empty search queries', () => {
  const result = discoveryRequestSchema.safeParse({
    query: '   ',
  })

  assert.equal(result.success, false)
})
test('rejects queries longer than 500 characters', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'A'.repeat(501),
  })

  assert.equal(result.success, false)
})

test('rejects one-character search queries', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'A',
  })

  assert.equal(result.success, false)
})

test('rejects discovery limit below minimum', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Laptop',
    limit: 0,
  })

  assert.equal(result.success, false)
})

test('rejects discovery limit above maximum', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Laptop',
    limit: 31,
  })

  assert.equal(result.success, false)
})

test('rejects fractional discovery limits', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Laptop',
    limit: 2.5,
  })

  assert.equal(result.success, false)
})

test('rejects negative minimum price', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Laptop',
    minPrice: -1,
  })

  assert.equal(result.success, false)
})

test('rejects zero maximum price', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'Laptop',
    maxPrice: 0,
  })

  assert.equal(result.success, false)
})

test('rejects product URLs containing credentials', () => {
  const result = discoveryRequestSchema.safeParse({
    query: 'https://user:password@example.com/product',
    searchMode: 'PRODUCT_URL',
  })

  assert.equal(result.success, false)
})
