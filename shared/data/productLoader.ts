import rawProducts from './products.json' with { type: 'json' }

import {
  productsSchema,
  type Product,
} from '../schemas/product.schema.js'

import type {
  ProductCategory,
} from '../schemas/category.schema.js'

import { getCategoryConfig } from './categoryRegistry.js'

const validation = productsSchema.safeParse(rawProducts)

if (!validation.success) {
  throw new Error(
    `Invalid product data: ${validation.error.message}`
  )
}

export const products: Product[] = validation.data

const productIds = new Set<string>()

for (const product of products) {
  if (productIds.has(product.id)) {
    throw new Error(
      `Duplicate product ID: ${product.id}`
    )
  }

  productIds.add(product.id)

  const specificationKeys = new Set<string>()
  const config = getCategoryConfig(product.category)

  for (const spec of product.specifications) {
    if (specificationKeys.has(spec.key)) {
      throw new Error(
        `Duplicate specification ${spec.key} in ${product.id}`
      )
    }

    specificationKeys.add(spec.key)

    if (!config.groups.includes(spec.group)) {
      throw new Error(
        `Invalid specification group ${spec.group} in ${product.id}`
      )
    }
  }
}

export function getProductById(
  productId: string
): Product | undefined {
  return products.find(
    (product) => product.id === productId
  )
}

export function getProductsByCategory(
  category: ProductCategory
): Product[] {
  return products.filter(
    (product) => product.category === category
  )
}

export function searchProducts(
  query: string
): Product[] {
  const normalizedQuery = query.trim().toLowerCase()

  if (!normalizedQuery) {
    return []
  }

  const tokens = normalizedQuery.split(/\s+/)

  return products.filter((product) => {
    const searchableText = [
      product.name,
      product.brand,
      product.category,
      product.modelNumber ?? '',
      ...Object.values(product.variant),
    ].join(' ').toLowerCase()

    return tokens.every(
      (token) => searchableText.includes(token)
    )
  })
}

export function getAvailableCategories(): ProductCategory[] {
  return [...new Set(
    products.map((product) => product.category)
  )]
}

export function getSampleProducts(): Product[] {
  return products.filter(
    (product) => product.isSample
  )
}

export function getRealProducts(): Product[] {
  return products.filter(
    (product) => !product.isSample
  )
}