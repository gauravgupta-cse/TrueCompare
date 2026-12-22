
import { z } from 'zod'

import {
  retailerSchema,
} from '@truecompare/shared'

const nullableText = z.string().nullable()

const nullablePositiveNumber = z.number()
  .positive()
  .nullable()

const httpsUrl = z.url().refine(value => {
  try {
    const url = new URL(value)

    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}, 'Invalid HTTPS URL')

const nullableHttpsUrl = httpsUrl.nullable()

export const candidateRetailerSchema = z.object({
  retailer: retailerSchema,

  retailerName: z.string().min(1),

  isRecognized: z.boolean(),
})

export const candidatePriceSchema = z.object({
  price: nullablePositiveNumber,

  originalPrice: nullablePositiveNumber,

  currency: z.literal('INR').nullable(),

  discountPercentage: z.number()
    .min(0)
    .max(100)
    .nullable(),

  status: z.enum([
    'AVAILABLE',
    'MISSING',
    'INVALID',
    'UNSUPPORTED_CURRENCY',
    'INSTALLMENT',
    'INCONSISTENT',
    'AMBIGUOUS',
  ]),

  rawPrice: nullableText,

  warnings: z.array(z.string()),
}).superRefine((data, ctx) => {
  if (data.status === 'AVAILABLE') {
    if (data.price === null || data.currency !== 'INR') {
      ctx.addIssue({
        code: 'custom',
        message: 'Available price requires an INR amount.',
      })
    }
  } else if (
    data.price !== null ||
    data.currency !== null ||
    data.originalPrice !== null ||
    data.discountPercentage !== null
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Unavailable price must not contain normalized amounts.',
    })
  }

  if (
    data.originalPrice !== null &&
    data.price !== null &&
    data.originalPrice < data.price
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Original price cannot be lower than listed price.',
    })
  }
})

export const candidateConditionSchema = z.object({
  condition: z.enum([
    'NEW',
    'REFURBISHED',
    'USED',
    'UNKNOWN',
  ]),

  evidence: z.array(z.string()),

  warnings: z.array(z.string()),
})

export const candidateIdentitySchema = z.object({
  originalTitle: z.string(),

  normalizedTitle: z.string(),

  brand: nullableText,

  model: nullableText,

  edition: nullableText,

  ram: nullableText,

  storage: nullableText,

  connectivity: nullableText,

  warnings: z.array(z.string()),
})

export const candidateMatchFactorSchema = z.object({
  field: z.string().min(1),

  expected: nullableText,

  actual: nullableText,

  status: z.enum([
    'MATCH',
    'MISMATCH',
    'UNKNOWN',
  ]),
})

export const candidateMatchSchema = z.object({
  status: z.enum([
    'POSSIBLE',
    'UNVERIFIED',
    'MISMATCH',
  ]),

  score: z.number()
    .min(0)
    .max(100),

  factors: z.array(
    candidateMatchFactorSchema
  ),

  reasons: z.array(z.string()),

  missingFields: z.array(z.string()),
})

export const productCandidateSchema = z.object({
  id: z.string().min(1),

  provider: z.literal('SERPAPI'),

  providerProductId: nullableText,

  title: z.string().trim().min(1),

  retailer: candidateRetailerSchema,

  pricing: candidatePriceSchema,

  condition: candidateConditionSchema,

  identity: candidateIdentitySchema,

  match: candidateMatchSchema,

  productUrl: nullableHttpsUrl,

  imageUrl: nullableHttpsUrl,

  // Additional product images
  imageUrls: z.array(httpsUrl)
    .max(20)
    .optional(),

  // Provider-reported product description
  description: z.string()
    .trim()
    .min(1)
    .max(5000)
    .nullable()
    .optional(),

  // Additional unverified listing information
  additionalInformation: z.array(
    z.string()
      .trim()
      .min(1)
      .max(1000)
  )
    .max(50)
    .optional(),

  // Indicates whether provider reports multiple sources
  hasMultipleSources: z.boolean()
    .nullable()
    .optional(),

  rating: z.number()
    .min(0)
    .max(5)
    .nullable(),

  reviewCount: z.number()
    .int()
    .nonnegative()
    .nullable(),

  deliveryInformation: nullableText,

  retrievedAt: z.iso.datetime(),

  verificationStatus: z.literal('UNVERIFIED'),

  eligibleForPriceComparison: z.literal(false),

  isSample: z.literal(false),

  warnings: z.array(z.string()),
})

export const productCandidatesSchema = z.array(
  productCandidateSchema
)

export type ProductCandidate = z.infer<
  typeof productCandidateSchema
>

export type CandidateMatch = z.infer<
  typeof candidateMatchSchema
>

export type CandidatePrice = z.infer<
  typeof candidatePriceSchema
>
