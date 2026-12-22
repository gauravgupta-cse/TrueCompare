
import type {
  Claim,
  Source,
  VerificationTier,
} from '../schemas/evidence.schema.js'

export type EvidenceMode = 'REAL' | 'SAMPLE'

export interface EvidenceItem {
  claim: Claim
  source: Source
}

export interface EvidenceResult {
  phoneId: string
  specPath: string
  tier: VerificationTier
  mode: EvidenceMode
  isSimulated: boolean
  agreedValue: Claim['value'] | null
  totalClaims: number
  eligibleClaims: number
  independentSourceCount: number
  evidence: EvidenceItem[]
  excludedClaimIds: string[]
  reasons: string[]
}

function normalizeValue(value: Claim['value']): string {
  if (typeof value === 'string') {
    return `string:${value.trim().toLowerCase()}`
  }

  return `${typeof value}:${String(value)}`
}

function hasValidUrl(url: string | null): boolean {
  if (!url) return false

  try {
    const parsed = new URL(url)

    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:'
    )
  } catch {
    return false
  }
}

function isEligible(
  claim: Claim,
  source: Source,
  mode: EvidenceMode,
  validatedClaimIds: ReadonlySet<string>,
): boolean {
  if (!claim.exactQuote.trim()) return false

  if (!source.independenceGroup.trim()) return false

  if (mode === 'SAMPLE') {
    return claim.isSample && source.isSample
  }

  if (claim.isSample || source.isSample) {
    return false
  }

  if (!hasValidUrl(source.url)) {
    return false
  }

  // Real claims require external evidence validation.
  return validatedClaimIds.has(claim.id)
}

export function verifyEvidence(
  phoneId: string,
  specPath: string,
  claims: readonly Claim[],
  sources: readonly Source[],
  mode: EvidenceMode = 'REAL',
  validatedClaimIds: ReadonlySet<string> = new Set<string>(),
): EvidenceResult {
  const relevantClaims = claims.filter(
    (claim) =>
      claim.phoneId === phoneId &&
      claim.specPath === specPath,
  )

  const sourceMap = new Map(
    sources.map((source) => [source.id, source]),
  )

  const evidence: EvidenceItem[] = []
  const excludedClaimIds: string[] = []
  const reasons: string[] = []

  for (const claim of relevantClaims) {
    const source = sourceMap.get(claim.sourceId)

    if (
      !source ||
      !isEligible(
        claim,
        source,
        mode,
        validatedClaimIds,
      )
    ) {
      excludedClaimIds.push(claim.id)
      continue
    }

    evidence.push({ claim, source })
  }

  const independentGroups = new Set(
    evidence.map(
      (item) => item.source.independenceGroup.trim(),
    ),
  )

  const valueGroups = new Map<
    string,
    EvidenceItem[]
  >()

  for (const item of evidence) {
    const key = normalizeValue(item.claim.value)

    const existing = valueGroups.get(key) ?? []

    existing.push(item)

    valueGroups.set(key, existing)
  }

  let tier: VerificationTier = 'UNVERIFIED'
  let agreedValue: Claim['value'] | null = null

  if (evidence.length === 0) {
    reasons.push('No eligible evidence available.')
  } else if (valueGroups.size > 1) {
    tier = 'CONFLICTING'

    reasons.push(
      'Eligible evidence reports conflicting values.',
    )
  } else {
    agreedValue = evidence[0].claim.value

    if (independentGroups.size >= 2) {
      tier = 'VERIFIED'

      reasons.push(
        'At least two recorded independent source groups agree.',
      )
    } else {
      tier = 'SINGLE_SOURCE'

      reasons.push(
        'Evidence comes from only one independent source group.',
      )
    }
  }

  if (excludedClaimIds.length > 0) {
    reasons.push(
      `${excludedClaimIds.length} claim(s) excluded due to eligibility requirements.`,
    )
  }

  if (mode === 'SAMPLE') {
    reasons.push(
      'Simulated verification only. Not real-world proof.',
    )
  }

  return {
    phoneId,
    specPath,
    tier,
    mode,
    isSimulated: mode === 'SAMPLE',
    agreedValue,
    totalClaims: relevantClaims.length,
    eligibleClaims: evidence.length,
    independentSourceCount: independentGroups.size,
    evidence,
    excludedClaimIds,
    reasons,
  }
}

export function verifyPhoneEvidence(
  phoneId: string,
  claims: readonly Claim[],
  sources: readonly Source[],
  mode: EvidenceMode = 'REAL',
  validatedClaimIds: ReadonlySet<string> = new Set<string>(),
): EvidenceResult[] {
  const specPaths = [
    ...new Set(
      claims
        .filter((claim) => claim.phoneId === phoneId)
        .map((claim) => claim.specPath),
    ),
  ]

  return specPaths.map((specPath) =>
    verifyEvidence(
      phoneId,
      specPath,
      claims,
      sources,
      mode,
      validatedClaimIds,
    ),
  )
}
