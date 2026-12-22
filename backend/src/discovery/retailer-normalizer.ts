import type { Retailer } from '@truecompare/shared'

const retailerAliases: Record<string, Retailer> = {
  'amazon': 'AMAZON',
  'amazon.in': 'AMAZON',
  'amazon india': 'AMAZON',

  'flipkart': 'FLIPKART',
  'flipkart.com': 'FLIPKART',

  'myntra': 'MYNTRA',
  'myntra.com': 'MYNTRA',

  'croma': 'CROMA',
  'croma.com': 'CROMA',

  'reliance digital': 'RELIANCE_DIGITAL',
  'reliancedigital.in': 'RELIANCE_DIGITAL',

  'vijay sales': 'VIJAY_SALES',
  'vijaysales.com': 'VIJAY_SALES',
}

export interface NormalizedRetailer {
  retailer: Retailer
  retailerName: string
  isRecognized: boolean
}

function normalizeRetailerIdentifier(
  value: string
): string {
  const normalized = value
    .normalize('NFKC')
    .trim()
    .toLowerCase()

  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(normalized)
        ? normalized
        : `https://${normalized}`
    )

    if (
      url.protocol !== 'https:' &&
      url.protocol !== 'http:'
    ) {
      return normalized
    }

    if (url.username || url.password) {
      return normalized
    }

    return url.hostname
      .replace(/^www\./, '')
      .replace(/\.$/, '')
  } catch {
    return normalized
      .replace(/^www\./, '')
      .replace(/\s+/g, ' ')
  }
}

export function normalizeRetailer(
  source?: string | null
): NormalizedRetailer {
  const retailerName = source?.trim() || 'Unknown retailer'

  const normalized = normalizeRetailerIdentifier(
    retailerName
  )

  const retailer = Object.hasOwn(
    retailerAliases,
    normalized
  )
    ? retailerAliases[normalized]
    : 'OTHER'

  return {
    retailer,
    retailerName,
    isRecognized: retailer !== 'OTHER',
  }
}
