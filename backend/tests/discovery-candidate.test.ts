import {
  test,
  beforeEach,
  afterEach,
} from 'node:test'

import assert from 'node:assert/strict'

import {
  discoverProducts,
} from '../src/discovery/discovery-engine.js'

import {
  providerRegistry,
} from '../src/discovery/providers/provider.registry.js'

import {
  normalizeListing,
} from '../src/discovery/listing-normalizer.js'

import {
  productCandidateSchema,
  type ProductCandidate,
} from '../src/schemas/product-candidate.schema.js'

import type {
  DiscoveryProvider,
} from '../src/discovery/providers/provider.interface.js'

const QUERY = 'Samsung Galaxy S25 256GB'

function clearProviders(): void {

  for (const provider of providerRegistry.getAllProviders()) {
    providerRegistry.unregister(provider.id)
  }
}

beforeEach(clearProviders)

afterEach(clearProviders)

function createCandidate(
  overrides: Partial<ProductCandidate> = {}
): ProductCandidate {

  const listing = normalizeListing(
    {
      title: 'Samsung Galaxy S25 256GB Storage',
      product_id: 'test-product-001',
      source: 'Amazon.in',
      price: '₹79,999',
      extracted_price: 79999,
      product_link: 'https://example.com/product',
      thumbnail: 'https://example.com/image.jpg',
    },
    QUERY,
    new Date().toISOString()
  )

  return productCandidateSchema.parse({
    ...listing,
    ...overrides,
  })
}

function registerProvider(
  candidates: ProductCandidate[]
): void {

  const provider: DiscoveryProvider = {

    id: 'test-candidate-provider',

    name: 'Test Candidate Provider',

    retailer: null,

    capabilities: {
      supportedModes: ['PRODUCT_NAME'],

      supportedRetailers: [
        'AMAZON',
        'FLIPKART',
        'OTHER',
      ],

      supportsCategoryFilter: false,

      supportsPriceFilter: false,

      supportsLivePrices: false,

      supportsAvailability: false,

      supportsProductImages: true,

      supportsProductCandidates: true,
    },

    isConfigured: () => true,

    search: async () => ({
      status: 'SUCCESS',
      products: [],
      candidates,
      message: null,
      warnings: [],
    }),
  }

  providerRegistry.register(provider)
}

test('returns candidate-only discovery results', async () => {

  registerProvider([createCandidate()])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(result.status, 'SUCCESS')
  assert.equal(result.totalResults, 0)
  assert.equal(result.totalCandidates, 1)
  assert.equal(result.candidates.length, 1)
})

test('excludes mismatched candidates', async () => {

  const original = createCandidate()

  const candidate = createCandidate({
    match: {
      ...original.match,
      status: 'MISMATCH',
      score: 0,
    },
  })

  registerProvider([candidate])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(result.totalCandidates, 0)
  assert.equal(result.status, 'NO_RESULTS')
})

test('filters candidates by selected retailer', async () => {

  const amazon = createCandidate({
    id: 'amazon-candidate',
  })

  const flipkart = createCandidate({
    id: 'flipkart-candidate',

    retailer: {
      retailer: 'FLIPKART',
      retailerName: 'Flipkart',
      isRecognized: true,
    },
  })

  registerProvider([amazon, flipkart])

  const result = await discoverProducts({
    query: QUERY,
    retailers: ['FLIPKART'],
  })

  assert.equal(result.totalCandidates, 1)

  assert.equal(
    result.candidates[0]?.retailer.retailer,
    'FLIPKART'
  )
})

test('excludes unknown retailers by default', async () => {

  const candidate = createCandidate({
    retailer: {
      retailer: 'OTHER',
      retailerName: 'Unknown Retailer',
      isRecognized: false,
    },
  })

  registerProvider([candidate])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(result.totalCandidates, 0)
})

test('includes unknown retailers when explicitly requested', async () => {

  const candidate = createCandidate({
    retailer: {
      retailer: 'OTHER',
      retailerName: 'Unknown Retailer',
      isRecognized: false,
    },
  })

  registerProvider([candidate])

  const result = await discoverProducts({
    query: QUERY,
    retailers: ['OTHER'],
  })

  assert.equal(result.totalCandidates, 1)
})

test('filters candidates outside requested budget', async () => {

  registerProvider([createCandidate()])

  const result = await discoverProducts({
    query: QUERY,
    maxPrice: 50000,
  })

  assert.equal(result.totalCandidates, 0)
})

test('includes candidates within requested budget', async () => {

  registerProvider([createCandidate()])

  const result = await discoverProducts({
    query: QUERY,
    minPrice: 70000,
    maxPrice: 90000,
  })

  assert.equal(result.totalCandidates, 1)

  assert.ok(
    result.warnings.some(
      warning => warning.includes(
        'unverified reported prices'
      )
    )
  )
})

