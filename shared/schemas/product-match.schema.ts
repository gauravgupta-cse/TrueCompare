import { z } from 'zod'
import { productCategorySchema } from './category.schema.js'
import { retailerSchema } from './offer.schema.js'

export const productIdentitySchema = z.object({
  name: z.string().min(1),

  brand: z.string().min(1),

  category: productCategorySchema,

  modelNumber: z.string().nullable().default(null),

  gtin: z.string()
    .regex(/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/)
    .nullable().default(null),

  variant: z.record(
    z.string(),
    z.string()
  ).default({}),
})

export const productListingSchema = z.object({
  id: z.string().min(1),

  retailer: retailerSchema,

  retailerProductId: z.string()
    .nullable().default(null),

  title: z.string().min(1),

  url: z.url().refine(
    (url) => url.startsWith('https://'),
    'Listing URL must use HTTPS'
  ),

  identity: productIdentitySchema,

  retrievedAt: z.iso.datetime()
    .nullable().default(null),

  isSample: z.boolean(),
})

export const matchStatusSchema = z.enum([
  'EXACT',
  'POSSIBLE',
  'UNVERIFIED',
  'MISMATCH',
])

export const matchFactorSchema = z.object({
  field: z.string().min(1),

  expected: z.string().nullable(),

  actual: z.string().nullable(),

  status: z.enum([
    'MATCH',
    'PARTIAL_MATCH',
    'MISMATCH',
    'UNKNOWN',
  ]),

  explanation: z.string(),
})

export const productMatchResultSchema = z.object({
  productId: z.string().min(1),

  listingId: z.string().min(1),

  status: matchStatusSchema,

  score: z.number().min(0).max(100),

  factors: z.array(matchFactorSchema),

  reasons: z.array(z.string()),

  missingFields: z.array(z.string()),

  isSample: z.boolean(),
})

export type ProductIdentity = z.infer<
  typeof productIdentitySchema
>

export type ProductListing = z.infer<
  typeof productListingSchema
>

export type MatchStatus = z.infer<
  typeof matchStatusSchema
>

export type MatchFactor = z.infer<
  typeof matchFactorSchema
>

export type ProductMatchResult = z.infer<
  typeof productMatchResultSchema
>