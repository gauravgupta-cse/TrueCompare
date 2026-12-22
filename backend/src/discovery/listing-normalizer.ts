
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

    if (!validUrl) {
      continue
    }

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

    if (!information) {
      continue
    }

    const key = information.toLowerCase()

    if (!uniqueInformation.has(key)) {
      uniqueInformation.set(key, information)
    }

    if (
      uniqueInformation.size >= MAX_INFORMATION_ITEMS
    ) {
      break
    }
  }

  return [...uniqueInformation.values()]
}

function generateListingId(
  item: SerpApiShoppingItem
): string {

  const identity = JSON.stringify([
    item.product_id ?? null,
    item.title.trim(),
    item.source?.trim() ?? null,
    item.product_link ?? null,
    item.price ?? null,
    item.second_hand_condition ?? null,
  ])

  const hash = createHash('sha256')
    .update(identity)
    .digest('hex')

  return `serpapi-${hash.slice(0, 32)}`
}

export function normalizeListing(
  item: SerpApiShoppingItem,
  query: string,
  retrievedAt: string
): NormalizedListing {

  const retailer = normalizeRetailer(
    item.source
  )

  const pricing = normalizePrice(item)

  const condition = normalizeCondition(item)

  const identity = extractProductIdentity(
    item.title
  )

  const match = matchProductListing(
    query,
    item.title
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

  warnings.push(
    'Product identity and retailer claims have not been independently verified.'
  )

  return {
    id: generateListingId(item),

    provider: 'SERPAPI',

    providerProductId:
      item.product_id ?? null,

    title: item.title.trim(),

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

    rating: item.rating ?? null,

    reviewCount: item.reviews ?? null,

    deliveryInformation:
      item.delivery ?? null,

    retrievedAt,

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

    if (!uniqueListings.has(listing.id)) {
      uniqueListings.set(
        listing.id,
        listing
      )
    }
  }

  return [...uniqueListings.values()]
}
