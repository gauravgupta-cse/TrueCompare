import { createHash } from 'node:crypto'

import type {
  SerpApiShoppingItem,
} from '../schemas/serpapi-response.schema.js'

import {
  normalizeRetailer,
  type NormalizedRetailer,
} from './retailer-normalizer.js'

import {
  normalizePrice,
  type NormalizedPrice,
} from './price-normalizer.js'

import {
  normalizeCondition,
  type NormalizedCondition,
} from './condition-normalizer.js'

import {
  extractProductIdentity,
  type ExtractedIdentity,
} from './identity-extractor.js'

import {
  matchProductListing,
  type ListingMatchResult,
} from './product-matcher.js'

const MAX_IMAGES = 20
const MAX_DESCRIPTION_LENGTH = 5000
const MAX_INFORMATION_ITEMS = 50
const MAX_INFORMATION_LENGTH = 1000
const MAX_TITLE_LENGTH = 5000
const MAX_PROVIDER_ID_LENGTH = 500

export interface NormalizedListing {
  id: string
  provider: 'SERPAPI'
  providerProductId: string | null

  title: string

  retailer: NormalizedRetailer
  pricing: NormalizedPrice
  condition: NormalizedCondition
  identity: ExtractedIdentity
  match: ListingMatchResult

  productUrl: string | null
  imageUrl: string | null

  imageUrls: string[]
  description: string | null
  additionalInformation: string[]
  hasMultipleSources: boolean | null

  rating: number | null
  reviewCount: number | null

  deliveryInformation: string | null

  retrievedAt: string

  verificationStatus: 'UNVERIFIED'
  eligibleForPriceComparison: boolean
  isSample: false

  warnings: string[]
}

function validateHttpsUrl(
  value?: string | null
): string | null {
  if (!value) return null

  try {
    const url = new URL(value)

    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password
    ) {
      return null
    }

    return url.href
  } catch {
    return null
  }
}

function normalizeText(
  value: string | undefined,
  maxLength: number
): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const normalized = value
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized) {
    return null
  }

  return normalized.slice(0, maxLength)
}

function extractImageUrls(
  item: SerpApiShoppingItem
): string[] {
  const rawImages = [
    item.thumbnail,
    ...(item.thumbnails ?? []),
  ]

  const uniqueImages = new Set<string>()

  for (const rawImage of rawImages) {
    const validUrl = validateHttpsUrl(rawImage)

    if (!validUrl) continue

    uniqueImages.add(validUrl)

    if (uniqueImages.size >= MAX_IMAGES) {
      break
    }
  }

  return [...uniqueImages]
}

function extractAdditionalInformation(
  item: SerpApiShoppingItem
): string[] {
  const uniqueInformation = new Map<string, string>()

  for (const rawInformation of item.extensions ?? []) {
    const information = normalizeText(
      rawInformation,
      MAX_INFORMATION_LENGTH
    )

    if (!information) continue

    const key = information.toLowerCase()

    if (!uniqueInformation.has(key)) {
      uniqueInformation.set(key, information)
    }

    if (uniqueInformation.size >= MAX_INFORMATION_ITEMS) {
      break
    }
  }

  return [...uniqueInformation.values()]
}

function getRetailerIdentity(
  retailer: NormalizedRetailer
): string {
  if (retailer.isRecognized) {
    return retailer.retailer
  }

  const source = retailer.retailerName
    .normalize('NFKC')
    .trim()
    .toLowerCase()

  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(source)
        ? source
        : `https://${source}`
    )

    return url.hostname
      .replace(/^www\./, '')
      .replace(/\.$/, '')
  } catch {
    return source.replace(/\s+/g, ' ')
  }
}

function getCanonicalProductUrl(
  value?: string
): string | null {
  const validUrl = validateHttpsUrl(value)

  if (!validUrl) return null

  try {
    const url = new URL(validUrl)

    // Preserve query parameters because some retailers use them
    // as product identifiers. Remove only the fragment.
    url.hash = ''

    return url.href
  } catch {
    return null
  }
}

function generateListingId(
  item: SerpApiShoppingItem,
  retailer: NormalizedRetailer,
  condition: NormalizedCondition
): string {
  const retailerKey = getRetailerIdentity(retailer)

  const productId = normalizeText(
    item.product_id,
    MAX_PROVIDER_ID_LENGTH
  )?.toLowerCase() ?? null

  const productUrl = getCanonicalProductUrl(
    item.product_link
  )

  const title = normalizeText(
    item.title,
    MAX_TITLE_LENGTH
  )?.toLowerCase() ?? ''

  // Price is deliberately excluded. A price update should not
  // create a new identity for the same retailer listing.
  const identity = productId
    ? [
        'product-id',
        retailerKey,
        productId,
        condition.condition,
      ]
    : productUrl
      ? [
          'product-url',
          retailerKey,
          productUrl,
          condition.condition,
        ]
      : [
          'title',
          retailerKey,
          title,
          condition.condition,
        ]

  const hash = createHash('sha256')
    .update(JSON.stringify(identity))
    .digest('hex')

  return `serpapi-${hash.slice(0, 32)}`
}

