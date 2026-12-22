import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  normalizeRetailer,
} from '../src/discovery/retailer-normalizer.js'

import {
  normalizePrice,
} from '../src/discovery/price-normalizer.js'

import {
  normalizeCondition,
} from '../src/discovery/condition-normalizer.js'

import {
  extractProductIdentity,
} from '../src/discovery/identity-extractor.js'

import {
  matchProductListing,
} from '../src/discovery/product-matcher.js'

import {
  normalizeListing,
  normalizeListings,
} from '../src/discovery/listing-normalizer.js'

const timestamp = '2026-12-19T00:00:00.000Z'

const sampleItem = {
  title: 'Samsung Galaxy S25 256GB Storage',
  source: 'Amazon.in',
  price: '₹79,999',
  extracted_price: 79999,
}

// RETAILER TESTS

test('Recognizes Amazon India', () => {
  assert.equal(
    normalizeRetailer('Amazon.in').retailer,
    'AMAZON'
  )
})

test('Recognizes Flipkart', () => {
  assert.equal(
    normalizeRetailer('Flipkart').retailer,
    'FLIPKART'
  )
})

test('Unknown retailer remains OTHER', () => {
  assert.equal(
    normalizeRetailer('revibe.me').retailer,
    'OTHER'
  )
})

test('Missing retailer is not recognized', () => {
  assert.equal(
    normalizeRetailer().isRecognized,
    false
  )
})

test('Rejects misleading retailer alias', () => {
  assert.equal(
    normalizeRetailer('fake-amazon.in').retailer,
    'OTHER'
  )
})

// PRICE TESTS

test('Normalizes INR price', () => {
  const result = normalizePrice({
    ...sampleItem,
    price: '₹88,117.70',
    extracted_price: 88117.70,
  })

  assert.equal(result.price, 88117.70)
  assert.equal(result.status, 'AVAILABLE')
})

test('recognizes the actual Indian rupee symbol', () => {
  const result = normalizePrice({
    title: 'Test Product',
    price: String.fromCharCode(0x20B9) + '79,999',
    extracted_price: 79999,
  })

  assert.equal(result.status, 'AVAILABLE')
  assert.equal(result.price, 79999)
  assert.equal(result.currency, 'INR')
})
test('rejects incorrectly grouped INR prices', () => {
  for (const price of ['₹79,99', '₹7,9,999', '₹79,999.999']) {
    const result = normalizePrice({
      title: 'Test Product',
      price,
    })

    assert.equal(result.status, 'INVALID', price)
    assert.equal(result.price, null, price)
  }
})

test('accepts valid Indian price grouping', () => {
  for (const [price, expected] of [
    ['₹79,999', 79999],
    ['₹79999', 79999],
    ['₹79,999.50', 79999.5],
  ] as const) {
    const result = normalizePrice({
      title: 'Test Product',
      price,
    })

    assert.equal(result.status, 'AVAILABLE')
    assert.equal(result.price, expected)
  }
})
test('Rejects foreign currency', () => {
  const result = normalizePrice({
    title: 'Test Product',
    price: '$899',
  })

  assert.equal(
    result.status,
    'UNSUPPORTED_CURRENCY'
  )
})

test('Rejects installment price', () => {
  const result = normalizePrice({
    title: 'Test Product',
    price: '₹2,999/month',
  })

  assert.equal(result.status, 'INSTALLMENT')
  assert.equal(result.price, null)
})

test('Handles missing price', () => {
  const result = normalizePrice({
    title: 'Test Product',
  })

  assert.equal(result.status, 'MISSING')
  assert.equal(result.price, null)
})

test('Rejects zero price', () => {
  const result = normalizePrice({
    title: 'Test Product',
    price: '₹0',
  })

  assert.equal(result.status, 'INVALID')
})

test('Rejects inconsistent extracted price', () => {
  const result = normalizePrice({
    ...sampleItem,
    extracted_price: 50000,
  })

  assert.equal(result.status, 'INCONSISTENT')
})

test('Calculates reported discount', () => {
  const result = normalizePrice({
    title: 'Test Product',
    price: '₹80,000',
    old_price: '₹100,000',
  })

  assert.equal(result.discountPercentage, 20)
})

test('Rejects ambiguous pricing', () => {
  const result = normalizePrice({
    ...sampleItem,
    installment: { amount: 2999 },
  })

  assert.equal(result.status, 'AMBIGUOUS')
})

// CONDITION TESTS

test('Recognizes refurbished product', () => {
  assert.equal(
    normalizeCondition({
      title: 'Samsung Galaxy S25 Renewed',
    }).condition,
    'REFURBISHED'
  )
})

test('Recognizes used product', () => {
  assert.equal(
    normalizeCondition({
      title: 'Samsung Galaxy S25 Pre-Owned',
    }).condition,
    'USED'
  )
})

