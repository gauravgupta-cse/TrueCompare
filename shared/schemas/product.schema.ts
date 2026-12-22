import { z } from 'zod'
import { productCategorySchema } from './category.schema.js'

export const specificationValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
])

export const productSpecificationSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  group: z.string().min(1),
  value: specificationValueSchema,
  unit: z.string().nullable().default(null),
})

export const productImageSchema = z.object({
  url: z.url().refine(
    (url) => url.startsWith('https://'),
    'Image URL must use HTTPS'
  ),
  alt: z.string(),
  type: z.enum([
    'FRONT',
    'BACK',
    'SIDE',
    'ANGLE',
    'OTHER',
  ]),
})

export const productSchema = z.object({
  id: z.string().min(1),

  name: z.string().min(1),

  brand: z.string().min(1),

  category: productCategorySchema,

  modelNumber: z.string().nullable().default(null),

  description: z.string().default(''),

  variant: z.record(
    z.string(),
    z.string()
  ).default({}),

  images: z.array(productImageSchema).default([]),

  specifications: z.array(
    productSpecificationSchema
  ).default([]),

  officialUrl: z.url().refine(
    (url) => url.startsWith('https://'),
    'Official URL must use HTTPS'
  ).nullable().default(null),

  releaseDate: z.iso.date().nullable().default(null),

  lastUpdated: z.iso.datetime().nullable().default(null),

  isSample: z.boolean(),
})

export const productsSchema = z.array(productSchema)

export type Product = z.infer<typeof productSchema>

export type ProductSpecification = z.infer<
  typeof productSpecificationSchema
>

export type ProductImage = z.infer<
  typeof productImageSchema
>

export type SpecificationValue = z.infer<
  typeof specificationValueSchema
>