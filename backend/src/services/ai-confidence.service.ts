
import type {
  EvidenceContext,
} from './evidence-context.service.js'

import type {
  EvidenceCitation,
  AIConfidence,
} from '../schemas/ai-response.schema.js'

export function calculateAIConfidence(
  context: EvidenceContext,
  citations: EvidenceCitation[],
): AIConfidence {
  // Sample data must never receive real-world confidence
  if (context.isSample || context.mode === 'SAMPLE') {
    return 'NOT_EVALUATED'
  }

  // No supporting citations
  if (citations.length === 0) {
    return 'NOT_EVALUATED'
  }

  const citedClaimIds = new Set(
    citations.map((citation) => citation.claimId),
  )

  const citedEvidence = context.evidence.filter(
    (item) => citedClaimIds.has(item.claimId),
  )

  // Reject incomplete citation mapping
  if (citedEvidence.length !== citedClaimIds.size) {
    return 'NOT_EVALUATED'
  }

  const hasConflictingEvidence = citedEvidence.some(
    (item) => item.verificationTier === 'CONFLICTING',
  )

  const hasUnverifiedEvidence = citedEvidence.some(
    (item) => item.verificationTier === 'UNVERIFIED',
  )

  if (hasConflictingEvidence || hasUnverifiedEvidence) {
    return 'LOW'
  }

  const hasSingleSourceEvidence = citedEvidence.some(
    (item) => item.verificationTier === 'SINGLE_SOURCE',
  )

  if (hasSingleSourceEvidence) {
    return 'LOW'
  }

  const allIndependentlyVerified = citedEvidence.every(
    (item) =>
      item.verificationTier === 'VERIFIED' &&
      item.independentSourceCount >= 2,
  )

  if (!allIndependentlyVerified) {
    return 'LOW'
  }

  // Overall comparison has insufficient evidence
  if (!context.verdict.sufficientEvidence) {
    return 'LOW'
  }

  // Recommendation changes after source filtering
  if (
    context.verdict.biasStatus === 'REVERSED' ||
    context.verdict.biasStatus === 'SENSITIVE' ||
    context.verdict.biasStatus === 'INCONCLUSIVE'
  ) {
    return 'LOW'
  }

  if (context.verdict.confidence !== 'MEDIUM' &&
      context.verdict.confidence !== 'HIGH') {
    return 'LOW'
  }

  // Cap confidence until semantic grounding is validated
  return 'MEDIUM'
}
