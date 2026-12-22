
import type {
  Claim,
  Source,
} from '../schemas/evidence.schema.js'

import {
  verifyPhoneEvidence,
  type EvidenceMode,
} from './evidence.js'

import {
  calculateScores,
  type ScoringResult,
} from './scoring.js'

import type { Priority } from './priorities.js'

export type BiasStatus =
  | 'STABLE'
  | 'SENSITIVE'
  | 'REVERSED'
  | 'INCONCLUSIVE'

export type ComparisonWinner =
  | 'FIRST'
  | 'SECOND'
  | 'TIE'
  | 'UNKNOWN'

export interface BiasAnalysisResult {
  status: BiasStatus
  mode: EvidenceMode
  original: ScoringResult
  filtered: ScoringResult
  originalWinner: ComparisonWinner
  filteredWinner: ComparisonWinner
  excludedSourceIds: string[]
  excludedClaimIds: string[]
  unknownSponsorshipSourceIds: string[]
  firstScoreChange: number | null
  secondScoreChange: number | null
  coverageLoss: number
  reasons: string[]
}

export const SCORE_CHANGE_THRESHOLD = 5

export const COVERAGE_LOSS_THRESHOLD = 15

export const TIE_THRESHOLD = 2

function round(value: number): number {
  return Math.round(value * 100) / 100
}

export function getComparisonWinner(
  result: ScoringResult,
): ComparisonWinner {
  if (
    !result.sufficientEvidence ||
    result.firstScore === null ||
    result.secondScore === null
  ) {
    return 'UNKNOWN'
  }

  const difference = round(
    result.firstScore - result.secondScore,
  )

  if (Math.abs(difference) <= TIE_THRESHOLD) {
    return 'TIE'
  }

  return difference > 0
    ? 'FIRST'
    : 'SECOND'
}

function evaluateDataset(
  firstPhoneId: string,
  secondPhoneId: string,
  claims: readonly Claim[],
  sources: readonly Source[],
  priority: Priority,
  mode: EvidenceMode,
  validatedClaimIds: ReadonlySet<string>,
): ScoringResult {
  const evidence = [
    ...verifyPhoneEvidence(
      firstPhoneId,
      claims,
      sources,
      mode,
      validatedClaimIds,
    ),

    ...verifyPhoneEvidence(
      secondPhoneId,
      claims,
      sources,
      mode,
      validatedClaimIds,
    ),
  ]

  return calculateScores(
    firstPhoneId,
    secondPhoneId,
    evidence,
    priority,
    mode,
  )
}

