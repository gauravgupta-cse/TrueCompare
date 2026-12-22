import { z } from 'zod'

export const serpApiShoppingItemSchema = z.object({
  position: z.number().int().positive().optional(),

  title: z.string().trim().min(1),

  product_id: z.string().optional(),

  product_link: z.string().optional(),

  source: z.string().optional(),

  price: z.string().optional(),

  extracted_price: z.number()
    .nonnegative()
    .optional(),

  old_price: z.string().optional(),

  extracted_old_price: z.number()
    .nonnegative()
    .optional(),

  rating: z.number()
    .min(0)
    .max(5)
    .optional(),

  reviews: z.number()
    .int()
    .nonnegative()
    .optional(),

  thumbnail: z.string().optional(),

  thumbnails: z.array(z.string()).optional(),

  delivery: z.string().optional(),

  second_hand_condition: z.string().optional(),

  snippet: z.string().optional(),

  extensions: z.array(z.string()).optional(),

  multiple_sources: z.boolean().optional(),

  installment: z.unknown().optional(),

  alternative_price: z.unknown().optional(),

  unit_price: z.string().optional(),

  immersive_product_page_token:
    z.string().optional(),
})

export const serpApiResponseSchema = z.object({
  search_metadata: z.object({
    id: z.string().optional(),
    status: z.string().optional(),
    created_at: z.string().optional(),
    processed_at: z.string().optional(),
    total_time_taken: z.number().optional(),
  }).optional(),

  search_parameters: z.object({
    engine: z.string().optional(),
    q: z.string().optional(),
    gl: z.string().optional(),
    hl: z.string().optional(),
  }).optional(),

  shopping_results: z.array(z.unknown())
    .default([]),

  error: z.string().optional(),
})

export type SerpApiShoppingItem = z.infer<
  typeof serpApiShoppingItemSchema
>

export type SerpApiResponse = z.infer<
  typeof serpApiResponseSchema
>