test('Recognizes explicit new condition', () => {
  assert.equal(
    normalizeCondition({
      title: 'Samsung Galaxy S25 Brand New',
    }).condition,
    'NEW'
  )
})

test('Missing condition remains unknown', () => {
  assert.equal(
    normalizeCondition(sampleItem).condition,
    'UNKNOWN'
  )
})

test('Open-box condition remains unknown', () => {
  assert.equal(
    normalizeCondition({
      title: 'Samsung Galaxy S25 Open Box',
    }).condition,
    'UNKNOWN'
  )
})

test('Conflicting conditions remain unknown', () => {
  assert.equal(
    normalizeCondition({
      title: 'Samsung Galaxy S25 Brand New',
      second_hand_condition: 'Used',
    }).condition,
    'UNKNOWN'
  )
})

// IDENTITY TESTS

test('Extracts Galaxy Ultra edition', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 Ultra 5G'
  )

  assert.equal(result.brand, 'Samsung')
  assert.equal(result.model, 'Galaxy S25')
  assert.equal(result.edition, 'ULTRA')
  assert.equal(result.connectivity, '5G')
})

test('Extracts iPhone Pro Max edition', () => {
  const result = extractProductIdentity(
    'Apple iPhone 16 Pro Max'
  )

  assert.equal(result.model, 'iPhone 16')
  assert.equal(result.edition, 'PRO MAX')
})

test('Extracts explicitly labelled capacities', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 12GB RAM 256GB Storage'
  )

  assert.equal(result.ram, '12GB')
  assert.equal(result.storage, '256GB')
})

test('Infers a single unlabelled phone storage capacity', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 256GB'
  )

  assert.equal(result.storage, '256GB')
})

test('Does not infer storage from multiple unlabelled capacities', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 8GB 256GB'
  )

  assert.equal(result.storage, null)
})
test('Does not invent missing specifications', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25'
  )

  assert.equal(result.ram, null)
  assert.equal(result.storage, null)
})

test('Ambiguous capacity pair stays unconfirmed', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 8GB + 256GB'
  )

  assert.equal(result.ram, null)
  assert.equal(result.storage, null)
})

// MATCHING TESTS

test('Rejects wrong product edition', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25 256GB',
    'Samsung Galaxy S25 Ultra 256GB Storage'
  )

  assert.equal(result.status, 'MISMATCH')
})

test('Rejects wrong storage variant', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25 256GB',
    'Samsung Galaxy S25 128GB Storage'
  )

  assert.equal(result.status, 'MISMATCH')
})

test('Rejects accessories', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25',
    'Samsung Galaxy S25 Back Cover'
  )

  assert.equal(result.status, 'MISMATCH')
})

test('Rejects charger listings as phone products', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25',
    'Samsung Galaxy S25 25W Fast Charger'
  )

  assert.equal(result.status, 'MISMATCH')
})

test('Rejects earbuds listings as phone products', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25',
    'Samsung Galaxy S25 Wireless Earbuds'
  )

  assert.equal(result.status, 'MISMATCH')
})

test('Rejects phone holder listings as phone products', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25',
    'Samsung Galaxy S25 Mobile Holder'
  )

  assert.equal(result.status, 'MISMATCH')
})
test('Missing storage remains unverified', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25 256GB',
    'Samsung Galaxy S25'
  )

  assert.equal(result.status, 'UNVERIFIED')
})

test('Matching title is only a possible match', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25 256GB',
    'Samsung Galaxy S25 256GB Storage'
  )

  assert.equal(result.status, 'POSSIBLE')
})

test('Unsupported model remains unverified', () => {
  const result = matchProductListing(
    'Unknown Laptop X100',
    'Unknown Laptop X100'
  )

  assert.equal(result.status, 'UNVERIFIED')
})

// UNIFIED NORMALIZATION TESTS

test('Normalizes complete shopping listing', () => {
  const result = normalizeListing(
    sampleItem,
    'Samsung Galaxy S25 256GB',
    timestamp
  )

  assert.equal(result.retailer.retailer, 'AMAZON')
  assert.equal(result.pricing.price, 79999)
  assert.equal(result.match.status, 'POSSIBLE')
  assert.equal(result.isSample, false)
  assert.equal(result.retrievedAt, timestamp)
})

test('Never marks raw listing as verified', () => {
  const result = normalizeListing(
    sampleItem,
    sampleItem.title,
    timestamp
  )

  assert.equal(
    result.verificationStatus,
    'UNVERIFIED'
  )

  assert.equal(
    result.eligibleForPriceComparison,
    false
  )
})

test('Rejects insecure product URL', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      product_link: 'http://example.com/product',
    },
    sampleItem.title,
    timestamp
  )

  assert.equal(result.productUrl, null)
})