test('excludes candidates with unknown prices when budget is applied', async () => {

  const candidate = createCandidate({
    pricing: {
      price: null,
      originalPrice: null,
      currency: null,
      discountPercentage: null,
      status: 'MISSING',
      rawPrice: null,
      warnings: [],
    },
  })

  registerProvider([candidate])

  const result = await discoverProducts({
    query: QUERY,
    maxPrice: 90000,
  })

  assert.equal(result.totalCandidates, 0)
})

test('removes duplicate candidate IDs', async () => {

  const candidate = createCandidate()

  registerProvider([
    candidate,
    candidate,
  ])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(result.totalCandidates, 1)
})

test('prioritizes possible matches over unverified matches', async () => {

  const original = createCandidate()

  const unverified = createCandidate({
    id: 'unverified-candidate',

    match: {
      ...original.match,
      status: 'UNVERIFIED',
      score: 90,
    },
  })

  const possible = createCandidate({
    id: 'possible-candidate',

    match: {
      ...original.match,
      status: 'POSSIBLE',
      score: 80,
    },
  })

  registerProvider([
    unverified,
    possible,
  ])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(
    result.candidates[0]?.id,
    'possible-candidate'
  )
})

test('respects candidate result limit', async () => {

  registerProvider([
    createCandidate({ id: 'candidate-1' }),
    createCandidate({ id: 'candidate-2' }),
    createCandidate({ id: 'candidate-3' }),
  ])

  const result = await discoverProducts({
    query: QUERY,
    limit: 2,
  })

  assert.equal(result.totalCandidates, 2)
})

test('excludes candidates when category cannot be confirmed', async () => {

  registerProvider([createCandidate()])

  const result = await discoverProducts({
    query: QUERY,
    category: 'SMARTPHONE',
  })

  assert.equal(result.totalCandidates, 0)

  assert.ok(
    result.warnings.some(
      warning => warning.includes(
        'category could not be confirmed'
      )
    )
  )
})

test('ranks recognized retailers higher when match scores tie', async () => {
  const unknown = createCandidate({
    id: 'unknown-retailer',
    retailer: {
      retailer: 'OTHER',
      retailerName: 'Unknown',
      isRecognized: false,
    },
  })

  const recognized = createCandidate({
    id: 'recognized-retailer',
  })

  registerProvider([unknown, recognized])

  const result = await discoverProducts({
    query: QUERY,
    retailers: ['AMAZON', 'OTHER'],
  })

  assert.equal(result.candidates[0]?.id, 'recognized-retailer')
})
test('ranks available prices higher when match scores tie', async () => {
  const missingPrice = createCandidate({
    id: 'missing-price',
    pricing: {
      price: null,
      originalPrice: null,
      currency: null,
      discountPercentage: null,
      status: 'MISSING',
      rawPrice: null,
      warnings: [],
    },
  })

  const availablePrice = createCandidate({
    id: 'available-price',
  })

  registerProvider([missingPrice, availablePrice])

  const result = await discoverProducts({ query: QUERY })

  assert.equal(result.candidates[0]?.id, 'available-price')
})
test('ranks higher review counts when other ranking factors tie', async () => {
  const fewerReviews = createCandidate({
    id: 'fewer-reviews',
    reviewCount: 10,
  })

  const moreReviews = createCandidate({
    id: 'more-reviews',
    reviewCount: 500,
  })

  registerProvider([fewerReviews, moreReviews])

  const result = await discoverProducts({ query: QUERY })

  assert.equal(result.candidates[0]?.id, 'more-reviews')
})
test('ranks higher match scores within the same match status', async () => {
  const lower = createCandidate({
    id: 'lower-score',
    match: {
      ...createCandidate().match,
      status: 'POSSIBLE',
      score: 65,
    },
  })

  const higher = createCandidate({
    id: 'higher-score',
    match: {
      ...createCandidate().match,
      status: 'POSSIBLE',
      score: 95,
    },
  })

  registerProvider([lower, higher])

  const result = await discoverProducts({ query: QUERY })

  assert.equal(result.candidates[0]?.id, 'higher-score')
})
test('keeps the higher-scoring candidate when duplicate IDs occur', async () => {
  const original = createCandidate()

  const lower = createCandidate({
    id: 'duplicate-id',
    match: {
      ...original.match,
      score: 55,
    },
  })

  const higher = createCandidate({
    id: 'duplicate-id',
    match: {
      ...original.match,
      score: 95,
    },
  })

  registerProvider([lower, higher])

  const result = await discoverProducts({ query: QUERY })

  assert.equal(result.totalCandidates, 1)
  assert.equal(result.candidates[0]?.match.score, 95)
})
test('never promotes candidates into verified products', async () => {

  registerProvider([createCandidate()])

  const result = await discoverProducts({
    query: QUERY,
  })

  assert.equal(result.products.length, 0)

  assert.equal(
    result.candidates[0]?.verificationStatus,
    'UNVERIFIED'
  )

  assert.equal(
    result.candidates[0]?.eligibleForPriceComparison,
    false
  )
})