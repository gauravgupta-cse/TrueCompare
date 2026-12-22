
import { useMemo, useState } from 'react'

import type { Phone } from '../schemas/phone.schema'

import type {
  VerificationTier,
} from '../schemas/evidence.schema'

import {
  claims,
  sources,
} from '../data/evidenceLoader'

import {
  verifyPhoneEvidence,
  type EvidenceResult,
} from '../engine/evidence'

import AnimatedButton from './AnimatedButton'
import AnimatedPanel from './AnimatedPanel'

interface EvidenceExplorerProps {
  firstPhone: Phone
  secondPhone: Phone
  evidence?: readonly EvidenceResult[]
}

const tierConfig = {
  VERIFIED: {
    label: 'Verified',
    style: 'bg-jade text-petrol',
    description:
      'At least two eligible independent source groups agree.',
  },
  SINGLE_SOURCE: {
    label: 'Single source',
    style: 'bg-amber-50 text-amber-800',
    description:
      'Only one independent source group supports the value.',
  },
  CONFLICTING: {
    label: 'Conflicting',
    style: 'bg-red-50 text-red-700',
    description:
      'Eligible claims report different values.',
  },
  UNVERIFIED: {
    label: 'Unverified',
    style: 'bg-glacier text-carbon',
    description:
      'No eligible evidence available.',
  },
}

const sourceLabels = {
  BRAND: 'Brand specification',
  LAB_TEST: 'Independent lab test',
  REVIEWER: 'Technology reviewer',
}

const disclosureLabels = {
  VISIBLE: 'Disclosure visible',
  NOT_VISIBLE: 'Disclosure not visible',
  NOT_APPLICABLE: 'Not applicable',
}

const specLabels: Record<string, string> = {
  'display.type': 'Display type',
  'display.sizeInches': 'Display size',
  'display.resolution': 'Display resolution',
  'display.refreshRateHz': 'Refresh rate',
  'display.peakBrightnessNits': 'Peak brightness',

  'performance.processor': 'Processor',
  'performance.ramGB': 'RAM capacity',
  'performance.storageGB': 'Storage capacity',
  'performance.storageType': 'Storage type',
  'performance.gamingBenchmarkScore':
    'Gaming benchmark',

  'camera.mainMP': 'Main camera',
  'camera.ultrawideMP': 'Ultrawide camera',
  'camera.frontMP': 'Front camera',
  'camera.ois': 'Optical stabilization',
  'camera.videoRecording': 'Video recording',
  'camera.standardizedTestScore':
    'Standardized camera test',

  'battery.capacityMah': 'Battery capacity',
  'battery.chargingWatts': 'Charging power',
  'battery.wirelessCharging': 'Wireless charging',
  'battery.testedEnduranceHours':
    'Tested battery endurance',

  'buildAndSoftware.weightGrams': 'Weight',
  'buildAndSoftware.ipRating': 'IP rating',
  'buildAndSoftware.operatingSystem':
    'Operating system',
  'buildAndSoftware.osUpdateYears':
    'OS update support',
  'buildAndSoftware.securityUpdateYears':
    'Security update support',

  'connectivity.fiveG': '5G support',
  'connectivity.wifi': 'Wi-Fi',
  'connectivity.bluetooth': 'Bluetooth',
  'connectivity.nfc': 'NFC',
  'connectivity.usb': 'USB',
  'connectivity.standardizedTestScore':
    'Connectivity test',

  price: 'Comparable purchase price',
}

const specUnits: Record<string, string> = {
  'display.sizeInches': 'inches',
  'display.refreshRateHz': 'Hz',
  'display.peakBrightnessNits': 'nits',
  'performance.ramGB': 'GB',
  'performance.storageGB': 'GB',
  'camera.mainMP': 'MP',
  'camera.ultrawideMP': 'MP',
  'camera.frontMP': 'MP',
  'battery.capacityMah': 'mAh',
  'battery.chargingWatts': 'W',
  'battery.testedEnduranceHours': 'hours',
  'buildAndSoftware.weightGrams': 'g',
  'buildAndSoftware.osUpdateYears': 'years',
  'buildAndSoftware.securityUpdateYears': 'years',
}

function getSpecLabel(specPath: string): string {
  return specLabels[specPath] ?? specPath
}

function formatValue(
  value: string | number | boolean,
  specPath: string,
): string {
  if (typeof value === 'boolean') {
    return value ? 'Supported' : 'Not supported'
  }

  if (
    specPath === 'price' &&
    typeof value === 'number'
  ) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  }

  const unit = specUnits[specPath]

  return unit
    ? `${value} ${unit}`
    : String(value)
}

