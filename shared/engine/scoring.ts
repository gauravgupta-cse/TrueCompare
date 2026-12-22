
import type { EvidenceResult } from './evidence.js'

import {
  getPriorityWeights,
  type Priority,
  type ScoringCategory,
} from './priorities.js'

type Direction = 'HIGHER' | 'LOWER'

interface ScoringMetric {
  specPath: string
  label: string
  category: ScoringCategory
  direction: Direction
}

export interface MetricScore {
  specPath: string
  label: string
  category: ScoringCategory
  firstValue: number
  secondValue: number
  firstScore: number
  secondScore: number
}

export interface CategoryScore {
  category: ScoringCategory
  weight: number
  coverage: number
  firstScore: number | null
  secondScore: number | null
  metrics: MetricScore[]
}

export interface ScoringResult {
  priority: Priority
  mode: 'REAL' | 'SAMPLE'
  firstPhoneId: string
  secondPhoneId: string
  firstScore: number | null
  secondScore: number | null
  evidenceCoverage: number
  sufficientEvidence: boolean
  categories: CategoryScore[]
  missingMetrics: string[]
  reasons: string[]
}

export const MINIMUM_EVIDENCE_COVERAGE = 70

export const SCORING_METRICS: readonly ScoringMetric[] = [
  {
    specPath: 'display.refreshRateHz',
    label: 'Display refresh rate',
    category: 'display',
    direction: 'HIGHER',
  },
  {
    specPath: 'display.peakBrightnessNits',
    label: 'Peak brightness',
    category: 'display',
    direction: 'HIGHER',
  },
  {
    specPath: 'performance.ramGB',
    label: 'RAM capacity',
    category: 'performance',
    direction: 'HIGHER',
  },
  {
    specPath: 'performance.storageGB',
    label: 'Storage capacity',
    category: 'performance',
    direction: 'HIGHER',
  },
  {
    specPath: 'performance.gamingBenchmarkScore',
    label: 'Gaming benchmark',
    category: 'performance',
    direction: 'HIGHER',
  },
  {
    specPath: 'camera.standardizedTestScore',
    label: 'Standardized camera test',
    category: 'camera',
    direction: 'HIGHER',
  },
  {
    specPath: 'battery.capacityMah',
    label: 'Battery capacity',
    category: 'battery',
    direction: 'HIGHER',
  },
  {
    specPath: 'battery.chargingWatts',
    label: 'Charging power',
    category: 'battery',
    direction: 'HIGHER',
  },
  {
    specPath: 'battery.testedEnduranceHours',
    label: 'Tested battery endurance',
    category: 'battery',
    direction: 'HIGHER',
  },
  {
    specPath: 'buildAndSoftware.osUpdateYears',
    label: 'OS update support',
    category: 'buildAndSoftware',
    direction: 'HIGHER',
  },
  {
    specPath: 'buildAndSoftware.securityUpdateYears',
    label: 'Security update support',
    category: 'buildAndSoftware',
    direction: 'HIGHER',
  },
  {
    specPath: 'connectivity.standardizedTestScore',
    label: 'Connectivity test',
    category: 'connectivity',
    direction: 'HIGHER',
  },
  {
    specPath: 'price',
    label: 'Comparable purchase price',
    category: 'price',
    direction: 'LOWER',
  },
]

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function getVerifiedNumber(
  results: readonly EvidenceResult[],
  phoneId: string,
  specPath: string,
  mode: 'REAL' | 'SAMPLE',
): number | null {
  const matchingResults = results.filter(
    (item) =>
      item.phoneId === phoneId &&
      item.specPath === specPath &&
      item.mode === mode,
  )

  if (matchingResults.length !== 1) {
    return null
  }

  const result = matchingResults[0]

  if (
    result.tier !== 'VERIFIED' ||
    result.independentSourceCount < 2 ||
    result.isSimulated !== (mode === 'SAMPLE')
  ) {
    return null
  }

  const value = result.agreedValue

  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return null
  }

  return value
}

