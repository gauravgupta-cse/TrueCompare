
import { describe, it, expect } from 'vitest'

import {
  analyzeBias,
  getComparisonWinner,
} from './bias.js'

import { SCORING_METRICS } from './scoring.js'

import type { ScoringResult } from './scoring.js'

import type {
  Claim,
  Source,
} from '../schemas/evidence.schema.js'

import {
  claims,
  sources,
} from '../data/evidenceLoader.js'

const FIRST = 'sample-phone-a'
const SECOND = 'sample-phone-b'

function createSource(
  id: string,
  type: Source['type'] = 'LAB_TEST',
): Source {
  return {
    id,
    name: `Synthetic ${id}`,
    type,
    url: null,
    publishedAt: null,
    disclosureStatus: 'NOT_VISIBLE',
    independenceGroup: id,
    isSample: true,
  }
}

function createClaim(
  phoneId: string,
  specPath: string,
  sourceId: string,
  value: number,
): Claim {
  return {
    id: `${phoneId}-${specPath}-${sourceId}`,
    phoneId,
    sourceId,
    specPath,
    value,
    exactQuote: `TEST: ${specPath} is ${value}.`,
    timestamp: null,
    isSample: true,
  }
}

function createDataset(
  firstValue = 100,
  secondValue = 80,
) {
  const testSources = [
    createSource('lab-1'),
    createSource('lab-2'),
    createSource('brand-1', 'BRAND'),
  ]

  const testClaims = SCORING_METRICS.flatMap(
    (metric) =>
      testSources.flatMap((source) => [
        createClaim(
          FIRST,
          metric.specPath,
          source.id,
          metric.specPath === 'price'
            ? 100
            : firstValue,
        ),
        createClaim(
          SECOND,
          metric.specPath,
          source.id,
          metric.specPath === 'price'
            ? 100
            : secondValue,
        ),
      ]),
  )

  return {
    testClaims,
    testSources,
  }
}

function runAnalysis(
  testClaims: Claim[],
  testSources: Source[],
  sponsoredIds: string[] = [],
  unsponsoredIds: string[] = [],
) {
  return analyzeBias(
    FIRST,
    SECOND,
    testClaims,
    testSources,
    'Everyday',
    'SAMPLE',
    new Set<string>(),
    new Set(sponsoredIds),
    new Set(unsponsoredIds),
  )
}

