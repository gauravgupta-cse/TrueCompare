
import { GoogleGenAI } from '@google/genai'

import {
  env,
  isGeminiConfigured,
} from '../config/env.js'

let geminiClient: GoogleGenAI | null = null

// Initialize Gemini only when required
export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured) {
    throw new Error('GEMINI_NOT_CONFIGURED')
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      vertexai: false,
    })
  }

  return geminiClient
}

// Return safe configuration information
export function getGeminiStatus() {
  return {
    provider: 'Gemini',
    configured: isGeminiConfigured,
    model: env.GEMINI_MODEL || null,
  }
}

// Test Gemini API connectivity
export async function testGeminiConnection() {
  const client = getGeminiClient()

  const response = await client.models.generateContent({
    model: env.GEMINI_MODEL,

    contents:
      'Reply with exactly: TRUECOMPARE_AI_CONNECTED',

    config: {
      temperature: 0,
      maxOutputTokens: 256,
    },
  })

  const text = response.text?.trim()

  if (text !== 'TRUECOMPARE_AI_CONNECTED') {
    throw new Error('GEMINI_UNEXPECTED_RESPONSE')
  }

  return {
    success: true,
    provider: 'Gemini',
    model: env.GEMINI_MODEL,
    message: text,
  }
}