function compareMetric(
  first: number,
  second: number,
  direction: Direction,
): [number, number] {
  if (direction === 'HIGHER') {
    const maximum = Math.max(first, second)

    return [
      (first / maximum) * 100,
      (second / maximum) * 100,
    ]
  }

  const minimum = Math.min(first, second)

  return [
    (minimum / first) * 100,
    (minimum / second) * 100,
  ]
}

export function calculateScores(
  firstPhoneId: string,
  secondPhoneId: string,
  evidence: readonly EvidenceResult[],
  priority: Priority,
  mode: 'REAL' | 'SAMPLE' = 'REAL',
): ScoringResult {
  if (firstPhoneId === secondPhoneId) {
    throw new Error(
      'Two different phones are required.',
    )
  }

  const weights = getPriorityWeights(priority)

  const categories: CategoryScore[] = []
  const missingMetrics: string[] = []
  const reasons: string[] = []

  let firstWeightedTotal = 0
  let secondWeightedTotal = 0
  let coveredWeight = 0

  for (const category of Object.keys(
    weights,
  ) as ScoringCategory[]) {
    const weight = weights[category]

    const configuredMetrics = SCORING_METRICS.filter(
      (metric) => metric.category === category,
    )

    const metrics: MetricScore[] = []

    if (weight > 0) {
      for (const metric of configuredMetrics) {
        const firstValue = getVerifiedNumber(
          evidence,
          firstPhoneId,
          metric.specPath,
          mode,
        )

        const secondValue = getVerifiedNumber(
          evidence,
          secondPhoneId,
          metric.specPath,
          mode,
        )

        if (
          firstValue === null ||
          secondValue === null
        ) {
          missingMetrics.push(metric.specPath)
          continue
        }

        const [firstScore, secondScore] =
          compareMetric(
            firstValue,
            secondValue,
            metric.direction,
          )

        metrics.push({
          specPath: metric.specPath,
          label: metric.label,
          category,
          firstValue,
          secondValue,
          firstScore: round(firstScore),
          secondScore: round(secondScore),
        })
      }
    }

    const coverage =
      configuredMetrics.length > 0
        ? metrics.length / configuredMetrics.length
        : 0

    const firstCategoryScore =
      metrics.length > 0
        ? metrics.reduce(
            (sum, metric) =>
              sum + metric.firstScore,
            0,
          ) / metrics.length
        : null

    const secondCategoryScore =
      metrics.length > 0
        ? metrics.reduce(
            (sum, metric) =>
              sum + metric.secondScore,
            0,
          ) / metrics.length
        : null

    const effectiveWeight = weight * coverage

    if (
      firstCategoryScore !== null &&
      secondCategoryScore !== null
    ) {
      firstWeightedTotal +=
        firstCategoryScore * effectiveWeight

      secondWeightedTotal +=
        secondCategoryScore * effectiveWeight

      coveredWeight += effectiveWeight
    }

    categories.push({
      category,
      weight,
      coverage: round(coverage * 100),
      firstScore:
        firstCategoryScore === null
          ? null
          : round(firstCategoryScore),
      secondScore:
        secondCategoryScore === null
          ? null
          : round(secondCategoryScore),
      metrics,
    })
  }

  const sufficientEvidence =
    coveredWeight >= MINIMUM_EVIDENCE_COVERAGE

  if (!sufficientEvidence) {
    reasons.push(
      'Insufficient comparable verified evidence for reliable scoring.',
    )
  }

  if (missingMetrics.length > 0) {
    reasons.push(
      `${missingMetrics.length} metric(s) lack comparable verified evidence.`,
    )
  }

  if (mode === 'SAMPLE') {
    reasons.push(
      'Simulated scoring only. Not a real purchase recommendation.',
    )
  }

  return {
    priority,
    mode,
    firstPhoneId,
    secondPhoneId,
    firstScore:
      sufficientEvidence && coveredWeight > 0
        ? round(firstWeightedTotal / coveredWeight)
        : null,
    secondScore:
      sufficientEvidence && coveredWeight > 0
        ? round(secondWeightedTotal / coveredWeight)
        : null,
    evidenceCoverage: round(coveredWeight),
    sufficientEvidence,
    categories,
    missingMetrics,
    reasons,
  }
}
