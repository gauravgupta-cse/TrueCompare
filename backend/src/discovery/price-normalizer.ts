import type {
  SerpApiShoppingItem,
} from '../schemas/serpapi-response.schema.js'

export type PriceStatus =
  | 'AVAILABLE'
  | 'MISSING'
  | 'INVALID'
  | 'UNSUPPORTED_CURRENCY'
  | 'INSTALLMENT'
  | 'INCONSISTENT'
  | 'AMBIGUOUS'

export interface NormalizedPrice {
  price: number | null
  originalPrice: number | null
  currency: 'INR' | null
  discountPercentage: number | null
  status: PriceStatus
  rawPrice: string | null
  warnings: string[]
}

function parseINR(value: string): number | null {
  const match = value.trim().match(
    /^(?:₹|INR\s*|Rs\.?\s*)((?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?)$/i
  )

  if (!match) return null

  const amount = Number(
    match[1].replace(/,/g, '')
  )

  return Number.isFinite(amount) && amount > 0
    ? amount
    : null
}

export function normalizePrice(
  item: SerpApiShoppingItem
): NormalizedPrice {

  const rawPrice = item.price?.trim() || null
  const warnings: string[] = []

  const createResult = (
    status: PriceStatus,
    price: number | null = null,
    originalPrice: number | null = null,
    discountPercentage: number | null = null
  ): NormalizedPrice => ({
    price,
    originalPrice,
    currency: price !== null ? 'INR' : null,
    discountPercentage,
    status,
    rawPrice,
    warnings,
  })

  if (!rawPrice) {
    return createResult('MISSING')
  }

  const installmentPattern =
    /\b(emi|installments?|monthly|per month)\b|\/\s*(mo|month)\b/i

  if (installmentPattern.test(rawPrice)) {
    warnings.push(
      'Displayed price appears to be an installment.'
    )

    return createResult('INSTALLMENT')
  }

  if (
    item.unit_price ||
    item.alternative_price != null ||
    item.installment != null
  ) {
    warnings.push(
      'Additional pricing information requires verification.'
    )

    return createResult('AMBIGUOUS')
  }

  if (!/^(₹|INR\b|Rs\.?\s)/i.test(rawPrice)) {
    warnings.push(
      'Indian currency could not be confirmed.'
    )

    return createResult('UNSUPPORTED_CURRENCY')
  }

  const price = parseINR(rawPrice)

  if (price === null) {
    return createResult('INVALID')
  }

  if (
    item.extracted_price !== undefined &&
    Math.abs(item.extracted_price - price) > 0.01
  ) {
    warnings.push(
      'Displayed and extracted prices do not match.'
    )

    return createResult('INCONSISTENT')
  }

  let originalPrice: number | null = null
  let discountPercentage: number | null = null

  if (item.old_price) {
    const parsedOriginalPrice = parseINR(
      item.old_price
    )

    if (
      parsedOriginalPrice !== null &&
      parsedOriginalPrice >= price &&
      (
        item.extracted_old_price === undefined ||
        Math.abs(
          item.extracted_old_price -
          parsedOriginalPrice
        ) <= 0.01
      )
    ) {
      originalPrice = parsedOriginalPrice

      discountPercentage = Math.round(
        ((originalPrice - price) /
          originalPrice) * 100
      )
    } else {
      warnings.push(
        'Original price could not be validated.'
      )
    }
  }

  return createResult(
    'AVAILABLE',
    price,
    originalPrice,
    discountPercentage
  )
}