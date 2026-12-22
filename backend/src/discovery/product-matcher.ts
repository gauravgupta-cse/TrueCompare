import {
  extractProductIdentity,
} from './identity-extractor.js'

export type ListingMatchStatus =
  | 'EXACT'
  | 'POSSIBLE'
  | 'UNVERIFIED'
  | 'MISMATCH'

export interface ListingMatchFactor {
  field: string
  expected: string | null
  actual: string | null
  status: 'MATCH' | 'MISMATCH' | 'UNKNOWN'
}

export interface ListingMatchResult {
  status: ListingMatchStatus
  score: number
  factors: ListingMatchFactor[]
  reasons: string[]
  missingFields: string[]
}

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function extractRequestedStorage(
  query: string
): string | null {

  const identity = extractProductIdentity(query)

  if (identity.storage) {
    return identity.storage
  }

  const capacities = [
    ...query.matchAll(
      /\b(\d+(?:\.\d+)?)\s*(GB|TB)\b/gi
    ),
  ]

  if (capacities.length !== 1) {
    return null
  }

  const amount = Number(capacities[0][1])
  const unit = capacities[0][2].toUpperCase()

  if (
    unit === 'TB' ||
    (unit === 'GB' && amount >= 64)
  ) {
    return `${amount}${unit}`
  }

  return null
}

export function matchProductListing(
  query: string,
  listingTitle: string
): ListingMatchResult {

  const expected = extractProductIdentity(query)

  const actual = extractProductIdentity(
    listingTitle
  )

  const factors: ListingMatchFactor[] = []
  const reasons: string[] = []
  const missingFields: string[] = []

  function compareField(
    field: string,
    expectedValue: string | null,
    actualValue: string | null
  ): void {

    if (!expectedValue) return

    if (!actualValue) {
      factors.push({
        field,
        expected: expectedValue,
        actual: null,
        status: 'UNKNOWN',
      })

      missingFields.push(field)
      return
    }

    const matches =
      normalize(expectedValue) ===
      normalize(actualValue)

    factors.push({
      field,
      expected: expectedValue,
      actual: actualValue,
      status: matches ? 'MATCH' : 'MISMATCH',
    })

    if (!matches) {
      reasons.push(`${field} does not match.`)
    }
  }

  compareField(
    'brand',
    expected.brand,
    actual.brand
  )

  compareField(
    'model',
    expected.model,
    actual.model
  )

  compareField(
    'edition',
    expected.edition,
    actual.edition
  )

  compareField(
    'ram',
    expected.ram,
    actual.ram
  )

  compareField(
    'storage',
    extractRequestedStorage(query),
    actual.storage
  )

  compareField(
    'connectivity',
    expected.connectivity,
    actual.connectivity
  )

  if (
    expected.model &&
    actual.model &&
    normalize(expected.model) ===
      normalize(actual.model) &&
    !expected.edition &&
    actual.edition
  ) {
    factors.push({
      field: 'edition',
      expected: null,
      actual: actual.edition,
      status: 'MISMATCH',
    })

    reasons.push(
      'Listing contains an additional model edition.'
    )
  }

  const accessoryPattern = /\b(case|cover|screen protector|tempered glass|replacement screen|back panel|dummy phone|charger|power adapter|charging cable|usb cable|phone holder|mobile holder|camera lens protector|lens protector|earphones?|headphones?|earbuds?|replacement battery|battery pack|charging dock|phone stand|protective film|camera protector|adapter cable)\b/i

  if (
    accessoryPattern.test(listingTitle) &&
    !accessoryPattern.test(query)
  ) {
    reasons.push(
      'Listing appears to describe an accessory.'
    )

    return {
      status: 'MISMATCH',
      score: 0,
      factors,
      reasons,
      missingFields,
    }
  }

  const matchedCount = factors.filter(
    factor => factor.status === 'MATCH'
  ).length

  const hasMismatch = factors.some(
    factor => factor.status === 'MISMATCH'
  )

  const score = factors.length > 0
    ? Math.round(
        (matchedCount / factors.length) * 100
      )
    : 0

  if (hasMismatch) {
    return {
      status: 'MISMATCH',
      score,
      factors,
      reasons,
      missingFields,
    }
  }

  if (!expected.model || !actual.model) {
    reasons.push(
      'Product model could not be established.'
    )

    return {
      status: 'UNVERIFIED',
      score,
      factors,
      reasons,
      missingFields,
    }
  }

  if (missingFields.length > 0) {
    reasons.push(
      'Required product identity fields are missing.'
    )

    return {
      status: 'UNVERIFIED',
      score,
      factors,
      reasons,
      missingFields,
    }
  }

  reasons.push(
    'Title-based identity matches; independent verification required.'
  )

  return {
    status: 'POSSIBLE',
    score,
    factors,
    reasons,
    missingFields,
  }
}