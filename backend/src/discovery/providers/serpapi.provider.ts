import {
  isSerpApiConfigured,
} from '../../config/env.js'

import {
  searchGoogleShopping,
} from '../../services/serpapi.service.js'

import {
  normalizeListings,
} from '../listing-normalizer.js'

import {
  productCandidateSchema,
  type ProductCandidate,
} from '../../schemas/product-candidate.schema.js'

import type {
  DiscoveryProvider,
  ProviderCapabilities,
  ProviderSearchContext,
  ProviderSearchResult,
} from './provider.interface.js'

export class SerpApiProvider implements DiscoveryProvider {

  readonly id = 'serpapi-google-shopping'

  readonly name = 'SerpApi Google Shopping'

  readonly retailer = null

  readonly capabilities: ProviderCapabilities = {

    supportedModes: [
      'PRODUCT_NAME',
    ],

    supportedRetailers: [
      'AMAZON',
      'FLIPKART',
      'MYNTRA',
      'CROMA',
      'RELIANCE_DIGITAL',
      'VIJAY_SALES',
      'OTHER',
    ],

    supportsCategoryFilter: false,

    supportsPriceFilter: false,

    supportsLivePrices: false,

    supportsAvailability: false,

    supportsProductImages: true,

    supportsProductCandidates: true,
  }

  isConfigured(): boolean {
    return isSerpApiConfigured
  }

  async search(
    context: ProviderSearchContext
  ): Promise<ProviderSearchResult> {

    if (!this.isConfigured()) {
      return {
        status: 'NOT_CONFIGURED',
        products: [],
        candidates: [],
        message: 'SerpApi is not configured.',
        warnings: [],
      }
    }

    try {

      const response = await searchGoogleShopping(
        context.normalizedQuery,
        context.signal
      )

      if (response.status !== 'SUCCESS') {
        return {
          status: response.status,
          products: [],
          candidates: [],
          message: response.message,
          warnings: response.warnings,
        }
      }

      const normalizedListings = normalizeListings(
        response.items,
        context.normalizedQuery,
        response.retrievedAt
      )

      const candidates: ProductCandidate[] = []

      const warnings = [...response.warnings]

      let invalidCount = 0

      for (const listing of normalizedListings) {

        const validation =
          productCandidateSchema.safeParse(listing)

        if (!validation.success) {
          invalidCount++
          continue
        }

        candidates.push(validation.data)
      }

      if (invalidCount > 0) {
        warnings.push(
          `${invalidCount} shopping listings failed candidate validation.`
        )
      }

      if (candidates.length === 0) {
        return {
          status: invalidCount > 0
            ? 'ERROR'
            : 'NO_RESULTS',

          products: [],

          candidates: [],

          message: invalidCount > 0
            ? 'No valid shopping candidates could be generated.'
            : 'No shopping candidates found.',

          warnings,
        }
      }

      return {
        status: 'SUCCESS',

        products: [],

        candidates,

        message: `${candidates.length} unverified shopping candidates discovered.`,

        warnings: [
          ...new Set(warnings),
        ],
      }

    } catch {

      return {
        status: context.signal.aborted
          ? 'TIMEOUT'
          : 'ERROR',

        products: [],

        candidates: [],

        message: 'SerpApi discovery could not be completed.',

        warnings: [],
      }
    }
  }
}

export const serpApiProvider = new SerpApiProvider()