function formatDate(
  value: string | null,
): string {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getSafeUrl(
  value: string | null,
): string | null {
  if (!value) return null

  try {
    const url = new URL(value)

    return url.protocol === 'https:' ||
      url.protocol === 'http:'
      ? url.href
      : null
  } catch {
    return null
  }
}

function TierBadge({
  tier,
  isSimulated,
}: {
  tier: VerificationTier
  isSimulated: boolean
}) {
  const config = tierConfig[tier]

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${config.style}`}
    >
      {isSimulated ? 'Simulated: ' : ''}
      {config.label}
    </span>
  )
}

export default function EvidenceExplorer({
  firstPhone,
  secondPhone,
  evidence,
}: EvidenceExplorerProps) {
  const [search, setSearch] = useState('')
  const [phoneFilter, setPhoneFilter] =
    useState('all')
  const [sourceFilter, setSourceFilter] =
    useState('all')
  const [tierFilter, setTierFilter] =
    useState('all')
  const [expandedClaim, setExpandedClaim] =
    useState<string | null>(null)

  const isSample =
    firstPhone.isSample &&
    secondPhone.isSample

  const isMixed =
    firstPhone.isSample !== secondPhone.isSample

  const mode = isSample ? 'SAMPLE' : 'REAL'

  const selectedPhones = useMemo(
    () => [firstPhone, secondPhone],
    [firstPhone, secondPhone],
  )

  const evidenceResults = useMemo(() => {
    if (isMixed) return []

    if (evidence) {
      return evidence.filter(
        (result) =>
          result.mode === mode &&
          result.isSimulated === isSample &&
          selectedPhones.some(
            (phone) => phone.id === result.phoneId,
          ),
      )
    }

    return selectedPhones.flatMap((phone) =>
      verifyPhoneEvidence(
        phone.id,
        claims,
        sources,
        mode,
      ),
    )
  }, [
    evidence,
    selectedPhones,
    mode,
    isSample,
    isMixed,
  ])

  const evidenceMap = useMemo(
    () =>
      new Map(
        evidenceResults.map((result) => [
          `${result.phoneId}:${result.specPath}`,
          result,
        ]),
      ),
    [evidenceResults],
  )

  const rows = useMemo(() => {
    const sourceMap = new Map(
      sources.map((source) => [
        source.id,
        source,
      ]),
    )

    const phoneMap = new Map(
      selectedPhones.map((phone) => [
        phone.id,
        phone,
      ]),
    )

    return claims.flatMap((claim) => {
      const phone = phoneMap.get(claim.phoneId)
      const source = sourceMap.get(claim.sourceId)

      if (!phone || !source) return []

      const result = evidenceMap.get(
        `${claim.phoneId}:${claim.specPath}`,
      )

      const eligible =
        result?.evidence.some(
          (item) => item.claim.id === claim.id,
        ) ?? false

      const tier: VerificationTier =
        eligible && result
          ? result.tier
          : 'UNVERIFIED'

      return [
        {
          claim,
          phone,
          source,
          result,
          eligible,
          tier,
        },
      ]
    })
  }, [selectedPhones, evidenceMap])

  const filteredRows = rows.filter((row) => {
    const query = search.trim().toLowerCase()

    const searchableText = [
      row.phone.name,
      row.source.name,
      row.claim.exactQuote,
      row.claim.specPath,
      getSpecLabel(row.claim.specPath),
      String(row.claim.value),
    ]
      .join(' ')
      .toLowerCase()

    return (
      (!query ||
        searchableText.includes(query)) &&
      (phoneFilter === 'all' ||
        row.phone.id === phoneFilter) &&
      (sourceFilter === 'all' ||
        row.source.type === sourceFilter) &&
      (tierFilter === 'all' ||
        row.tier === tierFilter)
    )
  })

  const verifiedGroups =
    evidenceResults.filter(
      (result) => result.tier === 'VERIFIED',
    ).length

  const singleSourceGroups =
    evidenceResults.filter(
      (result) =>
        result.tier === 'SINGLE_SOURCE',
    ).length

  const conflictingGroups =
    evidenceResults.filter(
      (result) => result.tier === 'CONFLICTING',
    ).length

  const unverifiedGroups =
    evidenceResults.filter(
      (result) => result.tier === 'UNVERIFIED',
    ).length

  const sourceCount = new Set(
    rows.map((row) => row.source.id),
  ).size

  function resetFilters() {
    setSearch('')
    setPhoneFilter('all')
    setSourceFilter('all')
    setTierFilter('all')
    setExpandedClaim(null)
  }

  if (isMixed) {
    return (
      <section className="premium-card p-5">
        <h2 className="text-xl text-petrol">
          Evidence unavailable
        </h2>

        <p className="mt-2 text-sm text-slate-muted">
          Sample and real phones cannot be
          compared together.
        </p>
      </section>
    )
  }

  return (
    <section className="space-y-4">
      {/* Header */}

      <div className="premium-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-verified">
              Evidence intelligence
            </p>

            <h2 className="mt-1 text-2xl text-petrol">
              Inspect the proof.
            </h2>

            <p className="mt-2 max-w-2xl text-sm text-slate-muted">
              Explore individual claims, source
              metadata, verification results and
              conflicting evidence.
            </p>
          </div>

          {isSample && (
            <span className="rounded-full bg-glacier px-3 py-1 text-xs font-medium text-petrol">
              Simulation mode
            </span>
          )}
        </div>

        {/* Summary */}

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: 'Claims',
              value: rows.length,
            },
            {
              label: 'Sources',
              value: sourceCount,
            },
            {
              label: 'Verified groups',
              value: verifiedGroups,
            },
            {
              label: 'Single-source groups',
              value: singleSourceGroups,
            },
            {
              label: 'Conflicting groups',
              value: conflictingGroups,
            },
            {
              label: 'Unverified groups',
              value: unverifiedGroups,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-mineral bg-porcelain p-3"
            >
              <p className="text-[11px] text-slate-muted">
                {stat.label}
              </p>

              <p className="numeric-text mt-1 text-2xl font-semibold text-petrol">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-muted">
          Verification groups represent a unique
          phone and specification combination.
          Multiple claims may belong to one group.
        </p>

        {isSample && (
          <div className="mt-4 rounded-xl border border-mineral bg-jade/30 p-3 text-xs leading-relaxed text-petrol">
            All displayed claims and sources are
            fictional sample data. Verification
            results are simulations, not
            real-world proof.
          </div>
        )}
      </div>

      {/* Filters */}

      <div className="premium-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1">
            <span className="text-xs font-medium text-petrol">
              Search evidence
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Battery, camera, source..."
              className="w-full rounded-control border border-mineral bg-porcelain px-3 py-2.5 text-sm text-carbon outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-petrol">
              Phone
            </span>

            <select
              value={phoneFilter}
              onChange={(event) =>
                setPhoneFilter(event.target.value)
              }
              className="w-full rounded-control border border-mineral bg-porcelain px-3 py-2.5 text-sm text-carbon"
            >
              <option value="all">
                All phones
              </option>

              {selectedPhones.map((phone) => (
                <option
                  key={phone.id}
                  value={phone.id}
                >
                  {phone.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-petrol">
              Source type
            </span>

            <select
              value={sourceFilter}
              onChange={(event) =>
                setSourceFilter(event.target.value)
              }
              className="w-full rounded-control border border-mineral bg-porcelain px-3 py-2.5 text-sm text-carbon"
            >
              <option value="all">
                All sources
              </option>

              <option value="BRAND">
                Brand
              </option>

              <option value="LAB_TEST">
                Lab test
              </option>

              <option value="REVIEWER">
                Reviewer
              </option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-petrol">
              Verification
            </span>

            <select
              value={tierFilter}
              onChange={(event) =>
                setTierFilter(event.target.value)
              }
              className="w-full rounded-control border border-mineral bg-porcelain px-3 py-2.5 text-sm text-carbon"
            >
              <option value="all">
                All verification tiers
              </option>

              {Object.entries(tierConfig).map(
                ([tier, config]) => (
                  <option
                    key={tier}
                    value={tier}
                  >
                    {config.label}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p
            className="text-xs text-slate-muted"
            aria-live="polite"
          >
            Showing {filteredRows.length} of{' '}
            {rows.length} claims
          </p>

          <AnimatedButton
            variant="ghost"
            size="sm"
            onClick={resetFilters}
          >
            Reset filters
          </AnimatedButton>
        </div>
      </div>

      {/* Evidence cards */}

      {filteredRows.length === 0 ? (
        <div className="premium-card p-8 text-center">
          <h3 className="text-lg text-petrol">
            No matching evidence
          </h3>

          <p className="mt-2 text-sm text-slate-muted">
            Try changing your search or filters.
          </p>

          <AnimatedButton
            className="mt-4"
            variant="outline"
            onClick={resetFilters}
          >
            Clear filters
          </AnimatedButton>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filteredRows.map((row) => {
            const {
              claim,
              source,
              phone,
              result,
              tier,
              eligible,
            } = row

            const expanded =
              expandedClaim === claim.id

            const safeUrl = getSafeUrl(source.url)

            return (
              <article
                key={claim.id}
                className="premium-card min-w-0 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-muted">
                    {phone.name}
                  </span>

                  <TierBadge
                    tier={tier}
                    isSimulated={isSample}
                  />
                </div>

                <h3 className="mt-3 text-lg text-petrol">
                  {getSpecLabel(claim.specPath)}
                </h3>

                <p className="numeric-text mt-1 text-2xl font-semibold text-carbon">
                  {formatValue(
                    claim.value,
                    claim.specPath,
                  )}
                </p>

                <blockquote className="mt-3 break-words rounded-xl border-l-2 border-verified bg-porcelain p-3 text-sm leading-relaxed text-carbon">
                  “{claim.exactQuote}”
                </blockquote>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-md bg-glacier/60 px-2 py-1 text-[10px] text-petrol">
                    {sourceLabels[source.type]}
                  </span>

                  {claim.isSample && (
                    <span className="rounded-md bg-porcelain px-2 py-1 text-[10px] text-slate-muted">
                      Sample claim
                    </span>
                  )}
                </div>

                <div className="mt-3 border-t border-mineral pt-3">
                  <p className="text-xs font-semibold text-petrol">
                    {source.name}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-muted">
                    {
                      disclosureLabels[
                        source.disclosureStatus
                      ]
                    }
                  </p>
                </div>

                <div className="mt-3 rounded-lg bg-porcelain p-3">
                  <p className="text-xs font-medium text-petrol">
                    Verification summary
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-slate-muted">
                    {eligible
                      ? tierConfig[tier].description
                      : 'This claim is not eligible for verification under the current rules.'}
                  </p>

                  {result && (
                    <p className="mt-2 text-[11px] text-slate-muted">
                      Specification group:{' '}
                      {result.independentSourceCount}{' '}
                      independent source group(s)
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() =>
                    setExpandedClaim(
                      expanded ? null : claim.id,
                    )
                  }
                  className="mt-3 flex w-full items-center justify-between rounded-lg border border-mineral px-3 py-2.5 text-xs font-medium text-petrol hover:bg-porcelain"
                >
                  Inspect evidence details

                  <span aria-hidden="true">
                    {expanded ? '−' : '+'}
                  </span>
                </button>

                <AnimatedPanel
                  panelKey={claim.id}
                  isOpen={expanded}
                  variant="expand"
                >
                  <div className="space-y-3 pt-3">
                    <dl className="grid gap-2 rounded-xl bg-porcelain p-3 text-xs">
                      {[
                        [
                          'Claim ID',
                          claim.id,
                        ],
                        [
                          'Source ID',
                          source.id,
                        ],
                        [
                          'Specification',
                          claim.specPath,
                        ],
                        [
                          'Claim timestamp',
                          formatDate(
                            claim.timestamp,
                          ),
                        ],
                        [
                          'Published date',
                          formatDate(
                            source.publishedAt,
                          ),
                        ],
                        [
                          'Recorded independence group',
                          source.independenceGroup,
                        ],
                        [
                          'Eligibility',
                          eligible
                            ? 'Eligible'
                            : 'Excluded',
                        ],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-slate-muted">
                            {label}
                          </dt>

                          <dd className="mt-0.5 break-all font-medium text-carbon">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {result && (
                      <div>
                        <h4 className="text-xs font-semibold text-petrol">
                          Group verification reasoning
                        </h4>

                        <ul className="mt-2 space-y-1.5">
                          {result.reasons.map(
                            (reason) => (
                              <li
                                key={reason}
                                className="text-xs leading-relaxed text-slate-muted"
                              >
                                • {reason}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}

                    {safeUrl &&
                    !claim.isSample &&
                    !source.isSample ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex text-xs font-semibold text-verified underline"
                      >
                        Open original source
                      </a>
                    ) : (
                      <p className="text-xs text-slate-muted">
                        Original source link
                        unavailable.
                      </p>
                    )}
                  </div>
                </AnimatedPanel>
              </article>
            )
          })}
        </div>
      )}

      {/* Verification methodology */}

      <div className="premium-card p-5">
        <h3 className="text-lg text-petrol">
          How verification works
        </h3>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            Object.keys(
              tierConfig,
            ) as VerificationTier[]
          ).map((tier) => (
            <div
              key={tier}
              className="rounded-xl border border-mineral p-3"
            >
              <TierBadge
                tier={tier}
                isSimulated={isSample}
              />

              <p className="mt-2 text-xs leading-relaxed text-slate-muted">
                {tierConfig[tier].description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl bg-porcelain p-3">
          <p className="text-xs leading-relaxed text-slate-muted">
            Source independence is based on recorded
            group metadata. Different websites are
            not necessarily independent sources.
            Disclosure visibility does not establish
            sponsorship or bias. Real evidence
            requires external validation.
          </p>
        </div>
      </div>
    </section>
  )
}
