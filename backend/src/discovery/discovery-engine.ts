import {
  discoveryRequestSchema,
} from '../schemas/discovery-request.schema.js'

import {
  discoveryResponseSchema,
  type DiscoveryResponse,
  type DiscoveredProduct,
} from '../schemas/discovery-response.schema.js'

import type {
  ProductCandidate,
} from '../schemas/product-candidate.schema.js'

import {
  normalizeSearchQuery,
} from './query-normalizer.js'

import {
  providerRegistry,
} from './providers/provider.registry.js'

import {
  executeProvider,
} from './provider-executor.js'

function hasRelevantIdentity(
  candidate: ProductCandidate
): boolean {

  const identityFactors = candidate.match.factors.filter(
    factor =>
      (
        factor.field === 'brand' ||
        factor.field === 'model'
      ) &&
      factor.expected !== null
  )

  if (identityFactors.length === 0) {
    return true
  }

  const modelFactor = identityFactors.find(
    factor => factor.field === 'model'
  )

  if (modelFactor) {
    return modelFactor.status === 'MATCH'
  }

  return identityFactors.some(
    factor => factor.status === 'MATCH'
  )
}

export async function discoverProducts(
  input: unknown
): Promise<DiscoveryResponse> {

  const startedAt = Date.now()

  const request = discoveryRequestSchema.parse(input)

  const normalized = normalizeSearchQuery(request)

  const warnings: string[] = []

  const providers =
    providerRegistry.getEligibleProviders(request)

  if (providers.length === 0) {
    warnings.push(
      'No eligible discovery providers are available.'
    )
  }

  const executions = await Promise.all(
    providers.map(provider =>
      executeProvider(provider, {
        request,
        normalizedQuery: normalized.normalizedQuery,
      })
    )
  )

  const providerResults = executions.map(
    execution => execution.provider
  )

  const productMap =
    new Map<string, DiscoveredProduct>()

  const candidateMap =
    new Map<string, ProductCandidate>()

  const hasBudgetFilter =
    request.minPrice !== undefined ||
    request.maxPrice !== undefined

  function isWithinBudget(
    price: number | null
  ): boolean {

    if (!hasBudgetFilter) {
      return true
    }

    if (price === null) {
      return false
    }

    if (
      request.minPrice !== undefined &&
      price < request.minPrice
    ) {
      return false
    }

    if (
      request.maxPrice !== undefined &&
      price > request.maxPrice
    ) {
      return false
    }

    return true
  }

  let mismatchCount = 0

  let irrelevantCount = 0

  let unknownCategoryCount = 0

  for (const execution of executions) {

    warnings.push(...execution.warnings)

    // Process existing product records.

    for (const discovered of execution.products) {

      if (discovered.product.isSample) {
        warnings.push(
          'Sample product excluded from live discovery'
        )
        continue
      }

      if (
        request.category &&
        discovered.product.category !== request.category
      ) {
        continue
      }

      const filteredOffers = discovered.offers.filter(
        offer => {

          if (offer.isSample) {
            return false
          }

          if (
            !request.retailers.includes(offer.retailer)
          ) {
            return false
          }

          if (offer.matchStatus !== 'EXACT') {
            return false
          }

          if (offer.currency !== request.currency) {
            return false
          }

          return isWithinBudget(offer.price)
        }
      )

      if (
        hasBudgetFilter &&
        filteredOffers.length === 0
      ) {
        continue
      }

      const current: DiscoveredProduct = {
        ...discovered,
        offers: filteredOffers,
      }

      const existing =
        productMap.get(current.product.id)

      if (!existing) {
        productMap.set(current.product.id, current)
        continue
      }

      const preferred =
        current.relevanceScore > existing.relevanceScore
          ? current
          : existing

      const offerMap = new Map(
        [...existing.offers, ...current.offers].map(
          offer => [offer.id, offer]
        )
      )

      productMap.set(current.product.id, {
        ...preferred,

        offers: [...offerMap.values()],

        sourceUrls: [
          ...new Set([
            ...existing.sourceUrls,
            ...current.sourceUrls,
          ]),
        ],
      })
    }

    // Process unverified shopping candidates.

    for (const candidate of execution.candidates) {

      if (candidate.match.status === 'MISMATCH') {
        mismatchCount++
        continue
      }

      // Exclude irrelevant product identities.

      if (!hasRelevantIdentity(candidate)) {
        irrelevantCount++
        continue
      }

      if (
        !request.retailers.includes(
          candidate.retailer.retailer
        )
      ) {
        continue
      }

      if (request.category !== undefined) {
        unknownCategoryCount++
        continue
      }

      if (
        hasBudgetFilter &&
        candidate.pricing.status !== 'AVAILABLE'
      ) {
        continue
      }

      if (
        !isWithinBudget(candidate.pricing.price)
      ) {
        continue
      }

      const existing =
        candidateMap.get(candidate.id)

      const candidateQuality = (value: typeof candidate): number => {
        const identityFields = [
          value.identity.brand,
          value.identity.model,
          value.identity.edition,
          value.identity.ram,
          value.identity.storage,
          value.identity.connectivity,
        ]

        return (
          Number(value.retailer.isRecognized) * 100 +
          identityFields.filter(Boolean).length * 10 +
          Math.min(value.reviewCount ?? 0, 100000) / 100000
        )
      }

      if (
        !existing ||
        candidate.match.score > existing.match.score ||
        (
          candidate.match.score === existing.match.score &&
          candidateQuality(candidate) > candidateQuality(existing)
        ) ||
        (
          candidate.match.score === existing.match.score &&
          candidateQuality(candidate) === candidateQuality(existing) &&
          candidate.title.localeCompare(existing.title) < 0
        )
      ) {
        candidateMap.set(candidate.id, candidate)
      }
    }
  }

  if (mismatchCount > 0) {
    warnings.push(
      `${mismatchCount} mismatched listings excluded.`
    )
  }

  if (irrelevantCount > 0) {
    warnings.push(
      `${irrelevantCount} listings excluded due to insufficient product identity relevance.`
    )
  }

  if (unknownCategoryCount > 0) {
    warnings.push(
      `${unknownCategoryCount} candidates excluded because their category could not be confirmed.`
    )
  }

  const products = [...productMap.values()]
    .sort((a, b) => {
      const scoreDifference =
        b.relevanceScore - a.relevanceScore

      if (scoreDifference !== 0) {
        return scoreDifference
      }

      return a.product.id.localeCompare(b.product.id)
    })
    .slice(0, request.limit)

  const candidates = [...candidateMap.values()]
    .sort((a, b) => {

      const aPossible =
        a.match.status === 'POSSIBLE' ? 1 : 0

      const bPossible =
        b.match.status === 'POSSIBLE' ? 1 : 0

      if (aPossible !== bPossible) {
        return bPossible - aPossible
      }

      const scoreDifference = b.match.score - a.match.score

      if (scoreDifference !== 0) {
        return scoreDifference
      }

      const retailerDifference =
        Number(b.retailer.isRecognized) -
        Number(a.retailer.isRecognized)

      if (retailerDifference !== 0) {
        return retailerDifference
      }

      const priceDifference =
        Number(b.pricing.status === 'AVAILABLE') -
        Number(a.pricing.status === 'AVAILABLE')

      if (priceDifference !== 0) {
        return priceDifference
      }

      const reviewDifference =
        (b.reviewCount ?? -1) - (a.reviewCount ?? -1)

      if (reviewDifference !== 0) {
        return reviewDifference
      }

      return a.id.localeCompare(b.id)
    })
    .slice(0, request.limit)

  if (candidates.length > 0) {

    warnings.push(
      'Shopping candidates are unverified and are not eligible for verified price comparison.'
    )

    if (hasBudgetFilter) {
      warnings.push(
        'Candidate budget filtering uses unverified reported prices.'
      )
    }
  }

  const completedProviders = providerResults.filter(
    provider =>
      provider.status === 'SUCCESS' ||
      provider.status === 'NO_RESULTS'
  )

  const hasProviderFailure = providerResults.some(
    provider =>
      provider.status !== 'SUCCESS' &&
      provider.status !== 'NO_RESULTS'
  )

  const hasResults =
    products.length > 0 ||
    candidates.length > 0

  let status: DiscoveryResponse['status']

  if (hasResults) {

    status = hasProviderFailure
      ? 'PARTIAL_SUCCESS'
      : 'SUCCESS'

  } else if (completedProviders.length === 0) {

    status = 'UNAVAILABLE'

  } else if (hasProviderFailure) {

    status = 'PARTIAL_SUCCESS'

    warnings.push(
      'No matching results from completed providers. Some providers could not complete the search.'
    )

  } else {

    status = 'NO_RESULTS'
  }

  if (hasProviderFailure) {
    warnings.push(
      'Some discovery providers could not complete the search.'
    )
  }

  return discoveryResponseSchema.parse({

    query: request.query,

    normalizedQuery: normalized.normalizedQuery,

    status,

    products,

    candidates,

    providers: providerResults,

    totalResults: products.length,

    totalCandidates: candidates.length,

    searchedAt: new Date().toISOString(),

    durationMs: Date.now() - startedAt,

    warnings: [...new Set(warnings)],

  })
}