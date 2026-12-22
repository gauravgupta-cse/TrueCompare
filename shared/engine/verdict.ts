
import type { Phone } from '../schemas/phone.schema.js'

import type {
  Claim,
  Source,
} from '../schemas/evidence.schema.js'

import {
  verifyPhoneEvidence,
  type EvidenceResult,
  type EvidenceMode,
} from './evidence.js'

import {
  analyzeBias,
  type BiasAnalysisResult,
} from './bias.js'

import type { ScoringResult } from './scoring.js'

import type { Priority } from './priorities.js'

export type VerdictStatus =
  | 'RECOMMENDED'
  | 'CONDITIONAL'
  | 'TIE'
  | 'INSUFFICIENT_EVIDENCE'

export type VerdictConfidence =
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'NOT_EVALUATED'

export interface VerdictOptions {
  validatedClaimIds?: ReadonlySet<string>
  confirmedSponsoredSourceIds?: ReadonlySet<string>
  confirmedUnsponsoredSourceIds?: ReadonlySet<string>
}

export interface KeyAdvantage {
  specPath: string
  label: string
  phoneId: string
  phoneName: string
  value: number
  comparedValue: number
  scoreDifference: number
  claimIds: string[]
}

export interface VerdictResult {
  status: VerdictStatus
  confidence: VerdictConfidence
  mode: EvidenceMode
  isSimulated: boolean
  priority: Priority
  firstPhoneId: string
  secondPhoneId: string
  winnerId: string | null
  winnerName: string | null
  scoreDifference: number | null
  headline: string
  explanation: string
  scoring: ScoringResult
  bias: BiasAnalysisResult
  evidence: EvidenceResult[]
  advantages: KeyAdvantage[]
  missingMetrics: string[]
  limitations: string[]
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function collectAdvantages(
  firstPhone: Phone,
  secondPhone: Phone,
  scoring: ScoringResult,
  evidence: readonly EvidenceResult[],
): KeyAdvantage[] {
  const advantages: KeyAdvantage[] = []

  for (const category of scoring.categories) {
    for (const metric of category.metrics) {
      const difference = round(
        Math.abs(
          metric.firstScore -
          metric.secondScore,
        ),
      )

      if (difference <= 0) continue

      const firstWins =
        metric.firstScore > metric.secondScore

      const preferredPhone = firstWins
        ? firstPhone
        : secondPhone

      const claimIds = [
        ...new Set(
          evidence
            .filter(
              (item) =>
                item.specPath === metric.specPath &&
                item.tier === 'VERIFIED' &&
                (
                  item.phoneId === firstPhone.id ||
                  item.phoneId === secondPhone.id
                ),
            )
            .flatMap((item) =>
              item.evidence.map(
                (entry) => entry.claim.id,
              ),
            ),
        ),
      ]

      advantages.push({
        specPath: metric.specPath,
        label: metric.label,
        phoneId: preferredPhone.id,
        phoneName: preferredPhone.name,
        value: firstWins
          ? metric.firstValue
          : metric.secondValue,
        comparedValue: firstWins
          ? metric.secondValue
          : metric.firstValue,
        scoreDifference: difference,
        claimIds,
      })
    }
  }

  return advantages
    .sort(
      (first, second) =>
        second.scoreDifference -
        first.scoreDifference,
    )
    .slice(0, 5)
}

export function generateVerdict(
  firstPhone: Phone,
  secondPhone: Phone,
  claims: readonly Claim[],
  sources: readonly Source[],
  priority: Priority,
  options: VerdictOptions = {},
): VerdictResult {
  if (firstPhone.id === secondPhone.id) {
    throw new Error(
      'Cannot compare the same phone.',
    )
  }

  if (
    firstPhone.isSample !== secondPhone.isSample
  ) {
    throw new Error(
      'Sample and real phones cannot be compared.',
    )
  }

  const mode: EvidenceMode =
    firstPhone.isSample ? 'SAMPLE' : 'REAL'

  const validatedClaimIds =
    options.validatedClaimIds ??
    new Set<string>()

  const sponsoredIds =
    options.confirmedSponsoredSourceIds ??
    new Set<string>()

  const unsponsoredIds =
    options.confirmedUnsponsoredSourceIds ??
    new Set<string>()

  const evidence = [
    ...verifyPhoneEvidence(
      firstPhone.id,
      claims,
      sources,
      mode,
      validatedClaimIds,
    ),

    ...verifyPhoneEvidence(
      secondPhone.id,
      claims,
      sources,
      mode,
      validatedClaimIds,
    ),
  ]

  const bias = analyzeBias(
    firstPhone.id,
    secondPhone.id,
    claims,
    sources,
    priority,
    mode,
    validatedClaimIds,
    sponsoredIds,
    unsponsoredIds,
  )

  const scoring = bias.original

  const limitations: string[] = [
    ...scoring.reasons,
    ...bias.reasons,
  ]

  let status: VerdictStatus =
    'INSUFFICIENT_EVIDENCE'

  let confidence: VerdictConfidence =
    'NOT_EVALUATED'

  let winnerId: string | null = null
  let winnerName: string | null = null

  let headline = 'More evidence needed'

  let explanation =
    'There is not enough comparable verified evidence to recommend either phone.'

  const scoreDifference =
    scoring.firstScore !== null &&
    scoring.secondScore !== null
      ? round(
          Math.abs(
            scoring.firstScore -
            scoring.secondScore,
          ),
        )
      : null

  if (
    scoring.sufficientEvidence &&
    bias.originalWinner !== 'UNKNOWN'
  ) {
    if (bias.originalWinner === 'TIE') {
      status = 'TIE'

      confidence =
        bias.status === 'STABLE' &&
        bias.unknownSponsorshipSourceIds.length === 0
          ? 'MEDIUM'
          : 'LOW'

      headline = 'Too close to call'

      explanation =
        `Both phones have similar scores for the ${priority.toLowerCase()} priority. ` +
        'The available evidence does not establish a clear winner.'
    } else {
      const winner =
        bias.originalWinner === 'FIRST'
          ? firstPhone
          : secondPhone

      winnerId = winner.id
      winnerName = winner.name

      const stable =
        bias.status === 'STABLE'

      const unknownSponsorship =
        bias.unknownSponsorshipSourceIds.length > 0

      if (
        stable &&
        !unknownSponsorship &&
        scoring.evidenceCoverage >= 90
      ) {
        status = 'RECOMMENDED'
        confidence = 'MEDIUM'

        headline =
          `${winner.name} leads for ${priority.toLowerCase()}`

        explanation =
          `${winner.name} has the higher weighted score. ` +
          'The recommendation remains stable under the tested source exclusion.'
      } else {
        status = 'CONDITIONAL'
        confidence = 'LOW'

        headline =
          `${winner.name} leads, with limitations`

        explanation =
          `${winner.name} has the higher score for the selected priority, ` +
          'but evidence coverage or source sensitivity limits the reliability of this recommendation.'
      }
    }
  }

  if (bias.status === 'REVERSED') {
    status = 'CONDITIONAL'
    confidence = 'LOW'

    winnerId = null
    winnerName = null

    headline = 'Recommendation is source-sensitive'

    explanation =
      'The preferred phone changes after excluding brand or confirmed sponsored sources. ' +
      'A single reliable winner cannot be established.'
  }

  if (scoring.missingMetrics.length > 0) {
    limitations.push(
      'Some comparison metrics lack verified evidence for both phones.',
    )
  }

  limitations.push(
    'Scores are relative to the selected phones and priority, not absolute product quality ratings.',
  )

  limitations.push(
    'Scoring weights and confidence rules are provisional and require real-world evaluation.',
  )

  if (mode === 'SAMPLE') {
    confidence = 'NOT_EVALUATED'

    headline = `Simulation: ${headline}`

    explanation =
      `Sample data only. ${explanation}`

    limitations.push(
      'This simulated verdict must not be used as real purchasing advice.',
    )
  }

  const advantages = collectAdvantages(
    firstPhone,
    secondPhone,
    scoring,
    evidence,
  )

  return {
    status,
    confidence,
    mode,
    isSimulated: mode === 'SAMPLE',
    priority,
    firstPhoneId: firstPhone.id,
    secondPhoneId: secondPhone.id,
    winnerId,
    winnerName,
    scoreDifference,
    headline,
    explanation,
    scoring,
    bias,
    evidence,
    advantages,
    missingMetrics: scoring.missingMetrics,
    limitations: [...new Set(limitations)],
  }
}
