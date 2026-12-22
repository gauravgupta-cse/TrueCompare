
import { describe, it, expect } from 'vitest'

import {
  verifyEvidence,
  verifyPhoneEvidence,
} from './evidence.js'

import type {
  Claim,
  Source,
} from '../schemas/evidence.schema.js'

import {
  claims,
  sources,
} from '../data/evidenceLoader.js'

const phoneId = 'sample-phone-a'
const specPath = 'battery.capacityMah'

function createSource(
  overrides: Partial<Source> = {},
): Source {
  return {
    id: 'source-1',
    name: 'Test Source',
    type: 'LAB_TEST',
    url: null,
    publishedAt: null,
    disclosureStatus: 'NOT_VISIBLE',
    independenceGroup: 'group-1',
    isSample: true,
    ...overrides,
  }
}

function createClaim(
  overrides: Partial<Claim> = {},
): Claim {
  return {
    id: 'claim-1',
    phoneId,
    sourceId: 'source-1',
    specPath,
    value: 5000,
    exactQuote: 'TEST: Battery capacity is 5000 mAh.',
    timestamp: null,
    isSample: true,
    ...overrides,
  }
}

describe('Evidence Verification Engine', () => {
  it('verifies agreement between two independent sources', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim(),
        createClaim({
          id: 'claim-2',
          sourceId: 'source-2',
        }),
      ],
      [
        createSource(),
        createSource({
          id: 'source-2',
          independenceGroup: 'group-2',
        }),
      ],
      'SAMPLE',
    )

    expect(result.tier).toBe('VERIFIED')
    expect(result.agreedValue).toBe(5000)
    expect(result.independentSourceCount).toBe(2)
    expect(result.isSimulated).toBe(true)
  })

  it('classifies one source as SINGLE_SOURCE', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim()],
      [createSource()],
      'SAMPLE',
    )

    expect(result.tier).toBe('SINGLE_SOURCE')
    expect(result.independentSourceCount).toBe(1)
  })

  it('does not count related sources as independent', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim(),
        createClaim({
          id: 'claim-2',
          sourceId: 'source-2',
        }),
      ],
      [
        createSource(),
        createSource({
          id: 'source-2',
          independenceGroup: 'group-1',
        }),
      ],
      'SAMPLE',
    )

    expect(result.tier).toBe('SINGLE_SOURCE')
    expect(result.independentSourceCount).toBe(1)
    expect(result.eligibleClaims).toBe(2)
  })

  it('detects conflicting evidence', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim(),
        createClaim({
          id: 'claim-2',
          sourceId: 'source-2',
          value: 5500,
          exactQuote: 'TEST: Battery capacity is 5500 mAh.',
        }),
      ],
      [
        createSource(),
        createSource({
          id: 'source-2',
          independenceGroup: 'group-2',
        }),
      ],
      'SAMPLE',
    )

    expect(result.tier).toBe('CONFLICTING')
    expect(result.agreedValue).toBeNull()
  })

  it('detects contradictions within the same source group', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim(),
        createClaim({
          id: 'claim-2',
          value: 6000,
          exactQuote: 'TEST: Battery capacity is 6000 mAh.',
        }),
      ],
      [createSource()],
      'SAMPLE',
    )

    expect(result.tier).toBe('CONFLICTING')
  })

  it('returns UNVERIFIED when evidence is missing', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [],
      [],
      'SAMPLE',
    )

    expect(result.tier).toBe('UNVERIFIED')
    expect(result.agreedValue).toBeNull()
    expect(result.eligibleClaims).toBe(0)
  })

  it('excludes claims with missing sources', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim()],
      [],
      'SAMPLE',
    )

    expect(result.tier).toBe('UNVERIFIED')
    expect(result.excludedClaimIds).toContain('claim-1')
  })

  it('excludes claims with empty quotes', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim({ exactQuote: '   ' })],
      [createSource()],
      'SAMPLE',
    )

    expect(result.tier).toBe('UNVERIFIED')
    expect(result.eligibleClaims).toBe(0)
  })

  it('excludes sources with empty independence groups', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim()],
      [createSource({ independenceGroup: '   ' })],
      'SAMPLE',
    )

    expect(result.tier).toBe('UNVERIFIED')
  })

  it('ignores claims belonging to another phone', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim({
          phoneId: 'sample-phone-b',
        }),
      ],
      [createSource()],
      'SAMPLE',
    )

    expect(result.totalClaims).toBe(0)
    expect(result.tier).toBe('UNVERIFIED')
  })

  it('ignores claims belonging to another specification', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [
        createClaim({
          specPath: 'display.refreshRateHz',
          value: 120,
        }),
      ],
      [createSource()],
      'SAMPLE',
    )

    expect(result.totalClaims).toBe(0)
    expect(result.tier).toBe('UNVERIFIED')
  })

  it('normalizes string values before comparison', () => {
    const result = verifyEvidence(
      phoneId,
      'display.type',
      [
        createClaim({
          specPath: 'display.type',
          value: 'AMOLED',
          exactQuote: 'TEST: AMOLED display.',
        }),
        createClaim({
          id: 'claim-2',
          sourceId: 'source-2',
          specPath: 'display.type',
          value: ' amoled ',
          exactQuote: 'TEST: amoled display.',
        }),
      ],
      [
        createSource(),
        createSource({
          id: 'source-2',
          independenceGroup: 'group-2',
        }),
      ],
      'SAMPLE',
    )

    expect(result.tier).toBe('VERIFIED')
  })

  it('rejects sample evidence in default REAL mode', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim()],
      [createSource()],
    )

    expect(result.mode).toBe('REAL')
    expect(result.isSimulated).toBe(false)
    expect(result.tier).toBe('UNVERIFIED')
  })

  it('rejects real claims without external validation', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim({ isSample: false })],
      [
        createSource({
          isSample: false,
          url: 'https://example.com/test',
        }),
      ],
      'REAL',
    )

    expect(result.tier).toBe('UNVERIFIED')
  })

  it('accepts eligible externally validated test fixtures', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim({ isSample: false })],
      [
        createSource({
          isSample: false,
          url: 'https://example.com/test',
        }),
      ],
      'REAL',
      new Set(['claim-1']),
    )

    expect(result.tier).toBe('SINGLE_SOURCE')
    expect(result.agreedValue).toBe(5000)
    expect(result.isSimulated).toBe(false)
  })

  it('rejects validated claims with missing source URLs', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim({ isSample: false })],
      [
        createSource({
          isSample: false,
          url: null,
        }),
      ],
      'REAL',
      new Set(['claim-1']),
    )

    expect(result.tier).toBe('UNVERIFIED')
  })

  it('rejects invalid source URL protocols', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim({ isSample: false })],
      [
        createSource({
          isSample: false,
          url: 'javascript:void(0)',
        }),
      ],
      'REAL',
      new Set(['claim-1']),
    )

    expect(result.tier).toBe('UNVERIFIED')
  })

  it('rejects mixed sample and real evidence', () => {
    const result = verifyEvidence(
      phoneId,
      specPath,
      [createClaim()],
      [createSource({ isSample: false })],
      'SAMPLE',
    )

    expect(result.tier).toBe('UNVERIFIED')
  })

  it('verifies all available specifications for a phone', () => {
    const result = verifyPhoneEvidence(
      phoneId,
      [
        createClaim(),
        createClaim({
          id: 'claim-2',
          specPath: 'display.refreshRateHz',
          value: 120,
          exactQuote: 'TEST: 120 Hz refresh rate.',
        }),
      ],
      [createSource()],
      'SAMPLE',
    )

    expect(result).toHaveLength(2)

    expect(
      result.every(
        (item) => item.tier === 'SINGLE_SOURCE',
      ),
    ).toBe(true)
  })
})