test('Rejects URL containing credentials', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      product_link:
        'https://user:password@example.com/product',
    },
    sampleItem.title,
    timestamp
  )

  assert.equal(result.productUrl, null)
})

test('Removes identical duplicate listings', () => {
  const results = normalizeListings(
    [sampleItem, sampleItem, sampleItem],
    sampleItem.title,
    timestamp
  )

  assert.equal(results.length, 1)
})

test('Preserves listings from different retailers', () => {
  const results = normalizeListings(
    [
      sampleItem,
      { ...sampleItem, source: 'Flipkart' },
    ],
    sampleItem.title,
    timestamp
  )

  assert.equal(results.length, 2)
})

test('normalizes retailer whitespace and casing', () => {
  const result = normalizeRetailer('  AMAZON.IN  ')
  assert.equal(result.retailer, 'AMAZON')
  assert.equal(result.isRecognized, true)
})
test('normalizes retailer compatibility characters', () => {
  const result = normalizeRetailer('Ａｍａｚｏｎ．ｉｎ')
  assert.equal(result.retailer, 'AMAZON')
})

test('recognizes Reliance Digital domain', () => {
  assert.equal(normalizeRetailer('reliancedigital.in').retailer, 'RELIANCE_DIGITAL')
})

test('recognizes Vijay Sales domain', () => {
  assert.equal(normalizeRetailer('www.vijaysales.com').retailer, 'VIJAY_SALES')
})

test('recognizes Myntra domain', () => {
  assert.equal(normalizeRetailer('www.myntra.com').retailer, 'MYNTRA')
})

test('recognizes reconditioned products', () => {
  assert.equal(normalizeCondition({ title: 'Samsung Galaxy S25 Reconditioned' }).condition, 'REFURBISHED')
})

test('recognizes remanufactured products', () => {
  assert.equal(normalizeCondition({ title: 'Remanufactured electronic device' }).condition, 'REFURBISHED')
})

test('recognizes second-hand condition from provider field', () => {
  assert.equal(normalizeCondition({
    title: 'Samsung Galaxy S25',
    second_hand_condition: 'Second-hand',
  }).condition, 'USED')
})

test('recognizes factory sealed products', () => {
  assert.equal(normalizeCondition({ title: 'Samsung Galaxy S25 Factory-Sealed' }).condition, 'NEW')
})

test('keeps demo unit condition unverified', () => {
  const result = normalizeCondition({ title: 'Samsung Galaxy S25 Demo Unit' })
  assert.equal(result.condition, 'UNKNOWN')
  assert.ok(result.warnings.length > 0)
})

test('rejects refurbished and used condition conflicts', () => {
  const result = normalizeCondition({
    title: 'Samsung Galaxy S25 Refurbished',
    second_hand_condition: 'Used',
  })

  assert.equal(result.condition, 'UNKNOWN')
  assert.ok(result.warnings.length > 0)
})

test('rejects refurbished and open box condition conflicts', () => {
  const result = normalizeCondition({
    title: 'Samsung Galaxy S25 Refurbished Open Box',
  })

  assert.equal(result.condition, 'UNKNOWN')
})

test('rejects used and open box condition conflicts', () => {
  const result = normalizeCondition({
    title: 'Samsung Galaxy S25 Used Open Box',
  })

  assert.equal(result.condition, 'UNKNOWN')
})
test('recognizes Amazon from HTTPS product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.amazon.in/dp/example').retailer,
    'AMAZON'
  )
})

test('recognizes Flipkart from product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.flipkart.com/product').retailer,
    'FLIPKART'
  )
})

test('recognizes Myntra from product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.myntra.com/product').retailer,
    'MYNTRA'
  )
})

test('recognizes Croma from product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.croma.com/product').retailer,
    'CROMA'
  )
})

test('recognizes Reliance Digital from product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.reliancedigital.in/product').retailer,
    'RELIANCE_DIGITAL'
  )
})

test('recognizes Vijay Sales from product URL', () => {
  assert.equal(
    normalizeRetailer('https://www.vijaysales.com/product').retailer,
    'VIJAY_SALES'
  )
})

test('rejects retailer names embedded in fake domains', () => {
  assert.equal(
    normalizeRetailer('https://fake-amazon.in/product').retailer,
    'OTHER'
  )
})

test('rejects retailer URLs containing credentials', () => {
  assert.equal(
    normalizeRetailer('https://amazon.in@evil.com/product').retailer,
    'OTHER'
  )
})
test('Infers storage when RAM is explicitly labelled in a capacity pair', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 8GB RAM + 256GB'
  )

  assert.equal(result.ram, '8GB')
  assert.equal(result.storage, '256GB')
})

