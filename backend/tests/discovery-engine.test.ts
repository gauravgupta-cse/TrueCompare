import test from 'node:test'
import assert from 'node:assert/strict'

import {
  discoverProducts,
} from '../src/discovery/discovery-engine.js'

import {
  providerRegistry,
} from '../src/discovery/providers/provider.registry.js'

import type {
  DiscoveryProvider,
} from '../src/discovery/providers/provider.interface.js'

import {
  discoveredProductSchema,
  type DiscoveredProduct,
} from '../src/schemas/discovery-response.schema.js'

function createProduct(
  overrides: Partial<DiscoveredProduct> = {}
): DiscoveredProduct {
  return discoveredProductSchema.parse({
    product: {
      id: 'test-phone-001',
      name: 'Test Smartphone',
      brand: 'Test Brand',
      category: 'SMARTPHONE',
      modelNumber: 'TEST-001',
      description: 'Synthetic test fixture',
      variant: {
        storage: '128GB',
      },
      images: [],
      specifications: [],
      officialUrl: null,
      releaseDate: null,
      lastUpdated: null,
      isSample: false,
    },
    offers: [],
    relevanceScore: 90,
    sourceUrls: [],
    ...overrides,
  })
}

function createProvider(
  overrides: Partial<DiscoveryProvider> = {}
): DiscoveryProvider {
  return {
    id: 'test-provider',
    name: 'Test Provider',
    retailer: 'AMAZON',

    capabilities: {
      supportedModes: ['PRODUCT_NAME'],
      supportedRetailers: ['AMAZON'],
      supportsCategoryFilter: false,
      supportsPriceFilter: false,
      supportsLivePrices: false,
      supportsAvailability: false,
      supportsProductImages: false,
    },

    isConfigured: () => true,

    async search() {
      return {
        status: 'SUCCESS',
        products: [createProduct()],
        message: null,
        warnings: [],
      }
    },

    ...overrides,
  }
}

test.beforeEach(() => {
  for (const provider of providerRegistry.getAllProviders()) {
    providerRegistry.unregister(provider.id)
  }
})

test.afterEach(() => {
  for (const provider of providerRegistry.getAllProviders()) {
    providerRegistry.unregister(provider.id)
  }
})

test('handles empty provider registry', async () => {
  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.status, 'UNAVAILABLE')
  assert.equal(result.totalResults, 0)
})

test('returns valid discovered products', async () => {
  providerRegistry.register(createProvider())

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.status, 'SUCCESS')
  assert.equal(result.totalResults, 1)
})

test('normalizes search query', async () => {
  const result = await discoverProducts({
    query: 'Test   Smartphone 128 GB',
  })

  assert.equal(
    result.normalizedQuery,
    'Test Smartphone 128GB'
  )
})

test('handles partial provider failure', async () => {
  providerRegistry.register(createProvider())

  providerRegistry.register(
    createProvider({
      id: 'failed-provider',
      async search() {
        throw new Error('Provider failed')
      },
    })
  )

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.status, 'PARTIAL_SUCCESS')
  assert.equal(result.totalResults, 1)
})

test('filters mismatched product categories', async () => {
  providerRegistry.register(createProvider())

  const result = await discoverProducts({
    query: 'Test Smartphone',
    category: 'LAPTOP',
  })

  assert.equal(result.status, 'NO_RESULTS')
  assert.equal(result.totalResults, 0)
})

test('rejects products without matching budget offers', async () => {
  providerRegistry.register(createProvider())

  const result = await discoverProducts({
    query: 'Test Smartphone',
    maxPrice: 30000,
  })

  assert.equal(result.totalResults, 0)
})

test('excludes sample products from live discovery', async () => {
  const fixture = createProduct()

  providerRegistry.register(
    createProvider({
      async search() {
        return {
          status: 'SUCCESS',
          products: [{
            ...fixture,
            product: {
              ...fixture.product,
              isSample: true,
            },
          }],
          message: null,
          warnings: [],
        }
      },
    })
  )

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.totalResults, 0)

  assert.ok(
    result.warnings.includes(
      'Sample product excluded from live discovery'
    )
  )
})

test('sorts products by relevance', async () => {
  providerRegistry.register(
    createProvider({
      async search() {
        return {
          status: 'SUCCESS',
          products: [
            createProduct({ relevanceScore: 50 }),
            createProduct({ relevanceScore: 95 }),
          ],
          message: null,
          warnings: [],
        }
      },
    })
  )

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.products[0].relevanceScore, 95)
})

test('respects search result limit', async () => {
  providerRegistry.register(
    createProvider({
      async search() {
        return {
          status: 'SUCCESS',
          products: [
            createProduct({ relevanceScore: 90 }),
            createProduct({ relevanceScore: 80 }),
          ],
          message: null,
          warnings: [],
        }
      },
    })
  )

  const result = await discoverProducts({
    query: 'Test Smartphone',
    limit: 1,
  })

  assert.equal(result.totalResults, 1)
})

test('rejects invalid search requests', async () => {
  await assert.rejects(
    discoverProducts({ query: '' })
  )
})

test('handles unconfigured providers', async () => {
  providerRegistry.register(
    createProvider({
      isConfigured: () => false,
    })
  )

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.equal(result.status, 'UNAVAILABLE')

  assert.equal(
    result.providers[0].status,
    'NOT_CONFIGURED'
  )
})

test('returns valid execution metadata', async () => {
  providerRegistry.register(createProvider())

  const result = await discoverProducts({
    query: 'Test Smartphone',
  })

  assert.ok(result.durationMs >= 0)
  assert.ok(Number.isFinite(Date.parse(result.searchedAt)))

  assert.equal(
    result.totalResults,
    result.products.length
  )
})