describe('TrueCompare Dataset Integration', () => {
  it('verifies Sample Phone A battery evidence in sample mode', () => {
    const result = verifyEvidence(
      'sample-phone-a',
      'battery.capacityMah',
      claims,
      sources,
      'SAMPLE',
    )

    expect(result.tier).toBe('VERIFIED')
    expect(result.agreedValue).toBe(5000)
    expect(result.independentSourceCount).toBe(2)
    expect(result.isSimulated).toBe(true)
  })

  it('classifies Sample Phone A refresh rate as SINGLE_SOURCE', () => {
    const result = verifyEvidence(
      'sample-phone-a',
      'display.refreshRateHz',
      claims,
      sources,
      'SAMPLE',
    )

    expect(result.tier).toBe('SINGLE_SOURCE')
    expect(result.agreedValue).toBe(120)
  })

  it('classifies Sample Phone B battery as SINGLE_SOURCE', () => {
    const result = verifyEvidence(
      'sample-phone-b',
      'battery.capacityMah',
      claims,
      sources,
      'SAMPLE',
    )

    expect(result.tier).toBe('SINGLE_SOURCE')
    expect(result.agreedValue).toBe(5500)
  })

  it('never treats the sample dataset as real-world proof', () => {
    const result = verifyPhoneEvidence(
      'sample-phone-a',
      claims,
      sources,
      'REAL',
    )

    expect(result.length).toBeGreaterThan(0)

    expect(
      result.every(
        (item) => item.tier === 'UNVERIFIED',
      ),
    ).toBe(true)
  })
})
