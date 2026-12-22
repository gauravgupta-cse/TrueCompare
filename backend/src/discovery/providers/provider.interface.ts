import type {
  Retailer,
} from '@truecompare/shared'

import type {
  DiscoveryRequest,
} from '../../schemas/discovery-request.schema.js'

import type {
  DiscoveredProduct,
  DiscoveryProviderStatus,
} from '../../schemas/discovery-response.schema.js'

import type {
  ProductCandidate,
} from '../../schemas/product-candidate.schema.js'

export type DiscoverySearchMode =
  DiscoveryRequest['searchMode']

export interface ProviderCapabilities {
  supportedModes: readonly DiscoverySearchMode[]

  supportedRetailers: readonly Retailer[]

  supportsCategoryFilter: boolean

  supportsPriceFilter: boolean

  supportsLivePrices: boolean

  supportsAvailability: boolean

  supportsProductImages: boolean

  supportsProductCandidates?: boolean
}

export interface ProviderSearchContext {
  request: DiscoveryRequest

  normalizedQuery: string

  signal: AbortSignal
}

export interface ProviderSearchResult {
  status: DiscoveryProviderStatus

  products: DiscoveredProduct[]

  candidates?: ProductCandidate[]

  message: string | null

  warnings: string[]
}

export interface DiscoveryProvider {
  readonly id: string

  readonly name: string

  readonly retailer: Retailer | null

  readonly capabilities: ProviderCapabilities

  isConfigured(): boolean

  search(
    context: ProviderSearchContext
  ): Promise<ProviderSearchResult>
}