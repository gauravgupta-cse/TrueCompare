import { z } from 'zod'

export const sourceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),

  type: z.enum([
    'BRAND',
    'LAB_TEST',
    'REVIEWER',
  ]),

  url: z.url().nullable(),

  publishedAt: z.iso.datetime().nullable(),

  disclosureStatus: z.enum([
    'VISIBLE',
    'NOT_VISIBLE',
    'NOT_APPLICABLE',
  ]),

  independenceGroup: z.string().min(1),

  isSample: z.boolean(),
})

export const claimSchema = z.object({
  id: z.string().min(1),

  phoneId: z.string().min(1),

  sourceId: z.string().min(1),

  specPath: z.string().min(1),

  value: z.union([
    z.string(),
    z.number(),
    z.boolean(),
  ]),

  exactQuote: z.string().min(1),

  timestamp: z.string().nullable(),

  isSample: z.boolean(),
})

export const sourcesSchema = z.array(sourceSchema)

export const claimsSchema = z.array(claimSchema)

export type Source = z.infer<typeof sourceSchema>

export type Claim = z.infer<typeof claimSchema>

export const verificationTierSchema = z.enum([
  'VERIFIED',
  'SINGLE_SOURCE',
  'CONFLICTING',
  'UNVERIFIED',
])

export type VerificationTier = z.infer<
  typeof verificationTierSchema
>