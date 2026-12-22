import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'

import cors from 'cors'

import {
  env,
  isGeminiConfigured,
} from './config/env.js'

import aiRoutes from './routes/ai.routes.js'

import discoveryRoutes from './routes/discovery.routes.js'

import {
  registerDiscoveryProviders,
} from './discovery/providers/register-providers.js'

const app = express()

// Register discovery providers

registerDiscoveryProviders()

// Security configuration

app.disable('x-powered-by')

app.use(
  cors({
    origin: env.FRONTEND_ORIGIN,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: false,
  })
)

app.use(
  express.json({
    limit: '100kb',
  })
)

app.use((_req, res, next) => {

  res.setHeader(
    'X-Content-Type-Options',
    'nosniff'
  )

  res.setHeader(
    'X-Frame-Options',
    'DENY'
  )

  res.setHeader(
    'Referrer-Policy',
    'no-referrer'
  )

  next()
})

// Root endpoint

app.get('/', (_req, res) => {

  res.json({
    success: true,
    message: 'TrueCompare Backend API',
    version: '1.0.0',
  })
})

// Health endpoint

app.get('/api/health', (_req, res) => {

  res.json({
    success: true,
    service: 'TrueCompare Backend',
    status: 'healthy',
    version: '1.0.0',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),

    ai: {
      provider: 'Gemini',
      configured: isGeminiConfigured,
    },
  })
})

// API routes

app.use('/api/ai', aiRoutes)

app.use('/api/discovery', discoveryRoutes)

// Handle unknown routes

app.use((_req, res) => {

  res.status(404).json({
    success: false,
    code: 'ROUTE_NOT_FOUND',
    message: 'Requested route was not found.',
  })
})

// Global error handler

app.use((
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
) => {

  if (res.headersSent) {
    next(error)
    return
  }

  const errorType =
    typeof error === 'object' &&
    error !== null &&
    'type' in error
      ? error.type
      : undefined

  if (errorType === 'entity.parse.failed') {

    res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      message: 'Invalid JSON request body.',
    })

    return
  }

  if (errorType === 'entity.too.large') {

    res.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body is too large.',
    })

    return
  }

  console.error('Unhandled backend error.')

  res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred.',
  })
})

export default app
