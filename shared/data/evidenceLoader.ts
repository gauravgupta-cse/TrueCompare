import rawSources from './sources.json' with { type: "json" }
import rawClaims from './claims.json' with { type: "json" }

import {
  sourcesSchema,
  claimsSchema,
} from '../schemas/evidence.schema.js'

import { phones } from './phoneLoader.js'

// Validate sources
const sourceResult = sourcesSchema.safeParse(rawSources)

if (!sourceResult.success) {
  console.error(
    'Source validation failed:',
    sourceResult.error.issues
  )

  throw new Error('Invalid source data')
}

// Validate claims
const claimResult = claimsSchema.safeParse(rawClaims)

if (!claimResult.success) {
  console.error(
    'Claim validation failed:',
    claimResult.error.issues
  )

  throw new Error('Invalid claim data')
}

export const sources = sourceResult.data
export const claims = claimResult.data

// Check duplicate IDs
function checkDuplicateIds(
  items: { id: string }[],
  label: string
) {
  const ids = new Set<string>()

  for (const item of items) {
    if (ids.has(item.id)) {
      throw new Error(
        `Duplicate ${label} ID: ${item.id}`
      )
    }

    ids.add(item.id)
  }
}

checkDuplicateIds(phones, 'phone')
checkDuplicateIds(sources, 'source')
checkDuplicateIds(claims, 'claim')

// Create lookup maps
const phoneMap = new Map(
  phones.map((phone) => [phone.id, phone])
)

const sourceMap = new Map(
  sources.map((source) => [source.id, source])
)

// Validate relationships
for (const claim of claims) {
  const phone = phoneMap.get(claim.phoneId)
  const source = sourceMap.get(claim.sourceId)

  if (!phone) {
    throw new Error(
      `Invalid phone ID in claim: ${claim.id}`
    )
  }

  if (!source) {
    throw new Error(
      `Invalid source ID in claim: ${claim.id}`
    )
  }

  if (
    claim.isSample !== phone.isSample ||
    claim.isSample !== source.isSample
  ) {
    throw new Error(
      `Sample data mismatch in claim: ${claim.id}`
    )
  }
}

// Get claims for a particular phone
export function getClaimsByPhone(phoneId: string) {
  return claims.filter(
    (claim) => claim.phoneId === phoneId
  )
}

// Get evidence for a particular specification
export function getEvidence(
  phoneId: string,
  specPath: string
) {
  return claims
    .filter(
      (claim) =>
        claim.phoneId === phoneId &&
        claim.specPath === specPath
    )
    .map((claim) => ({
      ...claim,
      source: sourceMap.get(claim.sourceId)!,
    }))
}
