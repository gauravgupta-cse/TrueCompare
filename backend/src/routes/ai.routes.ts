
import { Router } from 'express'
import type { Request, Response } from 'express'

import {
  aiRequestSchema,
} from '../schemas/ai-request.schema.js'

import {
  askAIAssistant,
  AIAssistantError,
} from '../services/ai-assistant.service.js'

import {
  EvidenceContextError,
} from '../services/evidence-context.service.js'

import {
  AIGenerationError,
} from '../services/ai-generation.service.js'

import {
  CitationVerificationError,
} from '../services/citation-verification.service.js'

import {
  isGeminiConfigured,
} from '../config/env.js'

import { aiRateLimit } from '../middleware/ai-rate-limit.js'

const router = Router()

router.post('/ask', aiRateLimit, async (req: Request, res: Response) => {
  // Step 1: Validate incoming request
  const validation = aiRequestSchema.safeParse(req.body)

  if (!validation.success) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Invalid AI assistant request.',
        details: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })

    return
  }

  // Step 2: Check Gemini configuration
  if (!isGeminiConfigured) {
    res.status(503).json({
      success: false,
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: 'AI assistant is currently unavailable.',
      },
    })

    return
  }

  try {
    // Step 3: Execute AI pipeline
    const result = await askAIAssistant(validation.data)

    // Step 4: Return validated response
    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (error: unknown) {
    // Handle invalid comparison context
    if (error instanceof EvidenceContextError) {
      res.status(
        error.code === 'PHONE_NOT_FOUND' ? 404 : 400,
      ).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      })

      return
    }

    // Handle invalid AI responses
    if (
      error instanceof AIGenerationError ||
      error instanceof CitationVerificationError ||
      error instanceof AIAssistantError
    ) {
      res.status(502).json({
        success: false,
        error: {
          code: error.code,
          message:
            'The AI could not produce a reliable response. Please try again.',
        },
      })

      return
    }

    // Handle provider API errors safely
    const status =
      typeof error === 'object' &&
      error !== null &&
      'status' in error
        ? Number(error.status)
        : null

    if (status === 429) {
      res.status(429).json({
        success: false,
        error: {
          code: 'AI_RATE_LIMIT',
          message:
            'AI usage limit reached. Please try again later.',
        },
      })

      return
    }

    if (status === 503) {
      res.status(503).json({
        success: false,
        error: {
          code: 'AI_UNAVAILABLE',
          message:
            'The AI provider is temporarily unavailable.',
        },
      })

      return
    }

    // Never expose API keys or raw provider errors
    console.error('AI assistant request failed', {
      providerStatus: status,
    })

    res.status(500).json({
      success: false,
      error: {
        code: 'AI_INTERNAL_ERROR',
        message:
          'Something went wrong while processing your question.',
      },
    })
  }
})

export default router