describe('Bias Sensitivity Analysis', () => {
  it('detects a stable recommendation', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.status).toBe('STABLE')
    expect(result.originalWinner).toBe('FIRST')
    expect(result.filteredWinner).toBe('FIRST')
    expect(result.coverageLoss).toBe(0)
  })

  it('excludes brand sources', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.excludedSourceIds).toContain(
      'brand-1',
    )

    expect(result.excludedSourceIds).not.toContain(
      'lab-1',
    )
  })

  it('records excluded claim IDs', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.excludedClaimIds).toHaveLength(
      SCORING_METRICS.length * 2,
    )
  })

  it('excludes confirmed sponsored sources', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
      ['lab-1'],
    )

    expect(result.excludedSourceIds).toContain(
      'lab-1',
    )

    expect(result.excludedSourceIds).toContain(
      'brand-1',
    )
  })

  it('does not assume invisible disclosure means sponsorship', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.excludedSourceIds).not.toContain(
      'lab-1',
    )

    expect(
      result.unknownSponsorshipSourceIds,
    ).toContain('lab-1')
  })

  it('does not assume visible disclosure means sponsorship', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const updatedSources = testSources.map(
      (source): Source =>
        source.id === 'lab-1'
          ? {
              ...source,
              disclosureStatus: 'VISIBLE',
            }
          : source,
    )

    const result = runAnalysis(
      testClaims,
      updatedSources,
    )

    expect(result.excludedSourceIds).not.toContain(
      'lab-1',
    )

    expect(
      result.unknownSponsorshipSourceIds,
    ).toContain('lab-1')
  })

  it('recognizes confirmed unsponsored sources', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
      [],
      ['lab-1', 'lab-2'],
    )

    expect(
      result.unknownSponsorshipSourceIds,
    ).toHaveLength(0)
  })

  it('rejects contradictory sponsorship metadata', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    expect(() =>
      runAnalysis(
        testClaims,
        testSources,
        ['lab-1'],
        ['lab-1'],
      ),
    ).toThrow('Conflicting sponsorship metadata')
  })

  it('returns inconclusive when original evidence is insufficient', () => {
    const result = runAnalysis([], [])

    expect(result.status).toBe('INCONCLUSIVE')
    expect(result.originalWinner).toBe('UNKNOWN')
  })

  it('returns inconclusive when source exclusion removes sufficient evidence', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
      ['lab-1'],
    )

    expect(result.original.sufficientEvidence).toBe(
      true,
    )

    expect(result.filtered.sufficientEvidence).toBe(
      false,
    )

    expect(result.status).toBe('INCONCLUSIVE')
    expect(result.filteredWinner).toBe('UNKNOWN')
  })

  it('returns inconclusive when no eligible source category can be excluded', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims.filter(
        (claim) => claim.sourceId !== 'brand-1',
      ),
      testSources.filter(
        (source) => source.id !== 'brand-1',
      ),
    )

    expect(result.status).toBe('INCONCLUSIVE')
    expect(result.excludedSourceIds).toHaveLength(0)
  })

  it('detects sensitivity when evidence coverage drops significantly', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const updatedClaims = testClaims.filter(
      (claim) =>
        !(
          claim.sourceId === 'lab-2' &&
          claim.specPath.startsWith('battery.')
        ),
    )

    const result = runAnalysis(
      updatedClaims,
      testSources,
    )

    expect(result.original.evidenceCoverage).toBe(
      100,
    )

    expect(result.filtered.evidenceCoverage).toBe(
      80,
    )

    expect(result.coverageLoss).toBe(20)
    expect(result.status).toBe('SENSITIVE')
  })

  it('detects a reversed recommendation', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 90)

    const updatedClaims = testClaims.map(
      (claim): Claim => {
        if (
          claim.specPath.startsWith('display.')
        ) {
          return {
            ...claim,
            value:
              claim.phoneId === FIRST
                ? 100
                : 300,
            exactQuote:
              claim.phoneId === FIRST
                ? 'TEST: Display value is 100.'
                : 'TEST: Display value is 300.',
          }
        }

        return claim
      },
    )

    const conflictingClaims = updatedClaims.map(
      (claim): Claim => {
        if (
          claim.sourceId === 'brand-1' &&
          claim.specPath.startsWith('display.')
        ) {
          return {
            ...claim,
            value: 200,
            exactQuote:
              'TEST: Display value is 200.',
          }
        }

        return claim
      },
    )

    const result = runAnalysis(
      conflictingClaims,
      testSources,
    )

    expect(result.originalWinner).toBe('FIRST')
    expect(result.filteredWinner).toBe('SECOND')
    expect(result.status).toBe('REVERSED')

    expect(result.coverageLoss).toBe(-20)
  })

  it('detects a recommendation changing into a tie', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 100)

    const updatedClaims = testClaims
      .map((claim): Claim => {
        if (
          claim.specPath.startsWith('battery.') &&
          claim.phoneId === SECOND
        ) {
          return {
            ...claim,
            value: 50,
            exactQuote:
              'TEST: Battery metric is 50.',
          }
        }

        return claim
      })
      .filter(
        (claim) =>
          !(
            claim.sourceId === 'lab-2' &&
            claim.specPath.startsWith('battery.')
          ),
      )

    const result = runAnalysis(
      updatedClaims,
      testSources,
    )

    expect(result.originalWinner).toBe('FIRST')
    expect(result.filteredWinner).toBe('TIE')
    expect(result.status).toBe('SENSITIVE')
  })

  it('does not mutate the original dataset', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const originalClaims =
      JSON.stringify(testClaims)

    const originalSources =
      JSON.stringify(testSources)

    runAnalysis(testClaims, testSources)

    expect(JSON.stringify(testClaims)).toBe(
      originalClaims,
    )

    expect(JSON.stringify(testSources)).toBe(
      originalSources,
    )
  })

  it('labels sample analysis as simulated', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.mode).toBe('SAMPLE')

    expect(result.reasons).toContain(
      'Simulated sensitivity analysis only.',
    )
  })

  it('does not claim that stable results prove absence of bias', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = runAnalysis(
      testClaims,
      testSources,
    )

    expect(result.reasons).toContain(
      'Sensitivity analysis does not establish whether a source is biased or unbiased.',
    )
  })
})

function createScoreResult(
  firstScore: number | null,
  secondScore: number | null,
  sufficientEvidence = true,
): ScoringResult {
  return {
    priority: 'Everyday',
    mode: 'SAMPLE',
    firstPhoneId: FIRST,
    secondPhoneId: SECOND,
    firstScore,
    secondScore,
    evidenceCoverage:
      sufficientEvidence ? 100 : 0,
    sufficientEvidence,
    categories: [],
    missingMetrics: [],
    reasons: [],
  }
}

describe('Comparison Winner Detection', () => {
  it('identifies the first phone as winner', () => {
    expect(
      getComparisonWinner(
        createScoreResult(90, 80),
      ),
    ).toBe('FIRST')
  })

  it('identifies the second phone as winner', () => {
    expect(
      getComparisonWinner(
        createScoreResult(80, 90),
      ),
    ).toBe('SECOND')
  })

  it('returns a tie within the threshold', () => {
    expect(
      getComparisonWinner(
        createScoreResult(90, 88),
      ),
    ).toBe('TIE')
  })

  it('returns unknown when scores are missing', () => {
    expect(
      getComparisonWinner(
        createScoreResult(null, null, false),
      ),
    ).toBe('UNKNOWN')
  })
})

describe('TrueCompare Bias Integration', () => {
  it('returns inconclusive for the current sample dataset', () => {
    const result = analyzeBias(
      FIRST,
      SECOND,
      claims,
      sources,
      'Everyday',
      'SAMPLE',
    )

    expect(result.status).toBe('INCONCLUSIVE')
    expect(result.originalWinner).toBe('UNKNOWN')
    expect(result.filteredWinner).toBe('UNKNOWN')
  })
})
