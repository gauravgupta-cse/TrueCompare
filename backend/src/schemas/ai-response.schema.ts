
import { z } from 'zod'

export const aiConfidenceSchema = z.enum([
  'HIGH',
  'MEDIUM',
  'LOW',
  'NOT_EVALUATED',
])

export const aiGeneratedResponseSchema = z
  .object({
    answer: z.string().trim().min(1).max(6000),

    evidenceClaimIds: z
      .array(z.string().trim().min(1).max(100))
      .max(20),

    missingInfo: z
      .array(z.string().trim().min(1).max(500))
      .max(20),
  })
  .strict()

export const evidenceCitationSchema = z
  .object({
    claimId: z.string().min(1),

    sourceName: z.string().min(1),

    exactQuote: z.string().min(1),

    url: z
      .string()
      .url()
      .refine(
        (value) =>
          value.startsWith('https://') ||
          value.startsWith('http://'),
        'Invalid source URL protocol',
      )
      .nullable(),
  })
  .strict()

export const aiResponseSchema = z
  .object({
    answer: z.string().trim().min(1).max(6000),

    evidence: z.array(evidenceCitationSchema).max(20),

    confidence: aiConfidenceSchema,

    missingInfo: z
      .array(z.string().trim().min(1).max(500))
      .max(20),
  })
  .strict()

export type AIGeneratedResponse = z.infer<
  typeof aiGeneratedResponseSchema
>

export type EvidenceCitation = z.infer<
  typeof evidenceCitationSchema
>

export type AIResponse = z.infer<
  typeof aiResponseSchema
>

export type AIConfidence = z.infer<
  typeof aiConfidenceSchema
>
