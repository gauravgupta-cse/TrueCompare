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

export function normalizeRetailer(
  source?: string | null
): NormalizedRetailer {

  const retailerName = source?.trim() || 'Unknown retailer'

  const normalized = retailerName
    .normalize('NFKC')
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/\s+/g, ' ')
    .trim()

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