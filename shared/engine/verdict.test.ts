
import { describe, it, expect } from 'vitest'

import { generateVerdict } from './verdict.js'
import { SCORING_METRICS } from './scoring.js'

import { phones } from '../data/phoneLoader.js'

import {
  claims,
  sources,
} from '../data/evidenceLoader.js'

import type {
  Claim,
  Source,
} from '../schemas/evidence.schema.js'

const firstPhone = phones[0]
const secondPhone = phones[1]

function createDataset(
  firstValue = 100,
  secondValue = 80,
  isSample = true,
) {
  const testSources: Source[] = [
    {
      id: 'lab-1',
      name: 'Synthetic Lab One',
      type: 'LAB_TEST',
      url: isSample
        ? null
        : 'https://example.com/lab-1',
      publishedAt: null,
      disclosureStatus: 'NOT_VISIBLE',
      independenceGroup: 'lab-group-1',
      isSample,
    },
    {
      id: 'lab-2',
      name: 'Synthetic Lab Two',
      type: 'LAB_TEST',
      url: isSample
        ? null
        : 'https://example.com/lab-2',
      publishedAt: null,
      disclosureStatus: 'NOT_VISIBLE',
      independenceGroup: 'lab-group-2',
      isSample,
    },
    {
      id: 'brand-1',
      name: 'Synthetic Brand',
      type: 'BRAND',
      url: isSample
        ? null
        : 'https://example.com/brand-1',
      publishedAt: null,
      disclosureStatus: 'NOT_APPLICABLE',
      independenceGroup: 'brand-group-1',
      isSample,
    },
  ]

  const testClaims: Claim[] =
    SCORING_METRICS.flatMap((metric) =>
      testSources.flatMap((source) =>
        [firstPhone, secondPhone].map(
          (phone, index): Claim => {
            const value =
              metric.specPath === 'price'
                ? 100
                : index === 0
                  ? firstValue
                  : secondValue

            return {
              id: `${phone.id}-${metric.specPath}-${source.id}`,
              phoneId: phone.id,
              sourceId: source.id,
              specPath: metric.specPath,
              value,
              exactQuote:
                `TEST: ${metric.specPath} is ${value}.`,
              timestamp: null,
              isSample,
            }
          },
        ),
      ),
    )

  return {
    testClaims,
    testSources,
  }
}

