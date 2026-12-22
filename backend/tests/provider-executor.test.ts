import test from 'node:test'
import assert from 'node:assert/strict'

import {
  executeProvider,
} from '../src/discovery/provider-executor.js'

import type {
  DiscoveryProvider,
  ProviderSearchResult,
} from '../src/discovery/providers/provider.interface.js'

import {
  discoveryRequestSchema,
} from '../src/schemas/discovery-request.schema.js'

const context = {
  request: discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25',
  }),
  normalizedQuery: 'Samsung Galaxy S25',
}

function createMockProvider(
  overrides: Partial<DiscoveryProvider> = {}
): DiscoveryProvider {
  return {
    id: 'mock-provider',
    name: 'Mock Provider',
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
        status: 'NO_RESULTS',
        products: [],
        message: null,
        warnings: [],
      }
    },

    ...overrides,
  }
}

test('handles unconfigured providers', async () => {
  const provider = createMockProvider({
    isConfigured: () => false,
  })

  const result = await executeProvider(provider, context)

  assert.equal(result.provider.status, 'NOT_CONFIGURED')
  assert.equal(result.products.length, 0)
})

test('handles empty search results', async () => {
  const result = await executeProvider(
    createMockProvider(),
    context
  )

  assert.equal(result.provider.status, 'NO_RESULTS')
  assert.equal(result.products.length, 0)
})

test('handles provider exceptions', async () => {
  const provider = createMockProvider({
    async search() {
      throw new Error('Network failure')
    },
  })

  const result = await executeProvider(provider, context)

  assert.equal(result.provider.status, 'ERROR')
})

test('handles provider timeout', async () => {
  const provider = createMockProvider({
    search() {
      return new Promise<ProviderSearchResult>(() => {})
    },
  })

  const result = await executeProvider(
    provider,
    context,
    20
  )

  assert.equal(result.provider.status, 'TIMEOUT')
})

test('aborts timed out requests', async () => {
  let aborted = false

  const provider = createMockProvider({
    search({ signal }) {
      return new Promise<ProviderSearchResult>((resolve) => {
        signal.addEventListener('abort', () => {
          aborted = true

          resolve({
            status: 'ERROR',
            products: [],
            message: 'Aborted',
            warnings: [],
          })
        }, { once: true })
      })
    },
  })

  await executeProvider(provider, context, 20)

  assert.equal(aborted, true)
})

test('handles rate limited providers', async () => {
  const provider = createMockProvider({
    async search() {
      return {
        status: 'RATE_LIMITED',
        products: [],
        message: 'Rate limit reached',
        warnings: [],
      }
    },
  })

  const result = await executeProvider(provider, context)

  assert.equal(result.provider.status, 'RATE_LIMITED')
})

test('rejects invalid product data', async () => {
  const provider = createMockProvider({
    async search() {
      return {
        status: 'SUCCESS',
        products: [{}] as unknown as
          ProviderSearchResult['products'],
        message: null,
        warnings: [],
      }
    },
  })

  const result = await executeProvider(provider, context)

  assert.equal(result.provider.status, 'ERROR')
  assert.equal(result.products.length, 0)
  assert.ok(result.warnings.length > 0)
})

test('handles successful but empty responses', async () => {
  const provider = createMockProvider({
    async search() {
      return {
        status: 'SUCCESS',
        products: [],
        message: null,
        warnings: [],
      }
    },
  })

  const result = await executeProvider(provider, context)

  assert.equal(result.provider.status, 'NO_RESULTS')
})

test('preserves provider warnings', async () => {
  const provider = createMockProvider({
    async search() {
      return {
        status: 'NO_RESULTS',
        products: [],
        message: null,
        warnings: ['Price data unavailable'],
      }
    },
  })

  const result = await executeProvider(provider, context)

  assert.deepEqual(
    result.warnings,
    ['Price data unavailable']
  )
})

test('returns execution metadata', async () => {
  const result = await executeProvider(
    createMockProvider(),
    context
  )

  assert.equal(result.provider.providerId, 'mock-provider')
  assert.equal(result.provider.retailer, 'AMAZON')
  assert.equal(result.provider.resultCount, 0)
  assert.ok(result.provider.durationMs >= 0)
})