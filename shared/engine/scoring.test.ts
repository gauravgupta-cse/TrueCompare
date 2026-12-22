
import { describe, it, expect } from 'vitest'

import {
  calculateScores,
  SCORING_METRICS,
  MINIMUM_EVIDENCE_COVERAGE,
} from './scoring.js'

import {
  PRIORITY_WEIGHTS,
  validateWeights,
  type Priority,
} from './priorities.js'

import {
  verifyPhoneEvidence,
  type EvidenceResult,
} from './evidence.js'

import {
  claims,
  sources,
} from '../data/evidenceLoader.js'

const FIRST = 'sample-phone-a'
const SECOND = 'sample-phone-b'

function createEvidence(
  phoneId: string,
  specPath: string,
  value: number,
  overrides: Partial<EvidenceResult> = {},
): EvidenceResult {
  return {
    phoneId,
    specPath,
    tier: 'VERIFIED',
    mode: 'SAMPLE',
    isSimulated: true,
    agreedValue: value,
    totalClaims: 2,
    eligibleClaims: 2,
    independentSourceCount: 2,
    evidence: [],
    excludedClaimIds: [],
    reasons: ['Synthetic test fixture'],
    ...overrides,
  }
}

function createCompleteEvidence(
  firstValue = 100,
  secondValue = 100,
): EvidenceResult[] {
  return SCORING_METRICS.flatMap((metric) => [
    createEvidence(
      FIRST,
      metric.specPath,
      firstValue,
    ),
    createEvidence(
      SECOND,
      metric.specPath,
      secondValue,
    ),
  ])
}

function score(
  evidence: EvidenceResult[],
  priority: Priority = 'Everyday',
) {
  return calculateScores(
    FIRST,
    SECOND,
    evidence,
    priority,
    'SAMPLE',
  )
}

describe('Priority Configuration', () => {
  it('validates all priority weight distributions', () => {
    for (const weights of Object.values(
      PRIORITY_WEIGHTS,
    )) {
      expect(validateWeights(weights)).toBe(true)
    }
  })

  it('rejects invalid total weights', () => {
    expect(
      validateWeights({
        ...PRIORITY_WEIGHTS.Everyday,
        display: 50,
      }),
    ).toBe(false)
  })

  it('rejects negative weights', () => {
    expect(
      validateWeights({
        ...PRIORITY_WEIGHTS.Everyday,
        display: -5,
        performance: 45,
      }),
    ).toBe(false)
  })

  it('prioritizes performance for gaming', () => {
    expect(
      PRIORITY_WEIGHTS.Gaming.performance,
    ).toBe(45)
  })

  it('prioritizes camera for photography', () => {
    expect(
      PRIORITY_WEIGHTS.Camera.camera,
    ).toBe(50)
  })

  it('prioritizes battery for battery-focused users', () => {
    expect(
      PRIORITY_WEIGHTS.Battery.battery,
    ).toBe(55)
  })
})

