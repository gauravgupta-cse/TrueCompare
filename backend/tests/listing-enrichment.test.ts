
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  normalizeListing,
} from '../src/discovery/listing-normalizer.js'

import {
  productCandidateSchema,
} from '../src/schemas/product-candidate.schema.js'

const timestamp = '2026-12-19T00:00:00.000Z'

const sampleItem = {
  title: 'Samsung Galaxy S25 256GB Storage',
  source: 'Amazon.in',
  price: '\u20B979,999',
  extracted_price: 79999,
}

const query = 'Samsung Galaxy S25 256GB'

// IMAGE EXTRACTION TESTS

test('Extracts multiple product images', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnail: 'https://example.com/main.jpg',
      thumbnails: [
        'https://example.com/back.jpg',
        'https://example.com/side.jpg',
      ],
    },
    query,
    timestamp
  )

  assert.equal(result.imageUrls.length, 3)

  assert.equal(
    result.imageUrl,
    'https://example.com/main.jpg'
  )
})

test('Removes duplicate product images', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnail: 'https://example.com/main.jpg',
      thumbnails: [
        'https://example.com/main.jpg',
        'https://example.com/back.jpg',
        'https://example.com/back.jpg',
      ],
    },
    query,
    timestamp
  )

  assert.equal(result.imageUrls.length, 2)
})

test('Rejects invalid and insecure image URLs', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnail: 'http://example.com/main.jpg',
      thumbnails: [
        'not-a-url',
        'javascript:alert(1)',
        'https://user:password@example.com/image.jpg',
        'https://example.com/valid.jpg',
      ],
    },
    query,
    timestamp
  )

  assert.deepEqual(result.imageUrls, [
    'https://example.com/valid.jpg',
  ])
})

test('Uses fallback image when thumbnail is missing', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnails: [
        'https://example.com/fallback.jpg',
      ],
    },
    query,
    timestamp
  )

  assert.equal(
    result.imageUrl,
    'https://example.com/fallback.jpg'
  )
})

test('Handles missing images safely', () => {
  const result = normalizeListing(
    sampleItem,
    query,
    timestamp
  )

  assert.equal(result.imageUrl, null)
  assert.deepEqual(result.imageUrls, [])
})

test('Limits product images to 20', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnails: Array.from(
        { length: 30 },
        (_, index) =>
          `https://example.com/image-${index}.jpg`
      ),
    },
    query,
    timestamp
  )

  assert.equal(result.imageUrls.length, 20)
})

// DESCRIPTION TESTS

test('Extracts product description', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      snippet: 'Example smartphone description.',
    },
    query,
    timestamp
  )

  assert.equal(
    result.description,
    'Example smartphone description.'
  )
})

test('Normalizes description whitespace', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      snippet: '  Example   product\n description  ',
    },
    query,
    timestamp
  )

  assert.equal(
    result.description,
    'Example product description'
  )
})

test('Handles missing or empty description', () => {
  const missing = normalizeListing(
    sampleItem,
    query,
    timestamp
  )

  const empty = normalizeListing(
    {
      ...sampleItem,
      snippet: '   ',
    },
    query,
    timestamp
  )

  assert.equal(missing.description, null)
  assert.equal(empty.description, null)
})

test('Limits description length', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      snippet: 'A'.repeat(6000),
    },
    query,
    timestamp
  )

  assert.equal(result.description?.length, 5000)
})

// ADDITIONAL INFORMATION TESTS

test('Extracts additional listing information', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      extensions: [
        'Example display information',
        'Example battery information',
        'Free delivery',
      ],
    },
    query,
    timestamp
  )

  assert.deepEqual(
    result.additionalInformation,
    [
      'Example display information',
      'Example battery information',
      'Free delivery',
    ]
  )
})

test('Removes duplicate and empty information', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      extensions: [
        'Free delivery',
        'free delivery',
        '  Free   delivery  ',
        '',
        '   ',
        'Example warranty',
      ],
    },
    query,
    timestamp
  )

  assert.deepEqual(
    result.additionalInformation,
    [
      'Free delivery',
      'Example warranty',
    ]
  )
})

test('Handles missing additional information', () => {
  const result = normalizeListing(
    sampleItem,
    query,
    timestamp
  )

  assert.deepEqual(
    result.additionalInformation,
    []
  )
})

test('Limits additional information entries', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      extensions: Array.from(
        { length: 60 },
        (_, index) => `Information ${index}`
      ),
    },
    query,
    timestamp
  )

  assert.equal(
    result.additionalInformation.length,
    50
  )
})

test('Limits individual information length', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      extensions: ['A'.repeat(1500)],
    },
    query,
    timestamp
  )

  assert.equal(
    result.additionalInformation[0]?.length,
    1000
  )
})

// MULTIPLE SOURCES TESTS

test('Preserves true multiple sources indicator', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      multiple_sources: true,
    },
    query,
    timestamp
  )

  assert.equal(result.hasMultipleSources, true)
})

test('Preserves false multiple sources indicator', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      multiple_sources: false,
    },
    query,
    timestamp
  )

  assert.equal(result.hasMultipleSources, false)
})

test('Missing multiple sources remains unknown', () => {
  const result = normalizeListing(
    sampleItem,
    query,
    timestamp
  )

  assert.equal(result.hasMultipleSources, null)
})

// VERIFICATION AND COMPATIBILITY TESTS

test('Additional data does not imply verification', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      snippet: 'Example product description',
      extensions: ['Example specification'],
      multiple_sources: true,
    },
    query,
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

  assert.ok(
    result.warnings.some(
      warning =>
        warning.includes('provider-reported')
    )
  )
})

test('Preserves existing price and identity data', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      snippet: 'Example description',
    },
    query,
    timestamp
  )

  assert.equal(result.pricing.price, 79999)
  assert.equal(result.pricing.currency, 'INR')
  assert.equal(result.retailer.retailer, 'AMAZON')
  assert.equal(result.identity.brand, 'Samsung')
  assert.equal(result.identity.storage, '256GB')
  assert.equal(result.match.status, 'POSSIBLE')
})

test('Expanded listing passes candidate schema', () => {
  const result = normalizeListing(
    {
      ...sampleItem,
      thumbnail: 'https://example.com/main.jpg',
      thumbnails: [
        'https://example.com/back.jpg',
      ],
      snippet: 'Example description',
      extensions: ['Example information'],
      multiple_sources: true,
    },
    query,
    timestamp
  )

  const validation =
    productCandidateSchema.safeParse(result)

  assert.equal(validation.success, true)

  if (validation.success) {
    assert.equal(
      validation.data.imageUrls?.length,
      2
    )

    assert.equal(
      validation.data.description,
      'Example description'
    )

    assert.deepEqual(
      validation.data.additionalInformation,
      ['Example information']
    )

    assert.equal(
      validation.data.hasMultipleSources,
      true
    )
  }
})

test('Candidate schema rejects insecure additional images', () => {
  const result = normalizeListing(
    sampleItem,
    query,
    timestamp
  )

  const validation =
    productCandidateSchema.safeParse({
      ...result,
      imageUrls: [
        'http://example.com/image.jpg',
      ],
    })

  assert.equal(validation.success, false)
})
