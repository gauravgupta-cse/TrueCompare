import test from 'node:test'
import assert from 'node:assert/strict'

import {
  products,
  productSchema,
  offerSchema,
  productCategorySchema,
  categoryRegistry,
  getProductById,
  getProductsByCategory,
  searchProducts,
  getAvailableCategories,
  getSampleProducts,
  getRealProducts,
} from '../dist/index.js'

test('Load all sample products', () => {
  assert.equal(products.length, 3)
})

test('Reject invalid product category', () => {
  assert.equal(
    productCategorySchema.safeParse('INVALID').success,
    false
  )
})

test('Registry supports all 18 categories', () => {
  assert.equal(Object.keys(categoryRegistry).length, 18)

  for (const category of productCategorySchema.options) {
    assert.ok(categoryRegistry[category])
  }
})

test('Find product by ID', () => {
  const product = getProductById('sample-smartphone-001')

  assert.ok(product)
  assert.equal(product.category, 'SMARTPHONE')
})

test('Unknown product returns undefined', () => {
  assert.equal(getProductById('unknown'), undefined)
})

test('Filter laptops', () => {
  assert.equal(getProductsByCategory('LAPTOP').length, 1)
})

test('Filter earbuds', () => {
  assert.equal(getProductsByCategory('EARBUDS').length, 1)
})

test('Search products by name', () => {
  assert.equal(searchProducts('laptop').length, 1)
})

test('Search is case insensitive', () => {
  assert.equal(searchProducts('LAPTOP').length, 1)
})

test('Empty search returns no products', () => {
  assert.equal(searchProducts('   ').length, 0)
})

test('Unknown search returns no products', () => {
  assert.equal(searchProducts('unknown-device').length, 0)
})

test('Available categories are correct', () => {
  assert.deepEqual(
    getAvailableCategories().sort(),
    ['EARBUDS', 'LAPTOP', 'SMARTPHONE']
  )
})

test('Separate sample and real products', () => {
  assert.equal(getSampleProducts().length, 3)
  assert.equal(getRealProducts().length, 0)
})

test('Reject product with invalid category', () => {
  const invalidProduct = {
    ...products[0],
    category: 'INVALID',
  }

  assert.equal(
    productSchema.safeParse(invalidProduct).success,
    false
  )
})

const sampleOffer = {
  id: 'sample-offer-001',
  productId: 'sample-smartphone-001',
  retailer: 'AMAZON',
  retailerName: 'Amazon',
  listingTitle: 'Sample Smartphone X1',
  price: 24999,
  retrievalMethod: 'SAMPLE',
  isSample: true,
}

test('Accept valid sample offer', () => {
  assert.equal(
    offerSchema.safeParse(sampleOffer).success,
    true
  )
})

test('Reject negative price', () => {
  assert.equal(
    offerSchema.safeParse({
      ...sampleOffer,
      price: -100,
    }).success,
    false
  )
})

test('Accept unavailable price', () => {
  assert.equal(
    offerSchema.safeParse({
      ...sampleOffer,
      price: null,
    }).success,
    true
  )
})

test('Reject inconsistent sample status', () => {
  assert.equal(
    offerSchema.safeParse({
      ...sampleOffer,
      isSample: false,
    }).success,
    false
  )
})