import { z } from 'zod'

import {
  productSchema,
  offerSchema,
  retailerSchema,
} from '@truecompare/shared'

import {
  productCandidateSchema,
} from './product-candidate.schema.js'

export const discoveryProviderStatusSchema = z.enum([
  'SUCCESS',
  'NO_RESULTS',
  'UNAVAILABLE',
  'NOT_CONFIGURED',
  'RATE_LIMITED',
  'TIMEOUT',
  'ERROR',
])

export const discoveryProviderResultSchema = z.object({
  providerId: z.string().min(1),

  providerName: z.string().min(1),

  retailer: retailerSchema
    .nullable()
    .default(null),

  status: discoveryProviderStatusSchema,

  resultCount: z.number()
    .int()
    .nonnegative(),

  candidateCount: z.number()
    .int()
    .nonnegative()
    .default(0),

  durationMs: z.number().nonnegative(),

  message: z.string()
    .nullable()
    .default(null),
})

export const discoveredProductSchema = z.object({
  product: productSchema,

  offers: z.array(offerSchema)
    .default([]),

  relevanceScore: z.number()
    .min(0)
    .max(100),

  sourceUrls: z.array(
    z.url().refine(value => {
      const url = new URL(value)

      return (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password
      )
    }, 'Invalid HTTPS source URL')
  ).default([]),

}).superRefine((data, ctx) => {
  data.offers.forEach((offer, index) => {
    if (offer.productId !== data.product.id) {
      ctx.addIssue({
        code: 'custom',
        path: ['offers', index, 'productId'],
        message: 'Offer product ID does not match.',
      })
    }

    if (offer.isSample !== data.product.isSample) {
      ctx.addIssue({
        code: 'custom',
        path: ['offers', index, 'isSample'],
        message: 'Product and offer data modes must match.',
      })
    }
  })
})

export const discoveryResponseSchema = z.object({
  query: z.string().min(1),

  normalizedQuery: z.string().min(1),

  status: z.enum([
    'SUCCESS',
    'PARTIAL_SUCCESS',
    'NO_RESULTS',
    'UNAVAILABLE',
  ]),

  products: z.array(
    discoveredProductSchema
  ),

  candidates: z.array(
    productCandidateSchema
  ).default([]),

  providers: z.array(
    discoveryProviderResultSchema
  ),

  totalResults: z.number()
    .int()
    .nonnegative(),

  totalCandidates: z.number()
    .int()
    .nonnegative()
    .default(0),

  searchedAt: z.iso.datetime(),

  durationMs: z.number().nonnegative(),

  warnings: z.array(z.string())
    .default([]),

}).superRefine((data, ctx) => {
  if (data.totalResults !== data.products.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['totalResults'],
      message: 'Product result count does not match.',
    })
  }

  if (
    data.totalCandidates !== data.candidates.length
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['totalCandidates'],
      message: 'Candidate result count does not match.',
    })
  }

  const candidateIds = new Set<string>()

  data.candidates.forEach((candidate, index) => {
    if (candidateIds.has(candidate.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['candidates', index, 'id'],
        message: 'Duplicate candidate ID.',
      })
    }

    candidateIds.add(candidate.id)
  })
})

export type DiscoveryProviderStatus = z.infer<
  typeof discoveryProviderStatusSchema
>

export type DiscoveryProviderResult = z.infer<
  typeof discoveryProviderResultSchema
>

export type DiscoveredProduct = z.infer<
  typeof discoveredProductSchema
>

export type DiscoveryResponse = z.infer<
  typeof discoveryResponseSchema
>