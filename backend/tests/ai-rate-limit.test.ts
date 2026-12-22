import test from 'node:test'
import assert from 'node:assert/strict'
import type { Request, Response, NextFunction } from 'express'
import { createAiRateLimit } from '../src/middleware/ai-rate-limit.js'

function request(ip: string): Request {
  return { ip, socket: { remoteAddress: ip } } as unknown as Request
}

function response() {
  const headers = new Map<string, string>()
  let statusCode = 200
  let body: unknown
  const res = {
    setHeader(name: string, value: string) { headers.set(name, value); return this },
    status(value: number) { statusCode = value; return this },
    json(value: unknown) { body = value; return this },
  }
  return { res: res as unknown as Response, headers, get statusCode() { return statusCode }, get body() { return body } }
}

test('allows the configured number of AI requests and then returns 429', () => {
  let now = 1_000
  const limit = createAiRateLimit({ maxRequests: 2, globalMaxRequests: 10, now: () => now })

  for (let i = 0; i < 2; i++) {
    let called = false
    limit(request('client-a'), response().res, (() => { called = true }) as NextFunction)
    assert.equal(called, true)
  }

  const result = response()
  let called = false
  limit(request('client-a'), result.res, (() => { called = true }) as NextFunction)
  assert.equal(called, false)
  assert.equal(result.statusCode, 429)
  assert.equal(result.headers.get('Retry-After'), '60')
  assert.equal((result.body as { error: { code: string } }).error.code, 'AI_RATE_LIMIT')

  now += 60_000
  let resetCalled = false
  limit(request('client-a'), response().res, (() => { resetCalled = true }) as NextFunction)
  assert.equal(resetCalled, true)
})

test('enforces the global AI request ceiling across clients', () => {
  const limit = createAiRateLimit({ maxRequests: 10, globalMaxRequests: 2, now: () => 5_000 })
  for (const ip of ['client-a', 'client-b']) {
    limit(request(ip), response().res, (() => {}) as NextFunction)
  }

  const result = response()
  let called = false
  limit(request('client-c'), result.res, (() => { called = true }) as NextFunction)
  assert.equal(called, false)
  assert.equal(result.statusCode, 429)
})
