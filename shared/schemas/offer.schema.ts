import { z } from 'zod'

export const retailerSchema = z.enum([
  'AMAZON',
  'FLIPKART',
  'MYNTRA',
  'CROMA',
  'RELIANCE_DIGITAL',
  'VIJAY_SALES',
  'OFFICIAL_STORE',
  'OTHER',
])

export const availabilitySchema = z.enum([
  'IN_STOCK',
  'OUT_OF_STOCK',
  'PRE_ORDER',
  'UNKNOWN',
])

export const offerSchema = z.object({
  id: z.string().min(1),

  productId: z.string().min(1),

  retailer: retailerSchema,

  retailerName: z.string().min(1),

  sellerName: z.string().nullable().default(null),

  listingTitle: z.string().min(1),

  listingUrl: z.url().refine(
    (url) => url.startsWith('https://'),
    'Listing URL must use HTTPS'
  ).nullable().default(null),

  currency: z.literal('INR').default('INR'),

  price: z.number().positive().nullable(),

  originalPrice: z.number().positive()
    .nullable().default(null),

  shippingCost: z.number().nonnegative()
    .nullable().default(null),

  availability: availabilitySchema.default('UNKNOWN'),

  condition: z.enum([
    'NEW',
    'REFURBISHED',
    'USED',
    'UNKNOWN',
  ]).default('UNKNOWN'),

  matchStatus: z.enum([
    'EXACT',
    'POSSIBLE',
    'UNVERIFIED',
    'MISMATCH',
  ]).default('UNVERIFIED'),

  retrievalMethod: z.enum([
    'OFFICIAL_API',
    'AUTHORIZED_FEED',
    'PUBLIC_WEB',
    'MANUAL',
    'SAMPLE',
  ]),

  checkedAt: z.iso.datetime().nullable().default(null),

  isSample: z.boolean(),
}).refine(
  (offer) =>
    offer.isSample === (offer.retrievalMethod === 'SAMPLE'),
  {
    message: 'Sample status and retrieval method must agree',
    path: ['isSample'],
  }
)

export const offersSchema = z.array(offerSchema)

export type Retailer = z.infer<typeof retailerSchema>

export type Availability = z.infer<
  typeof availabilitySchema
>

export type Offer = z.infer<typeof offerSchema>