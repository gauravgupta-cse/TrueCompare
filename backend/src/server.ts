
import app from './app.js'

import {
  env,
  isGeminiConfigured,
} from './config/env.js'

// Start HTTP server
const server = app.listen(env.PORT, () => {
  console.log('')
  console.log('====================================')
  console.log('     TRUECOMPARE BACKEND ACTIVE')
  console.log('====================================')
  console.log(`Environment : ${env.NODE_ENV}`)
  console.log(`Server URL  : http://localhost:${env.PORT}`)
  console.log(`Health API  : http://localhost:${env.PORT}/api/health`)
  console.log(`Frontend    : ${env.FRONTEND_ORIGIN}`)
  console.log(
    `Gemini AI   : ${
      isGeminiConfigured
        ? 'Configured'
        : 'Not configured'
    }`,
  )
  console.log('====================================')
  console.log('')
})

// Handle server startup errors
server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `[TrueCompare] Port ${env.PORT} is already in use.`,
    )
  } else {
    console.error(
      '[TrueCompare] Server failed to start:',
      error.code ?? 'UNKNOWN_ERROR',
    )
  }

  process.exit(1)
})

// Graceful shutdown
let isShuttingDown = false

function shutdown(signal: string) {
  if (isShuttingDown) return

  isShuttingDown = true

  console.log(
    `\n[TrueCompare] ${signal} received. Shutting down...`,
  )

  const timeout = setTimeout(() => {
    console.error(
      '[TrueCompare] Shutdown timed out.',
    )

    process.exit(1)
  }, 10000)

  timeout.unref()

  server.close((error) => {
    clearTimeout(timeout)

    if (error) {
      console.error(
        '[TrueCompare] Server shutdown failed.',
      )

      process.exit(1)
    }

    console.log(
      '[TrueCompare] Server closed successfully.',
    )

    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
