
import {
  getGeminiStatus,
  testGeminiConnection,
} from '../services/gemini.service.js'

async function main() {
  console.log('\n====================================')
  console.log(' TRUECOMPARE GEMINI CONNECTIVITY')
  console.log('====================================\n')

  const status = getGeminiStatus()

  console.log(`Provider   : ${status.provider}`)
  console.log(`Model      : ${status.model}`)
  console.log(`Configured : ${status.configured}`)

  if (!status.configured) {
    console.error('\nFAILED: Gemini is not configured.')
    process.exitCode = 1
    return
  }

  console.log('\nSending test request...')

  const startTime = Date.now()

  try {
    const result = await testGeminiConnection()

    console.log('\nSUCCESS: Gemini API connected!')
    console.log(`Response : ${result.message}`)
    console.log(`Latency  : ${Date.now() - startTime} ms`)
  } catch (error: unknown) {
    const apiError = error as {
      status?: number
      code?: string | number
    }

    console.error('\nFAILED: Gemini connectivity test.')

    const statusCode = apiError?.status ?? apiError?.code

    console.error(
      `Error code: ${statusCode ?? 'UNKNOWN'}`,
    )

    switch (Number(statusCode)) {
      case 400:
        console.error('Check API key and request configuration.')
        break

      case 401:
      case 403:
        console.error('Check API key and project permissions.')
        break

      case 404:
        console.error('Model not found or unavailable.')
        break

      case 429:
        console.error('Rate limit or quota exceeded.')
        break

      case 503:
        console.error('Gemini service temporarily unavailable.')
        break

      default:
        console.error('Check model configuration and connectivity.')
    }

    process.exitCode = 1
  }

  console.log('\n====================================')
}

void main()