export function analyzeBias(
  firstPhoneId: string,
  secondPhoneId: string,
  claims: readonly Claim[],
  sources: readonly Source[],
  priority: Priority,
  mode: EvidenceMode = 'REAL',
  validatedClaimIds: ReadonlySet<string> =
    new Set<string>(),
  confirmedSponsoredSourceIds: ReadonlySet<string> =
    new Set<string>(),
  confirmedUnsponsoredSourceIds: ReadonlySet<string> =
    new Set<string>(),
): BiasAnalysisResult {
  const reasons: string[] = []

  const relevantClaims = claims.filter(
    (claim) =>
      claim.phoneId === firstPhoneId ||
      claim.phoneId === secondPhoneId,
  )

  const relevantSourceIds = new Set(
    relevantClaims.map(
      (claim) => claim.sourceId,
    ),
  )

  const relevantSources = sources.filter(
    (source) =>
      relevantSourceIds.has(source.id),
  )

  for (const source of relevantSources) {
    if (
      confirmedSponsoredSourceIds.has(source.id) &&
      confirmedUnsponsoredSourceIds.has(source.id)
    ) {
      throw new Error(
        `Conflicting sponsorship metadata: ${source.id}`,
      )
    }
  }

  const excludedSources = relevantSources.filter(
    (source) =>
      source.type === 'BRAND' ||
      confirmedSponsoredSourceIds.has(source.id),
  )

  const excludedSourceIds = excludedSources.map(
    (source) => source.id,
  )

  const excludedSourceSet = new Set(
    excludedSourceIds,
  )

  const unknownSponsorshipSourceIds =
    relevantSources
      .filter(
        (source) =>
          source.type !== 'BRAND' &&
          !confirmedSponsoredSourceIds.has(
            source.id,
          ) &&
          !confirmedUnsponsoredSourceIds.has(
            source.id,
          ),
      )
      .map((source) => source.id)

  const excludedClaimIds = relevantClaims
    .filter(
      (claim) =>
        excludedSourceSet.has(claim.sourceId),
    )
    .map((claim) => claim.id)

  const filteredClaims = relevantClaims.filter(
    (claim) =>
      !excludedSourceSet.has(claim.sourceId),
  )

  const filteredSources = relevantSources.filter(
    (source) =>
      !excludedSourceSet.has(source.id),
  )

  const original = evaluateDataset(
    firstPhoneId,
    secondPhoneId,
    relevantClaims,
    relevantSources,
    priority,
    mode,
    validatedClaimIds,
  )

  const filtered = evaluateDataset(
    firstPhoneId,
    secondPhoneId,
    filteredClaims,
    filteredSources,
    priority,
    mode,
    validatedClaimIds,
  )

  const originalWinner =
    getComparisonWinner(original)

  const filteredWinner =
    getComparisonWinner(filtered)

  const firstScoreChange =
    original.firstScore !== null &&
    filtered.firstScore !== null
      ? round(
          filtered.firstScore -
          original.firstScore,
        )
      : null

  const secondScoreChange =
    original.secondScore !== null &&
    filtered.secondScore !== null
      ? round(
          filtered.secondScore -
          original.secondScore,
        )
      : null

  const coverageLoss = round(
    original.evidenceCoverage -
    filtered.evidenceCoverage,
  )

  let status: BiasStatus = 'INCONCLUSIVE'

  if (
    originalWinner === 'UNKNOWN' ||
    filteredWinner === 'UNKNOWN'
  ) {
    reasons.push(
      'Insufficient comparable verified evidence for sensitivity analysis.',
    )
  } else if (excludedSourceIds.length === 0) {
    reasons.push(
      'No brand or confirmed sponsored sources were available to exclude.',
    )
  } else if (
    (originalWinner === 'FIRST' &&
      filteredWinner === 'SECOND') ||
    (originalWinner === 'SECOND' &&
      filteredWinner === 'FIRST')
  ) {
    status = 'REVERSED'

    reasons.push(
      'The preferred phone changes after source exclusion.',
    )
  } else if (
    originalWinner !== filteredWinner ||
    Math.abs(firstScoreChange ?? 0) >=
      SCORE_CHANGE_THRESHOLD ||
    Math.abs(secondScoreChange ?? 0) >=
      SCORE_CHANGE_THRESHOLD ||
    coverageLoss >= COVERAGE_LOSS_THRESHOLD
  ) {
    status = 'SENSITIVE'

    reasons.push(
      'Scores, recommendation or evidence coverage are sensitive to source exclusion.',
    )
  } else {
    status = 'STABLE'

    reasons.push(
      'The comparison remains relatively stable under the tested source exclusion.',
    )
  }

  if (coverageLoss < 0) {
    reasons.push(
      'Evidence coverage increased after exclusion, potentially because conflicting claims were removed.',
    )
  }

  if (unknownSponsorshipSourceIds.length > 0) {
    reasons.push(
      'Some sources have unknown sponsorship status. Undisclosed sponsorship cannot be ruled out.',
    )
  }

  reasons.push(
    'Sensitivity analysis does not establish whether a source is biased or unbiased.',
  )

  if (mode === 'SAMPLE') {
    reasons.push(
      'Simulated sensitivity analysis only.',
    )
  }

  return {
    status,
    mode,
    original,
    filtered,
    originalWinner,
    filteredWinner,
    excludedSourceIds,
    excludedClaimIds,
    unknownSponsorshipSourceIds,
    firstScoreChange,
    secondScoreChange,
    coverageLoss,
    reasons,
  }
}
