import type { Request, Response, NextFunction } from 'express'

interface RateLimitEntry {
  count: number
  resetAt: number
}

interface AiRateLimitOptions {
  windowMs?: number
  maxRequests?: number
  globalMaxRequests?: number
  maxTrackedClients?: number
  now?: () => number
}

/**
 * In-memory guard for the paid AI endpoint. Use a shared store (for example,
 * Redis) when deploying multiple backend instances.
 */
export function createAiRateLimit(options: AiRateLimitOptions = {}) {
  const windowMs = options.windowMs ?? 60_000
  const maxRequests = options.maxRequests ?? 5
  const globalMaxRequests = options.globalMaxRequests ?? 30
  const maxTrackedClients = options.maxTrackedClients ?? 5_000
  const now = options.now ?? Date.now
  const clients = new Map<string, RateLimitEntry>()
  let global: RateLimitEntry = { count: 0, resetAt: now() + windowMs }

  return function aiRateLimit(req: Request, res: Response, next: NextFunction): void {
    const currentTime = now()

    for (const [key, entry] of clients) {
      if (currentTime >= entry.resetAt) clients.delete(key)
    }

    if (currentTime >= global.resetAt) {
      global = { count: 0, resetAt: currentTime + windowMs }
    }

    const clientKey = req.ip ?? req.socket.remoteAddress ?? 'unknown-client'
    let client = clients.get(clientKey)

    const reject = (resetAt: number, message: string) => {
      const retryAfter = Math.max(1, Math.ceil((resetAt - currentTime) / 1000))
      res.setHeader('Retry-After', String(retryAfter))
      res.setHeader('Cache-Control', 'no-store')
      res.status(429).json({
        success: false,
        error: { code: 'AI_RATE_LIMIT', message, retryAfterSeconds: retryAfter },
      })
    }

    if (global.count >= globalMaxRequests) {
      reject(global.resetAt, 'AI service is busy. Please try again shortly.')
      return
    }

    if (!client) {
      if (clients.size >= maxTrackedClients) {
        reject(currentTime + windowMs, 'AI service capacity reached. Please try again later.')
        return
      }
      client = { count: 0, resetAt: currentTime + windowMs }
      clients.set(clientKey, client)
    }

    if (client.count >= maxRequests) {
      reject(client.resetAt, 'Too many AI requests. Please wait before trying again.')
      return
    }

    client.count++
    global.count++
    res.setHeader('X-RateLimit-Limit', String(maxRequests))
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - client.count)))
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(client.resetAt / 1000)))
    next()
  }
}

export const aiRateLimit = createAiRateLimit()
