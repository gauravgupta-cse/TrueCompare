
import type {
  EvidenceContext,
} from './evidence-context.service.js'

import {
  evidenceCitationSchema,
  type EvidenceCitation,
  type AIGeneratedResponse,
} from '../schemas/ai-response.schema.js'

export class CitationVerificationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'CitationVerificationError'
  }
}

export function verifyCitations(
  response: AIGeneratedResponse,
  context: EvidenceContext,
): EvidenceCitation[] {
  // Remove duplicate claim IDs
  const uniqueClaimIds = [
    ...new Set(response.evidenceClaimIds),
  ]

  // Create a lookup map from server-side evidence
  const evidenceMap = new Map(
    context.evidence.map((item) => [
      item.claimId,
      item,
    ]),
  )

  const citations: EvidenceCitation[] = []

  for (const claimId of uniqueClaimIds) {
    // Reject claim IDs outside the allowed context
    if (!context.allowedClaimIds.has(claimId)) {
      throw new CitationVerificationError(
        'INVALID_CITATION',
        'The AI returned an unsupported claim ID.',
      )
    }

    const evidence = evidenceMap.get(claimId)

    if (!evidence) {
      throw new CitationVerificationError(
        'EVIDENCE_NOT_FOUND',
        'Supporting evidence could not be found.',
      )
    }

    // Ensure evidence belongs to selected products
    const belongsToComparison = context.products.some(
      (product) => product.id === evidence.phoneId,
    )

    if (!belongsToComparison) {
      throw new CitationVerificationError(
        'UNRELATED_CITATION',
        'The citation does not belong to this comparison.',
      )
    }

    // Prevent mixing sample and real evidence
    if (evidence.isSample !== context.isSample) {
      throw new CitationVerificationError(
        'CITATION_MODE_MISMATCH',
        'The citation does not match the comparison mode.',
      )
    }

    // Retrieve original source details
    const citation = {
      claimId: evidence.claimId,
      sourceName: evidence.sourceName,
      exactQuote: evidence.exactQuote,
      url: evidence.isSample
        ? null
        : evidence.sourceUrl,
    }

    // Validate final citation structure
    const validation =
      evidenceCitationSchema.safeParse(citation)

    if (!validation.success) {
      throw new CitationVerificationError(
        'INVALID_CITATION_STRUCTURE',
        'The citation failed structure validation.',
      )
    }

    citations.push(validation.data)
  }

  return citations
}