function normalizeRetrievedAt(
  value: string
): string | null {
  if (
    typeof value !== 'string' ||
    !value.trim()
  ) {
    return null
  }

  const parsedTimestamp = Date.parse(value)

  if (!Number.isFinite(parsedTimestamp)) {
    return null
  }

  return new Date(parsedTimestamp).toISOString()
}

export function normalizeListing(
  item: SerpApiShoppingItem,
  query: string,
  retrievedAt: string
): NormalizedListing {
  const retailer = normalizeRetailer(item.source)

  const pricing = normalizePrice(item)

  const condition = normalizeCondition(item)

  const title = normalizeText(
    item.title,
    MAX_TITLE_LENGTH
  ) ?? 'Unknown product'

  const providerProductId = normalizeText(
    item.product_id,
    MAX_PROVIDER_ID_LENGTH
  )

  const identity = extractProductIdentity(title)

  const match = matchProductListing(
    query,
    title
  )

  const productUrl = validateHttpsUrl(
    item.product_link
  )

  const imageUrls = extractImageUrls(item)

  const imageUrl = imageUrls[0] ?? null

  const description = normalizeText(
    item.snippet,
    MAX_DESCRIPTION_LENGTH
  )

  const additionalInformation =
    extractAdditionalInformation(item)

  const hasMultipleSources =
    typeof item.multiple_sources === 'boolean'
      ? item.multiple_sources
      : null

  const ratingIsValid =
    typeof item.rating === 'number' &&
    Number.isFinite(item.rating) &&
    item.rating >= 0 &&
    item.rating <= 5

  const reviewCountIsValid =
    typeof item.reviews === 'number' &&
    Number.isSafeInteger(item.reviews) &&
    item.reviews >= 0

  const rating = ratingIsValid
    ? item.rating!
    : null

  const reviewCount = reviewCountIsValid
    ? item.reviews!
    : null

  const deliveryInformation = normalizeText(
    item.delivery,
    MAX_INFORMATION_LENGTH
  )

  const normalizedRetrievedAt =
    normalizeRetrievedAt(retrievedAt)

  const warnings: string[] = [
    ...pricing.warnings,
    ...condition.warnings,
    ...identity.warnings,
  ]

  if (!retailer.isRecognized) {
    warnings.push(
      'Retailer is not recognized.'
    )
  }

  if (!productUrl) {
    warnings.push(
      'Valid product URL is unavailable.'
    )
  }

  if (match.status === 'MISMATCH') {
    warnings.push(
      'Listing does not match the requested product.'
    )
  }

  if (
    description !== null ||
    additionalInformation.length > 0
  ) {
    warnings.push(
      'Additional product information is provider-reported and has not been independently verified.'
    )
  }

  if (item.rating !== undefined && !ratingIsValid) {
    warnings.push(
      'Provider rating is outside the accepted range.'
    )
  }

  if (
    item.reviews !== undefined &&
    !reviewCountIsValid
  ) {
    warnings.push(
      'Provider review count is invalid.'
    )
  }

  if (!normalizedRetrievedAt) {
    warnings.push(
      'Retrieval timestamp was invalid; current time was substituted.'
    )
  }

  warnings.push(
    'Product identity and retailer claims have not been independently verified.'
  )

  return {
    id: generateListingId(
      item,
      retailer,
      condition
    ),

    provider: 'SERPAPI',

    providerProductId,

    title,

    retailer,
    pricing,
    condition,
    identity,
    match,

    productUrl,
    imageUrl,

    imageUrls,
    description,
    additionalInformation,
    hasMultipleSources,

    rating,

    reviewCount,

    deliveryInformation,

    retrievedAt:
      normalizedRetrievedAt ?? new Date().toISOString(),

    verificationStatus: 'UNVERIFIED',

    eligibleForPriceComparison: false,

    isSample: false,

    warnings: [...new Set(warnings)],
  }
}

export function normalizeListings(
  items: SerpApiShoppingItem[],
  query: string,
  retrievedAt: string
): NormalizedListing[] {
  const uniqueListings = new Map<
    string,
    NormalizedListing
  >()

  for (const item of items) {
    const listing = normalizeListing(
      item,
      query,
      retrievedAt
    )

    const existing = uniqueListings.get(listing.id)

    if (!existing) {
      uniqueListings.set(listing.id, listing)
      continue
    }

    // Prefer the duplicate with more useful provider information.
    const currentQuality =
      Number(currentHasPrice(existing)) +
      Number(existing.rating !== null) +
      Number(existing.reviewCount !== null) +
      Number(existing.productUrl !== null) +
      existing.imageUrls.length

    const newQuality =
      Number(currentHasPrice(listing)) +
      Number(listing.rating !== null) +
      Number(listing.reviewCount !== null) +
      Number(listing.productUrl !== null) +
      listing.imageUrls.length

    if (newQuality > currentQuality) {
      uniqueListings.set(listing.id, listing)
    }
  }

  return [...uniqueListings.values()]
}

function currentHasPrice(
  listing: NormalizedListing
): boolean {
  return listing.pricing.status === 'AVAILABLE' &&
    listing.pricing.price !== null
}