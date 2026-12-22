import type {
  Request,
  Response,
  NextFunction,
} from 'express'

interface RateLimitEntry {

  count: number

  resetAt: number
}

const WINDOW_MS = 60 * 1000

const MAX_REQUESTS = 10

const MAX_TRACKED_CLIENTS = 5000

const GLOBAL_MAX_REQUESTS = 30

const clients =
  new Map<string, RateLimitEntry>()

let globalEntry: RateLimitEntry = {
  count: 0,
  resetAt: Date.now() + WINDOW_MS,
}

function removeExpiredClients(
  now: number
): void {

  for (const [key, entry] of clients) {

    if (now >= entry.resetAt) {
      clients.delete(key)
    }
  }
}

function rejectRequest(
  res: Response,
  resetAt: number,
  message: string
): void {

  const retryAfter = Math.max(
    1,
    Math.ceil((resetAt - Date.now()) / 1000)
  )

  res.setHeader(
    'Retry-After',
    String(retryAfter)
  )

  res.setHeader(
    'Cache-Control',
    'no-store'
  )

  res.status(429).json({

    success: false,

    error: {

      code: 'DISCOVERY_RATE_LIMIT',

      message,

      retryAfterSeconds: retryAfter,
    },
  })
}

export function discoveryRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {

  const now = Date.now()

  removeExpiredClients(now)

  const clientKey =
    req.ip ??
    req.socket.remoteAddress ??
    'unknown-client'

  // Reset global request window.

  if (now >= globalEntry.resetAt) {

    globalEntry = {
      count: 0,
      resetAt: now + WINDOW_MS,
    }
  }

  // Check global server request limit.

  if (
    globalEntry.count >= GLOBAL_MAX_REQUESTS
  ) {

    rejectRequest(
      res,
      globalEntry.resetAt,
      'Search service is busy. Please try again shortly.'
    )

    return
  }

  let entry = clients.get(clientKey)

  if (!entry) {

    // Bound memory usage.

    if (
      clients.size >= MAX_TRACKED_CLIENTS
    ) {

      rejectRequest(
        res,
        now + WINDOW_MS,
        'Search service capacity reached.'
      )

      return
    }

    entry = {

      count: 0,

      resetAt: now + WINDOW_MS,
    }

    clients.set(clientKey, entry)
  }

  // Check individual client request limit.

  if (entry.count >= MAX_REQUESTS) {

    rejectRequest(
      res,
      entry.resetAt,
      'Too many product searches. Please wait before trying again.'
    )

    return
  }

  entry.count++

  globalEntry.count++

  res.setHeader(
    'X-RateLimit-Limit',
    String(MAX_REQUESTS)
  )

  res.setHeader(
    'X-RateLimit-Remaining',
    String(
      Math.max(0, MAX_REQUESTS - entry.count)
    )
  )

  res.setHeader(
    'X-RateLimit-Reset',
    String(Math.ceil(entry.resetAt / 1000))
  )

  next()
}