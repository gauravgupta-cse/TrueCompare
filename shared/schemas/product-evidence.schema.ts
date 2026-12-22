import { z } from 'zod'
import { specificationValueSchema } from './product.schema.js'

export const productSourceSchema = z.object({
  id: z.string().min(1),

  name: z.string().min(1),

  type: z.enum([
    'OFFICIAL_BRAND',
    'RETAILER',
    'INDEPENDENT_LAB',
    'TECH_REVIEWER',
    'CUSTOMER_REVIEW',
    'DOCUMENTATION',
    'OTHER',
  ]),

  url: z.url().refine(
    (url) => url.startsWith('https://'),
    'Source URL must use HTTPS'
  ).nullable().default(null),

  publishedAt: z.iso.datetime()
    .nullable().default(null),

  retrievedAt: z.iso.datetime()
    .nullable().default(null),

  independenceGroup: z.string().min(1),

  sponsorshipStatus: z.enum([
    'SPONSORED',
    'NOT_SPONSORED',
    'UNKNOWN',
    'NOT_APPLICABLE',
  ]).default('UNKNOWN'),

  isSample: z.boolean(),
})

export const productClaimSchema = z.object({
  id: z.string().min(1),

  productId: z.string().min(1),

  sourceId: z.string().min(1),

  specificationKey: z.string().min(1),

  value: specificationValueSchema,

  unit: z.string().nullable().default(null),

  exactQuote: z.string().min(1),

  claimType: z.enum([
    'SPECIFICATION',
    'PERFORMANCE_TEST',
    'MANUFACTURER_CLAIM',
    'USER_EXPERIENCE',
    'OTHER',
  ]),

  extractedAt: z.iso.datetime()
    .nullable().default(null),

  validationStatus: z.enum([
    'PENDING',
    'VALIDATED',
    'REJECTED',
  ]).default('PENDING'),

  isSample: z.boolean(),
})

export const productVerificationTierSchema = z.enum([
  'VERIFIED',
  'SINGLE_SOURCE',
  'CONFLICTING',
  'UNVERIFIED',
])

export const productSourcesSchema = z.array(
  productSourceSchema
)

export const productClaimsSchema = z.array(
  productClaimSchema
)

export type ProductSource = z.infer<
  typeof productSourceSchema
>

export type ProductClaim = z.infer<
  typeof productClaimSchema
>

export type ProductVerificationTier = z.infer<
  typeof productVerificationTierSchema
>