test('Infers RAM when storage is explicitly labelled in a capacity pair', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 8GB + 256GB Storage'
  )

  assert.equal(result.ram, '8GB')
  assert.equal(result.storage, '256GB')
})

test('Keeps both capacities unknown when a pair has no labels', () => {
  const result = extractProductIdentity(
    'Samsung Galaxy S25 8GB + 256GB'
  )

  assert.equal(result.ram, null)
  assert.equal(result.storage, null)
})

test('Rejects listings with a different RAM configuration', () => {
  const result = matchProductListing(
    'Samsung Galaxy S25 12GB RAM 256GB Storage',
    'Samsung Galaxy S25 8GB RAM 256GB Storage'
  )

  assert.equal(result.status, 'MISMATCH')
})
// BATCH 3 REGRESSION TESTS

test('Ignores unrelated description condition mentions', () => {
  const result = normalizeCondition({
    title: 'Samsung Galaxy S25 256GB',
    snippet: 'Compare refurbished and used phones.',
    extensions: ['Brand new accessories available'],
  })

  assert.equal(result.condition, 'UNKNOWN')
})

test('Uses explicit title condition evidence', () => {
  const result = normalizeCondition({
    title: 'Samsung Galaxy S25 Refurbished',
    snippet: 'Brand new phone collection',
  })

  assert.equal(result.condition, 'REFURBISHED')
})

test('Price changes do not create a new listing identity', () => {
  const first = normalizeListing(
    { ...sampleItem, price: '\u20B979,999' },
    sampleItem.title,
    timestamp
  )

  const second = normalizeListing(
    { ...sampleItem, price: '\u20B989,999', extracted_price: 89999 },
    sampleItem.title,
    timestamp
  )

  assert.equal(first.id, second.id)
})

test('Retailer identity remains part of listing identity', () => {
  const amazon = normalizeListing(
    sampleItem,
    sampleItem.title,
    timestamp
  )

  const flipkart = normalizeListing(
    { ...sampleItem, source: 'Flipkart' },
    sampleItem.title,
    timestamp
  )

  assert.notEqual(amazon.id, flipkart.id)
})

test('Normalizes listing title whitespace and compatibility characters', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      title: '  \uFF33\uFF41\uFF4D\uFF53\uFF55\uFF4E\uFF47\u3000Galaxy S25   256GB Storage  ',
    },
    sampleItem.title,
    timestamp
  )

  assert.equal(
    result.title,
    'Samsung Galaxy S25 256GB Storage'
  )
})

test('Normalizes provider product ID whitespace', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      product_id: '  PRODUCT-123  ',
    },
    sampleItem.title,
    timestamp
  )

  assert.equal(result.providerProductId, 'PRODUCT-123')
})

test('Rejects invalid runtime rating and review values safely', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      rating: 6 as 4,
      reviews: -1 as 0,
    },
    sampleItem.title,
    timestamp
  )

  assert.equal(result.rating, null)
  assert.equal(result.reviewCount, null)
  assert.ok(result.warnings.some(
    warning => warning.includes('rating')
  ))
  assert.ok(result.warnings.some(
    warning => warning.includes('review count')
  ))
})

test('Substitutes invalid retrieval timestamps with valid ISO timestamps', () => {
  const result = normalizeListing(
    sampleItem,
    sampleItem.title,
    'not-a-valid-timestamp'
  )

  assert.ok(Number.isFinite(Date.parse(result.retrievedAt)))
  assert.ok(result.warnings.some(
    warning => warning.includes('timestamp')
  ))
})

test('Price updates are deduplicated while retaining the better listing data', () => {
  const results = normalizeListings(
    [
      sampleItem,
      {
        ...sampleItem,
        price: '\u20B979,999',
        rating: 4.5,
        reviews: 120,
        thumbnail: 'https://example.com/product.jpg',
      },
    ],
    sampleItem.title,
    timestamp
  )

  assert.equal(results.length, 1)
  assert.equal(results[0].rating, 4.5)
  assert.equal(results[0].reviewCount, 120)
})

test('Invalid timestamps do not change listing identity', () => {
  const first = normalizeListing(
    sampleItem,
    sampleItem.title,
    timestamp
  )

  const second = normalizeListing(
    sampleItem,
    sampleItem.title,
    'invalid'
  )

  assert.equal(first.id, second.id)
})

test('Converts parseable timestamps to canonical ISO format', () => {
  const result = normalizeListing(
    sampleItem,
    sampleItem.title,
    '2026-12-22 22:30:00'
  )

  assert.equal(
    result.retrievedAt,
    new Date('2026-12-22 22:30:00').toISOString()
  )

  assert.doesNotMatch(
    result.warnings.join(' '),
    /timestamp was invalid/
  )
})