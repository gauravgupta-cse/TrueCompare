
import { z } from 'zod'

export const aiRequestSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(1, 'Question is required')
      .max(500, 'Question cannot exceed 500 characters'),

    firstPhoneId: z
      .string()
      .trim()
      .min(1, 'First phone ID is required')
      .max(100),

    secondPhoneId: z
      .string()
      .trim()
      .min(1, 'Second phone ID is required')
      .max(100),

    priority: z.enum([
      'Everyday',
      'Gaming',
      'Camera',
      'Battery',
      'Value',
    ]),
  })
  .strict()
  .refine(
    (data) => data.firstPhoneId !== data.secondPhoneId,
    {
      message: 'Please select two different phones',
      path: ['secondPhoneId'],
    },
  )

export type AIRequest = z.infer<typeof aiRequestSchema>
