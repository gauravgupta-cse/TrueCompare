import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  executeProvider,
} from '../src/discovery/provider-executor.js'

import {
  normalizeListing,
} from '../src/discovery/listing-normalizer.js'

import {
  productCandidateSchema,
  type ProductCandidate,
} from '../src/schemas/product-candidate.schema.js'

import {
  discoveryRequestSchema,
} from '../src/schemas/discovery-request.schema.js'

import type {
  DiscoveryProvider,
  ProviderSearchResult,
} from '../src/discovery/providers/provider.interface.js'

function createCandidate(): ProductCandidate {

  const listing = normalizeListing(
    {
      title: 'Samsung Galaxy S25 256GB Storage',
      product_id: 'test-candidate-001',
      source: 'Amazon.in',
      price: '₹79,999',
      extracted_price: 79999,
      product_link: 'https://example.com/product',
      thumbnail: 'https://example.com/image.jpg',
    },
    'Samsung Galaxy S25 256GB',
    new Date().toISOString()
  )

  return productCandidateSchema.parse(listing)
}

function createProvider(
  response: ProviderSearchResult
): DiscoveryProvider {

  return {
    id: 'test-candidate-provider',

    name: 'Test Candidate Provider',

    retailer: null,

    capabilities: {
      supportedModes: ['PRODUCT_NAME'],

      supportedRetailers: ['AMAZON'],

      supportsCategoryFilter: false,

      supportsPriceFilter: false,

      supportsLivePrices: false,

      supportsAvailability: false,

      supportsProductImages: true,

      supportsProductCandidates: true,
    },

    isConfigured: () => true,

    search: async () => response,
  }
}

const context = {

  request: discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25 256GB',
  }),

  normalizedQuery: 'Samsung Galaxy S25 256GB',
}

test('accepts candidate-only successful response', async () => {

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [createCandidate()],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'SUCCESS')
  assert.equal(result.products.length, 0)
  assert.equal(result.candidates.length, 1)
})

test('returns correct candidate count metadata', async () => {

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [createCandidate()],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.resultCount, 0)
  assert.equal(result.provider.candidateCount, 1)
})

test('rejects invalid candidate verification status', async () => {

  const invalidCandidate = {
    ...createCandidate(),
    verificationStatus: 'VERIFIED',
  } as unknown as ProductCandidate

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [invalidCandidate],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'ERROR')
  assert.equal(result.candidates.length, 0)
  assert.equal(result.provider.candidateCount, 0)
})

test('preserves valid candidates when invalid candidates exist', async () => {

  const validCandidate = createCandidate()

  const invalidCandidate = {
    ...validCandidate,
    id: 'invalid-candidate',
    eligibleForPriceComparison: true,
  } as unknown as ProductCandidate

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [
      validCandidate,
      invalidCandidate,
    ],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'SUCCESS')
  assert.equal(result.candidates.length, 1)
  assert.equal(result.provider.candidateCount, 1)

  assert.ok(
    result.warnings.some(
      warning => warning.includes(
        'invalid product candidates'
      )
    )
  )
})

test('handles empty candidate response', async () => {

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'NO_RESULTS')
  assert.equal(result.provider.candidateCount, 0)
})

test('does not expose candidates from failed providers', async () => {

  const provider = createProvider({
    status: 'RATE_LIMITED',
    products: [],
    candidates: [createCandidate()],
    message: 'Rate limit reached.',
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'RATE_LIMITED')
  assert.equal(result.candidates.length, 0)
  assert.equal(result.provider.candidateCount, 0)
})

test('preserves unverified candidate safety properties', async () => {

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    candidates: [createCandidate()],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  const candidate = result.candidates[0]

  assert.ok(candidate)

  assert.equal(
    candidate.verificationStatus,
    'UNVERIFIED'
  )

  assert.equal(
    candidate.eligibleForPriceComparison,
    false
  )

  assert.equal(candidate.isSample, false)
})

test('supports legacy providers without candidates', async () => {

  const provider = createProvider({
    status: 'SUCCESS',
    products: [],
    message: null,
    warnings: [],
  })

  const result = await executeProvider(
    provider,
    context
  )

  assert.equal(result.provider.status, 'NO_RESULTS')
  assert.deepEqual(result.candidates, [])
  assert.equal(result.provider.candidateCount, 0)
})