import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  PORT: z.coerce.number()
    .int()
    .min(1)
    .max(65535)
    .default(5000),

  NODE_ENV: z.enum([
    'development',
    'production',
    'test',
  ]).default('development'),

  FRONTEND_ORIGIN: z.url()
    .refine((value) => {
      const url = new URL(value)

      return (
        ['http:', 'https:'].includes(url.protocol) &&
        url.origin === value
      )
    }, 'Invalid frontend origin')
    .default('http://localhost:5173'),

  GEMINI_API_KEY: z.string()
    .trim()
    .default(''),

  GEMINI_MODEL: z.string()
    .trim()
    .default(''),

  SERPAPI_API_KEY: z.string()
    .trim()
    .default(''),
})

const validation = envSchema.safeParse(process.env)

if (!validation.success) {
  console.error(
    'Invalid environment configuration:',
    validation.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      code: issue.code,
    }))
  )

  process.exit(1)
}

export const env = Object.freeze(validation.data)

export const isGeminiConfigured =
  env.GEMINI_API_KEY.length > 0 &&
  env.GEMINI_MODEL.length > 0

export const isSerpApiConfigured =
  env.SERPAPI_API_KEY.length > 0

export const isProduction =
  env.NODE_ENV === 'production'
