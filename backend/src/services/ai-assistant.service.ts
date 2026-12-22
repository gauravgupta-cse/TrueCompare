
import {
  aiRequestSchema,
  type AIRequest,
} from '../schemas/ai-request.schema.js'

import {
  aiResponseSchema,
  type AIResponse,
} from '../schemas/ai-response.schema.js'

import {
  buildEvidenceContext,
} from './evidence-context.service.js'

import {
  generateAIAnswer,
} from './ai-generation.service.js'

import {
  verifyCitations,
} from './citation-verification.service.js'

import {
  calculateAIConfidence,
} from './ai-confidence.service.js'

export class AIAssistantError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AIAssistantError'
  }
}

export async function askAIAssistant(
  request: AIRequest,
): Promise<AIResponse> {
  // Step 1: Validate request
  const requestValidation =
    aiRequestSchema.safeParse(request)

  if (!requestValidation.success) {
    throw new AIAssistantError(
      'INVALID_AI_REQUEST',
      'The AI request is invalid.',
    )
  }

  // Step 2: Build trusted evidence context
  const context = buildEvidenceContext(
    requestValidation.data,
  )

  // Step 3: Avoid unnecessary API calls
  if (context.evidence.length === 0) {
    return aiResponseSchema.parse({
      answer:
        'There is not enough eligible evidence available to answer your question reliably.',

      evidence: [],

      confidence: 'NOT_EVALUATED',

      missingInfo: [
        'Validated product evidence is required.',
      ],
    })
  }

  // Step 4: Generate structured AI response
  const generatedResponse =
    await generateAIAnswer(context)

  // Step 5: Verify all citations
  const citations = verifyCitations(
    generatedResponse,
    context,
  )

  // Step 6: Prevent unsupported answers
  if (citations.length === 0) {
    return aiResponseSchema.parse({
      answer:
        'I could not find sufficient supporting evidence to answer your question reliably.',

      evidence: [],

      confidence: 'NOT_EVALUATED',

      missingInfo: [
        'Relevant supporting evidence is required.',
      ],
    })
  }

  // Step 7: Calculate evidence confidence
  const confidence = calculateAIConfidence(
    context,
    citations,
  )

  // Step 8: Enforce sample data disclosure
  const answer = context.isSample
    ? `Sample simulation — not real purchasing advice.\n\n${generatedResponse.answer}`
    : generatedResponse.answer

  // Step 9: Prepare final response
  const finalResponse = {
    answer,

    evidence: citations,

    confidence,

    missingInfo: [
      ...new Set(generatedResponse.missingInfo),
    ],
  }

  // Step 10: Validate final response
  const responseValidation =
    aiResponseSchema.safeParse(finalResponse)

  if (!responseValidation.success) {
    throw new AIAssistantError(
      'INVALID_FINAL_RESPONSE',
      'The final AI response failed validation.',
    )
  }

  return responseValidation.data
}
