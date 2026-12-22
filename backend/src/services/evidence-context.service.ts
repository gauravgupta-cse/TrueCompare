
import {
  phones,
  claims,
  sources,
  generateVerdict,
} from '@truecompare/shared'

import type { AIRequest } from '../schemas/ai-request.schema.js'

export class EvidenceContextError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'EvidenceContextError'
  }
}

export function buildEvidenceContext(request: AIRequest) {
  const firstPhone = phones.find(
    (phone) => phone.id === request.firstPhoneId,
  )

  const secondPhone = phones.find(
    (phone) => phone.id === request.secondPhoneId,
  )

  // Validate phone existence
  if (!firstPhone || !secondPhone) {
    throw new EvidenceContextError(
      'PHONE_NOT_FOUND',
      'One or both selected phones could not be found.',
    )
  }

  // Prevent comparison of the same phone
  if (firstPhone.id === secondPhone.id) {
    throw new EvidenceContextError(
      'INVALID_COMPARISON',
      'Please select two different phones.',
    )
  }

  // Prevent mixing sample and real products
  if (firstPhone.isSample !== secondPhone.isSample) {
    throw new EvidenceContextError(
      'MIXED_DATA_MODE',
      'Sample and real products cannot be compared.',
    )
  }

  const selectedPhoneIds = new Set([
    firstPhone.id,
    secondPhone.id,
  ])

  const selectedClaims = claims.filter((claim) =>
    selectedPhoneIds.has(claim.phoneId),
  )

  const selectedSourceIds = new Set(
    selectedClaims.map((claim) => claim.sourceId),
  )

  const selectedSources = sources.filter((source) =>
    selectedSourceIds.has(source.id),
  )

  // Generate verdict using the shared engine
  const verdict = generateVerdict(
    firstPhone,
    secondPhone,
    selectedClaims,
    selectedSources,
    request.priority,
  )

  // Prepare eligible evidence for Gemini
  const evidence = verdict.evidence.flatMap((result) =>
    result.evidence.map(({ claim, source }) => ({
      claimId: claim.id,
      phoneId: claim.phoneId,
      specPath: claim.specPath,
      value: claim.value,
      exactQuote: claim.exactQuote,
      timestamp: claim.timestamp,
      verificationTier: result.tier,
      independentSourceCount:
        result.independentSourceCount,
      sourceId: source.id,
      sourceName: source.name,
      sourceType: source.type,
      sourceUrl: source.url,
      publishedAt: source.publishedAt,
      disclosureStatus: source.disclosureStatus,
      isSample: claim.isSample,
    })),
  )

  const allowedClaimIds = new Set(
    evidence.map((item) => item.claimId),
  )

  return {
    question: request.question,

    priority: request.priority,

    mode: verdict.mode,

    isSample: verdict.isSimulated,

    products: [
      {
        id: firstPhone.id,
        name: firstPhone.name,
        brand: firstPhone.brand,
      },
      {
        id: secondPhone.id,
        name: secondPhone.name,
        brand: secondPhone.brand,
      },
    ],

    evidence,

    verdict: {
      status: verdict.status,
      confidence: verdict.confidence,
      headline: verdict.headline,
      explanation: verdict.explanation,
      winnerId: verdict.winnerId,
      winnerName: verdict.winnerName,
      scoreDifference: verdict.scoreDifference,
      firstScore: verdict.scoring.firstScore,
      secondScore: verdict.scoring.secondScore,
      evidenceCoverage: verdict.scoring.evidenceCoverage,
      sufficientEvidence:
        verdict.scoring.sufficientEvidence,
      biasStatus: verdict.bias.status,
      advantages: verdict.advantages,
      missingMetrics: verdict.missingMetrics,
      limitations: verdict.limitations,
    },

    allowedClaimIds,
  }
}

export type EvidenceContext = ReturnType<
  typeof buildEvidenceContext
>
