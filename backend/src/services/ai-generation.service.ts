
import { getGeminiClient } from './gemini.service.js'

import { env } from '../config/env.js'

import {
  AI_SYSTEM_INSTRUCTION,
  buildAIPrompt,
} from './ai-prompt.service.js'

import type {
  EvidenceContext,
} from './evidence-context.service.js'

import {
  aiGeneratedResponseSchema,
  type AIGeneratedResponse,
} from '../schemas/ai-response.schema.js'

export class AIGenerationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AIGenerationError'
  }
}

export async function generateAIAnswer(
  context: EvidenceContext,
): Promise<AIGeneratedResponse> {
  const client = getGeminiClient()

  const prompt = buildAIPrompt(context)

  const response = await client.models.generateContent({
    model: env.GEMINI_MODEL,

    contents: prompt,

    config: {
      systemInstruction: AI_SYSTEM_INSTRUCTION,

      temperature: 0.2,

      maxOutputTokens: 2048,

      responseMimeType: 'application/json',

      responseSchema: {
        type: 'OBJECT',

        properties: {
          answer: {
            type: 'STRING',
            description:
              'Evidence-based explanation of the comparison',
          },

          evidenceClaimIds: {
            type: 'ARRAY',
            items: {
              type: 'STRING',
            },
            description:
              'Claim IDs supporting the answer',
          },

          missingInfo: {
            type: 'ARRAY',
            items: {
              type: 'STRING',
            },
            description:
              'Information missing from the evidence',
          },
        },

        required: [
          'answer',
          'evidenceClaimIds',
          'missingInfo',
        ],
      },
    },
  })

  const rawText = response.text?.trim()

  if (!rawText) {
    throw new AIGenerationError(
      'EMPTY_AI_RESPONSE',
      'The AI returned an empty response.',
    )
  }

  let parsedResponse: unknown

  try {
    parsedResponse = JSON.parse(rawText)
  } catch {
    throw new AIGenerationError(
      'INVALID_AI_JSON',
      'The AI returned invalid JSON.',
    )
  }

  const validation =
    aiGeneratedResponseSchema.safeParse(parsedResponse)

  if (!validation.success) {
    throw new AIGenerationError(
      'INVALID_AI_RESPONSE',
      'The AI response failed structure validation.',
    )
  }

  return validation.data
}
