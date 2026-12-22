import { z } from 'zod'

import {
  productCategorySchema,
  retailerSchema,
} from '@truecompare/shared'

export const discoveryRequestSchema = z.object({
  query: z.string()
    .trim()
    .min(2)
    .max(500),

  searchMode: z.enum([
    'PRODUCT_NAME',
    'PRODUCT_URL',
    'AI_QUERY',
  ]).default('PRODUCT_NAME'),

  category: productCategorySchema.optional(),

  retailers: z.array(retailerSchema)
    .max(8)
    .default([
      'AMAZON',
      'FLIPKART',
      'MYNTRA',
      'OFFICIAL_STORE',
      'CROMA',
      'RELIANCE_DIGITAL',
      'VIJAY_SALES',
    ]),

  minPrice: z.number()
    .nonnegative()
    .optional(),

  maxPrice: z.number()
    .positive()
    .optional(),

  limit: z.number()
    .int()
    .min(1)
    .max(30)
    .default(10),

  currency: z.literal('INR').default('INR'),

  country: z.literal('IN').default('IN'),

}).strict().superRefine((data, ctx) => {
  if (
    data.minPrice !== undefined &&
    data.maxPrice !== undefined &&
    data.minPrice > data.maxPrice
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['maxPrice'],
      message: 'Maximum price must be greater than or equal to minimum price',
    })
  }

  if (data.searchMode === 'PRODUCT_URL') {
    try {
      const url = new URL(data.query)

      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password
      ) {
        throw new Error('Invalid URL')
      }
    } catch {
      ctx.addIssue({
        code: 'custom',
        path: ['query'],
        message: 'A valid HTTPS product URL is required',
      })
    }
  }
})

export type DiscoveryRequest = z.infer<
  typeof discoveryRequestSchema
>