describe('Final Verdict Engine', () => {
  it('returns insufficient evidence for empty datasets', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      [],
      [],
      'Everyday',
    )

    expect(result.status).toBe(
      'INSUFFICIENT_EVIDENCE',
    )

    expect(result.winnerId).toBeNull()
    expect(result.winnerName).toBeNull()
    expect(result.scoreDifference).toBeNull()
  })

  it('returns a recommendation for stable complete evidence', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
      {
        confirmedUnsponsoredSourceIds:
          new Set(['lab-1', 'lab-2']),
      },
    )

    expect(result.status).toBe('RECOMMENDED')
    expect(result.winnerId).toBe(firstPhone.id)
    expect(result.bias.status).toBe('STABLE')
    expect(result.scoring.evidenceCoverage).toBe(100)
  })

  it('identifies the second phone when it scores higher', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(80, 100)

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.winnerId).toBe(secondPhone.id)
    expect(result.winnerName).toBe(secondPhone.name)
  })

  it('returns a tie for equal scores', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 100)

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.status).toBe('TIE')
    expect(result.winnerId).toBeNull()
    expect(result.scoreDifference).toBe(0)
  })

  it('returns a conditional verdict for unknown sponsorship', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.status).toBe('CONDITIONAL')

    expect(
      result.bias.unknownSponsorshipSourceIds,
    ).toContain('lab-1')
  })

  it('returns a conditional verdict when filtered evidence is insufficient', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
      {
        confirmedSponsoredSourceIds:
          new Set(['lab-1']),
      },
    )

    expect(result.status).toBe('CONDITIONAL')
    expect(result.bias.status).toBe('INCONCLUSIVE')
  })

  it('does not declare a winner when source exclusion reverses the recommendation', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 90)

    const updatedClaims = testClaims.map(
      (claim): Claim => {
        if (
          !claim.specPath.startsWith('display.')
        ) {
          return claim
        }

        const value =
          claim.sourceId === 'brand-1'
            ? 200
            : claim.phoneId === firstPhone.id
              ? 100
              : 300

        return {
          ...claim,
          value,
          exactQuote:
            `TEST: Display metric is ${value}.`,
        }
      },
    )

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      updatedClaims,
      testSources,
      'Everyday',
    )

    expect(result.bias.status).toBe('REVERSED')
    expect(result.status).toBe('CONDITIONAL')
    expect(result.winnerId).toBeNull()
    expect(result.winnerName).toBeNull()
  })

  it('includes supporting claim IDs for metric advantages', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(
      result.advantages.length,
    ).toBeGreaterThan(0)

    const validClaimIds = new Set(
      testClaims.map((claim) => claim.id),
    )

    for (const advantage of result.advantages) {
      expect(
        advantage.claimIds.length,
      ).toBeGreaterThan(0)

      expect(
        advantage.claimIds.every(
          (id) => validClaimIds.has(id),
        ),
      ).toBe(true)
    }
  })

  it('limits displayed advantages to five', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(
      result.advantages.length,
    ).toBeLessThanOrEqual(5)
  })

  it('includes missing metrics when evidence is incomplete', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      [],
      [],
      'Gaming',
    )

    expect(
      result.missingMetrics,
    ).toContain(
      'performance.gamingBenchmarkScore',
    )

    expect(
      result.missingMetrics,
    ).not.toContain('price')
  })

  it('labels sample verdicts as simulations', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.isSimulated).toBe(true)
    expect(result.mode).toBe('SAMPLE')

    expect(result.headline).toContain(
      'Simulation:',
    )

    expect(result.confidence).toBe(
      'NOT_EVALUATED',
    )
  })

  it('rejects comparison of the same phone', () => {
    expect(() =>
      generateVerdict(
        firstPhone,
        firstPhone,
        [],
        [],
        'Everyday',
      ),
    ).toThrow('Cannot compare the same phone.')
  })

  it('rejects mixed sample and real phone comparisons', () => {
    expect(() =>
      generateVerdict(
        firstPhone,
        {
          ...secondPhone,
          isSample: false,
        },
        [],
        [],
        'Everyday',
      ),
    ).toThrow(
      'Sample and real phones cannot be compared.',
    )
  })

  it('does not produce a real verdict from sample claims', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const result = generateVerdict(
      {
        ...firstPhone,
        isSample: false,
      },
      {
        ...secondPhone,
        isSample: false,
      },
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.mode).toBe('REAL')

    expect(result.status).toBe(
      'INSUFFICIENT_EVIDENCE',
    )

    expect(result.winnerId).toBeNull()
  })

  it('requires external validation for real-mode evidence', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 80, false)

    const result = generateVerdict(
      {
        ...firstPhone,
        isSample: false,
      },
      {
        ...secondPhone,
        isSample: false,
      },
      testClaims,
      testSources,
      'Everyday',
    )

    expect(result.status).toBe(
      'INSUFFICIENT_EVIDENCE',
    )
  })

  it('supports externally validated real-mode test fixtures', () => {
    const {
      testClaims,
      testSources,
    } = createDataset(100, 80, false)

    const result = generateVerdict(
      {
        ...firstPhone,
        isSample: false,
      },
      {
        ...secondPhone,
        isSample: false,
      },
      testClaims,
      testSources,
      'Everyday',
      {
        validatedClaimIds: new Set(
          testClaims.map((claim) => claim.id),
        ),

        confirmedUnsponsoredSourceIds:
          new Set(['lab-1', 'lab-2']),
      },
    )

    expect(result.status).toBe('RECOMMENDED')
    expect(result.confidence).toBe('MEDIUM')
    expect(result.isSimulated).toBe(false)
    expect(result.winnerId).toBe(firstPhone.id)
  })

  it('preserves the winner when phone order is swapped', () => {
    const {
      testClaims,
      testSources,
    } = createDataset()

    const normal = generateVerdict(
      firstPhone,
      secondPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    const swapped = generateVerdict(
      secondPhone,
      firstPhone,
      testClaims,
      testSources,
      'Everyday',
    )

    expect(normal.winnerId).toBe(
      swapped.winnerId,
    )

    expect(normal.scoreDifference).toBe(
      swapped.scoreDifference,
    )
  })

  it('preserves the selected priority', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      [],
      [],
      'Camera',
    )

    expect(result.priority).toBe('Camera')
    expect(result.scoring.priority).toBe('Camera')
  })

  it('includes transparent scoring limitations', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      [],
      [],
      'Everyday',
    )

    expect(result.limitations).toContain(
      'Scores are relative to the selected phones and priority, not absolute product quality ratings.',
    )
  })

  it('does not return duplicate limitations', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      [],
      [],
      'Everyday',
    )

    expect(result.limitations.length).toBe(
      new Set(result.limitations).size,
    )
  })
})

describe('TrueCompare Verdict Integration', () => {
  it('returns an honest verdict for the current sample dataset', () => {
    const result = generateVerdict(
      firstPhone,
      secondPhone,
      claims,
      sources,
      'Everyday',
    )

    expect(result.status).toBe(
      'INSUFFICIENT_EVIDENCE',
    )

    expect(result.winnerId).toBeNull()
    expect(result.scoring.firstScore).toBeNull()
    expect(result.scoring.secondScore).toBeNull()
    expect(result.scoring.evidenceCoverage).toBe(0)
    expect(result.bias.status).toBe('INCONCLUSIVE')
    expect(result.isSimulated).toBe(true)
  })
})
