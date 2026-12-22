import type {
  DiscoveryProvider,
  ProviderSearchContext,
  ProviderSearchResult,
} from './providers/provider.interface.js'

import {
  discoveredProductSchema,
  type DiscoveredProduct,
  type DiscoveryProviderResult,
  type DiscoveryProviderStatus,
} from '../schemas/discovery-response.schema.js'

import {
  productCandidateSchema,
  type ProductCandidate,
} from '../schemas/product-candidate.schema.js'

export interface ProviderExecutionResult {
  products: DiscoveredProduct[]
  candidates: ProductCandidate[]
  provider: DiscoveryProviderResult
  warnings: string[]
}

const DEFAULT_TIMEOUT_MS = 20000

export async function executeProvider(
  provider: DiscoveryProvider,
  context: Omit<ProviderSearchContext, 'signal'>,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<ProviderExecutionResult> {

  const startedAt = Date.now()

  const controller = new AbortController()

  let timer: ReturnType<typeof setTimeout> | undefined

  function createResult(
    status: DiscoveryProviderStatus,
    products: DiscoveredProduct[] = [],
    candidates: ProductCandidate[] = [],
    message: string | null = null,
    warnings: string[] = []
  ): ProviderExecutionResult {

    return {
      products,
      candidates,

      provider: {
        providerId: provider.id,
        providerName: provider.name,
        retailer: provider.retailer,
        status,

        resultCount: products.length,
        candidateCount: candidates.length,

        durationMs: Date.now() - startedAt,
        message,
      },

      warnings,
    }
  }

  try {

    if (!provider.isConfigured()) {
      return createResult(
        'NOT_CONFIGURED',
        [],
        [],
        'Provider is not configured.'
      )
    }

    const timeoutPromise =
      new Promise<ProviderSearchResult>(resolve => {

        timer = setTimeout(() => {

          resolve({
            status: 'TIMEOUT',
            products: [],
            candidates: [],
            message: 'Provider request timed out.',
            warnings: [],
          })

          controller.abort()

        }, timeoutMs)
      })

    const searchPromise = provider.search({
      ...context,
      signal: controller.signal,
    })

    const result = await Promise.race([
      searchPromise,
      timeoutPromise,
    ])

    if (result.status !== 'SUCCESS') {
      return createResult(
        result.status,
        [],
        [],
        result.message,
        result.warnings
      )
    }

    const validProducts: DiscoveredProduct[] = []

    const validCandidates: ProductCandidate[] = []

    const warnings = [...result.warnings]

    let invalidProducts = 0

    let invalidCandidates = 0

    // Validate product records

    for (const product of result.products) {

      const validation =
        discoveredProductSchema.safeParse(product)

      if (!validation.success) {
        invalidProducts++
        continue
      }

      validProducts.push(validation.data)
    }

    // Validate shopping candidates

    for (const candidate of result.candidates ?? []) {

      const validation =
        productCandidateSchema.safeParse(candidate)

      if (!validation.success) {
        invalidCandidates++
        continue
      }

      validCandidates.push(validation.data)
    }

    if (invalidProducts > 0) {
      warnings.push(
        `${invalidProducts} invalid product records skipped.`
      )
    }

    if (invalidCandidates > 0) {
      warnings.push(
        `${invalidCandidates} invalid product candidates skipped.`
      )
    }

    const totalValid =
      validProducts.length + validCandidates.length

    if (totalValid === 0) {

      if (invalidProducts + invalidCandidates > 0) {
        return createResult(
          'ERROR',
          [],
          [],
          'Provider returned invalid results.',
          warnings
        )
      }

      return createResult(
        'NO_RESULTS',
        [],
        [],
        result.message ?? 'No results found.',
        warnings
      )
    }

    return createResult(
      'SUCCESS',
      validProducts,
      validCandidates,
      result.message,
      warnings
    )

  } catch {

    return createResult(
      'ERROR',
      [],
      [],
      'Provider execution failed.'
    )

  } finally {

    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}