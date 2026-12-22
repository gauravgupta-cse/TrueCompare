import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  productCandidateSchema,
} from '../src/schemas/product-candidate.schema.js'

import {
  normalizeListing,
} from '../src/discovery/listing-normalizer.js'

function createCandidate() {

  return normalizeListing(
    {
      title: 'Samsung Galaxy S25 256GB Storage',
      product_id: 'test-product-001',
      source: 'Amazon.in',
      price: '₹79,999',
      extracted_price: 79999,
      product_link: 'https://example.com/product',
      thumbnail: 'https://example.com/image.jpg',
      rating: 4.5,
      reviews: 100,
    },
    'Samsung Galaxy S25 256GB',
    new Date().toISOString()
  )
}

test('accepts a valid product candidate', () => {

  const result = productCandidateSchema.safeParse(
    createCandidate()
  )

  assert.equal(result.success, true)
})

test('rejects verified candidate status', () => {

  const candidate = {
    ...createCandidate(),
    verificationStatus: 'VERIFIED',
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects candidate eligible for price comparison', () => {

  const candidate = {
    ...createCandidate(),
    eligibleForPriceComparison: true,
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects sample candidate in live discovery', () => {

  const candidate = {
    ...createCandidate(),
    isSample: true,
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects exact match without verification', () => {

  const original = createCandidate()

  const candidate = {
    ...original,
    match: {
      ...original.match,
      status: 'EXACT',
    },
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects negative candidate price', () => {

  const original = createCandidate()

  const candidate = {
    ...original,
    pricing: {
      ...original.pricing,
      price: -100,
    },
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects insecure candidate URL', () => {

  const candidate = {
    ...createCandidate(),
    productUrl: 'http://example.com/product',
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects URL containing credentials', () => {

  const candidate = {
    ...createCandidate(),
    productUrl: 'https://user:password@example.com/product',
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects invalid candidate rating', () => {

  const candidate = {
    ...createCandidate(),
    rating: 6,
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects invalid retrieval timestamp', () => {

  const candidate = {
    ...createCandidate(),
    retrievedAt: 'invalid-date',
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects available price without amount', () => {

  const original = createCandidate()

  const candidate = {
    ...original,
    pricing: {
      ...original.pricing,
      status: 'AVAILABLE',
      price: null,
    },
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})

test('rejects unsupported candidate currency', () => {

  const original = createCandidate()

  const candidate = {
    ...original,
    pricing: {
      ...original.pricing,
      currency: 'USD',
    },
  }

  assert.equal(
    productCandidateSchema.safeParse(candidate).success,
    false
  )
})