describe('Evidence-Based Scoring Engine', () => {
  it('returns equal scores for equal metrics', () => {
    const result = score(
      createCompleteEvidence(),
    )

    expect(result.firstScore).toBe(100)
    expect(result.secondScore).toBe(100)
    expect(result.evidenceCoverage).toBe(100)
    expect(result.sufficientEvidence).toBe(true)
  })

  it('calculates higher-is-better metrics correctly', () => {
    const result = score([
      createEvidence(
        FIRST,
        'performance.ramGB',
        8,
      ),
      createEvidence(
        SECOND,
        'performance.ramGB',
        12,
      ),
    ])

    const performance = result.categories.find(
      (item) => item.category === 'performance',
    )

    const metric = performance?.metrics.find(
      (item) =>
        item.specPath === 'performance.ramGB',
    )

    expect(metric?.firstScore).toBe(66.67)
    expect(metric?.secondScore).toBe(100)
  })

  it('calculates lower-is-better price correctly', () => {
    const result = score([
      createEvidence(FIRST, 'price', 20000),
      createEvidence(SECOND, 'price', 25000),
    ])

    const price = result.categories.find(
      (item) => item.category === 'price',
    )

    expect(price?.firstScore).toBe(100)
    expect(price?.secondScore).toBe(80)
  })

  it('returns null scores when evidence is missing', () => {
    const result = score([])

    expect(result.firstScore).toBeNull()
    expect(result.secondScore).toBeNull()
    expect(result.evidenceCoverage).toBe(0)
    expect(result.sufficientEvidence).toBe(false)
  })

  it('rejects SINGLE_SOURCE evidence for scoring', () => {
    const result = score([
      createEvidence(
        FIRST,
        'battery.capacityMah',
        5000,
        { tier: 'SINGLE_SOURCE' },
      ),
      createEvidence(
        SECOND,
        'battery.capacityMah',
        5500,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
    expect(result.missingMetrics).toContain(
      'battery.capacityMah',
    )
  })

  it('rejects conflicting evidence', () => {
    const result = score([
      createEvidence(
        FIRST,
        'battery.capacityMah',
        5000,
        { tier: 'CONFLICTING' },
      ),
      createEvidence(
        SECOND,
        'battery.capacityMah',
        5500,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
    expect(result.firstScore).toBeNull()
  })

  it('rejects UNVERIFIED evidence', () => {
    const result = score([
      createEvidence(
        FIRST,
        'display.refreshRateHz',
        120,
        { tier: 'UNVERIFIED' },
      ),
      createEvidence(
        SECOND,
        'display.refreshRateHz',
        144,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
  })

  it('requires evidence for both phones', () => {
    const result = score([
      createEvidence(
        FIRST,
        'battery.capacityMah',
        5000,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
    expect(result.sufficientEvidence).toBe(false)
  })

  it('rejects sample evidence in REAL mode', () => {
    const result = calculateScores(
      FIRST,
      SECOND,
      createCompleteEvidence(),
      'Everyday',
      'REAL',
    )

    expect(result.evidenceCoverage).toBe(0)
    expect(result.firstScore).toBeNull()
    expect(result.secondScore).toBeNull()
  })

  it('rejects invalid numeric values', () => {
    for (const value of [
      0,
      -100,
      NaN,
      Infinity,
    ]) {
      const result = score([
        createEvidence(
          FIRST,
          'performance.ramGB',
          value,
        ),
        createEvidence(
          SECOND,
          'performance.ramGB',
          12,
        ),
      ])

      expect(result.evidenceCoverage).toBe(0)
    }
  })

  it('rejects duplicate evidence results', () => {
    const result = score([
      createEvidence(
        FIRST,
        'performance.ramGB',
        8,
      ),
      createEvidence(
        FIRST,
        'performance.ramGB',
        8,
      ),
      createEvidence(
        SECOND,
        'performance.ramGB',
        12,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
  })

  it('requires two independent source groups', () => {
    const result = score([
      createEvidence(
        FIRST,
        'performance.ramGB',
        8,
        { independentSourceCount: 1 },
      ),
      createEvidence(
        SECOND,
        'performance.ramGB',
        12,
      ),
    ])

    expect(result.evidenceCoverage).toBe(0)
  })

  it('excludes price when priority weight is zero', () => {
    const result = score(
      [
        createEvidence(FIRST, 'price', 20000),
        createEvidence(SECOND, 'price', 25000),
      ],
      'Gaming',
    )

    const price = result.categories.find(
      (item) => item.category === 'price',
    )

    expect(price?.weight).toBe(0)
    expect(price?.metrics).toHaveLength(0)
    expect(result.missingMetrics).not.toContain(
      'price',
    )
  })

  it('changes scores according to user priority', () => {
    const evidence = createCompleteEvidence().map(
      (item) => {
        if (
          item.phoneId === FIRST &&
          item.specPath.startsWith('performance.')
        ) {
          return {
            ...item,
            agreedValue: 200,
          }
        }

        if (
          item.phoneId === SECOND &&
          item.specPath.startsWith('camera.')
        ) {
          return {
            ...item,
            agreedValue: 200,
          }
        }

        return item
      },
    )

    const gaming = score(evidence, 'Gaming')
    const camera = score(evidence, 'Camera')

    expect(gaming.firstScore!).toBeGreaterThan(
      gaming.secondScore!,
    )

    expect(camera.secondScore!).toBeGreaterThan(
      camera.firstScore!,
    )
  })

  it('preserves fairness when phone order is swapped', () => {
    const evidence = createCompleteEvidence(
      100,
      150,
    )

    const normal = calculateScores(
      FIRST,
      SECOND,
      evidence,
      'Everyday',
      'SAMPLE',
    )

    const swapped = calculateScores(
      SECOND,
      FIRST,
      evidence,
      'Everyday',
      'SAMPLE',
    )

    expect(normal.firstScore).toBe(
      swapped.secondScore,
    )

    expect(normal.secondScore).toBe(
      swapped.firstScore,
    )

    expect(normal.evidenceCoverage).toBe(
      swapped.evidenceCoverage,
    )
  })

  it('rejects comparison of the same phone', () => {
    expect(() =>
      calculateScores(
        FIRST,
        FIRST,
        [],
        'Everyday',
        'SAMPLE',
      ),
    ).toThrow()
  })

  it('blocks scoring below minimum coverage', () => {
    const evidence = createCompleteEvidence().filter(
      (item) =>
        item.specPath.startsWith('display.'),
    )

    const result = score(evidence)

    expect(result.evidenceCoverage).toBe(20)

    expect(
      result.evidenceCoverage,
    ).toBeLessThan(MINIMUM_EVIDENCE_COVERAGE)

    expect(result.sufficientEvidence).toBe(false)
    expect(result.firstScore).toBeNull()
  })

  it('allows scoring above minimum coverage', () => {
    const evidence = createCompleteEvidence().filter(
      (item) => item.specPath !== 'price',
    )

    const result = score(evidence)

    expect(result.evidenceCoverage).toBe(95)
    expect(result.sufficientEvidence).toBe(true)
    expect(result.firstScore).toBe(100)
    expect(result.secondScore).toBe(100)
  })

  it('keeps final scores within zero and hundred', () => {
    const result = score(
      createCompleteEvidence(50, 200),
    )

    expect(result.firstScore!).toBeGreaterThanOrEqual(0)
    expect(result.firstScore!).toBeLessThanOrEqual(100)

    expect(result.secondScore!).toBeGreaterThanOrEqual(0)
    expect(result.secondScore!).toBeLessThanOrEqual(100)
  })

  it('labels sample scoring as simulated', () => {
    const result = score(
      createCompleteEvidence(),
    )

    expect(result.mode).toBe('SAMPLE')

    expect(result.reasons).toContain(
      'Simulated scoring only. Not a real purchase recommendation.',
    )
  })
})

describe('TrueCompare Scoring Integration', () => {
  it('does not generate scores from insufficient sample evidence', () => {
    const evidence = [
      ...verifyPhoneEvidence(
        FIRST,
        claims,
        sources,
        'SAMPLE',
      ),
      ...verifyPhoneEvidence(
        SECOND,
        claims,
        sources,
        'SAMPLE',
      ),
    ]

    const result = score(evidence)

    expect(result.sufficientEvidence).toBe(false)
    expect(result.firstScore).toBeNull()
    expect(result.secondScore).toBeNull()
  })
})
