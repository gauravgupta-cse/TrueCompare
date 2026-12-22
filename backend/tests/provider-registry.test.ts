import test from 'node:test'
import assert from 'node:assert/strict'

import {
  ProviderRegistry,
} from '../src/discovery/providers/provider.registry.js'

import type {
  DiscoveryProvider,
} from '../src/discovery/providers/provider.interface.js'

import {
  discoveryRequestSchema,
} from '../src/schemas/discovery-request.schema.js'

function createMockProvider(
  id = 'mock-amazon',
  configured = true
): DiscoveryProvider {
  return {
    id,
    name: 'Mock Amazon',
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

    isConfigured: () => configured,

    async search() {
      return {
        status: 'NO_RESULTS',
        products: [],
        message: null,
        warnings: [],
      }
    },
  }
}

test('registers a provider', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  assert.equal(registry.getProviderCount(), 1)
})

test('rejects duplicate provider IDs', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  assert.throws(() => {
    registry.register(createMockProvider())
  })
})

test('retrieves a registered provider', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  assert.equal(
    registry.getProvider('mock-amazon')?.name,
    'Mock Amazon'
  )
})

test('removes a registered provider', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  assert.equal(
    registry.unregister('mock-amazon'),
    true
  )

  assert.equal(registry.getProviderCount(), 0)
})

test('filters configured providers', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider('active', true))
  registry.register(createMockProvider('inactive', false))

  assert.equal(
    registry.getConfiguredProviders().length,
    1
  )
})

test('selects eligible providers', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  const request = discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25',
    retailers: ['AMAZON'],
  })

  assert.equal(
    registry.getEligibleProviders(request).length,
    1
  )
})

test('excludes unsupported retailers', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  const request = discoveryRequestSchema.parse({
    query: 'Samsung Galaxy S25',
    retailers: ['FLIPKART'],
  })

  assert.equal(
    registry.getEligibleProviders(request).length,
    0
  )
})

test('excludes unsupported search modes', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  const request = discoveryRequestSchema.parse({
    query: 'Best gaming laptop',
    searchMode: 'AI_QUERY',
  })

  assert.equal(
    registry.getEligibleProviders(request).length,
    0
  )
})

test('returns provider summary', () => {
  const registry = new ProviderRegistry()

  registry.register(createMockProvider())

  const summary = registry.getProviderSummary()

  assert.equal(summary.length, 1)
  assert.equal(summary[0].configured, true)
  assert.equal(summary[0].retailer, 'AMAZON')
})

test('rejects empty provider IDs', () => {
  const registry = new ProviderRegistry()

  assert.throws(() => {
    registry.register(createMockProvider(''))
  })
})