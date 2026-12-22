
import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'

import type { Phone } from '../schemas/phone.schema'
import type { VerdictResult } from '../engine/verdict'

import {
  MINIMUM_EVIDENCE_COVERAGE,
} from '../engine/scoring'

interface IntelligenceDrawerProps {
  isOpen: boolean
  onClose: () => void
  firstPhone: Phone
  secondPhone: Phone
  verdict: VerdictResult
}

const categoryLabels: Record<string, string> = {
  display: 'Display',
  performance: 'Performance',
  camera: 'Camera',
  battery: 'Battery',
  buildAndSoftware: 'Build & software',
  connectivity: 'Connectivity',
  price: 'Price',
}

function formatScore(
  value: number | null,
): string {
  return value === null
    ? '—'
    : value.toFixed(1)
}

function formatPercent(value: number): string {
  return `${Number(value.toFixed(1))}%`
}

function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (letter) =>
      letter.toUpperCase(),
    )
}

function ScoreBar({
  name,
  score,
}: {
  name: string
  score: number | null
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-muted">
          {name}
        </span>

        <span className="numeric-text text-sm font-semibold text-petrol">
          {formatScore(score)}
        </span>
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-mineral">
        <div
          className="h-full rounded-full bg-verified"
          style={{
            width: `${score ?? 0}%`,
          }}
        />
      </div>
    </div>
  )
}

export default function IntelligenceDrawer({
  isOpen,
  onClose,
  firstPhone,
  secondPhone,
  verdict,
}: IntelligenceDrawerProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null)

  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    }

    if (!isOpen && dialog.open) {
      dialog.close()
    }

    if (!isOpen) return

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow =
        previousOverflow
    }
  }, [isOpen])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="intelligence-drawer-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {isOpen && (
        <motion.aside
          initial={
            reducedMotion
              ? false
              : { x: '100%' }
          }
          animate={{ x: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.35,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute right-0 top-0 flex h-full w-full flex-col overflow-hidden bg-porcelain shadow-2xl sm:max-w-[520px]"
        >
          {/* Drawer header */}

          <header className="shrink-0 bg-petrol px-5 py-5 text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-jade">
                  TrueCompare Intelligence
                </p>

                <h2
                  id="intelligence-drawer-title"
                  className="mt-2 text-2xl font-semibold"
                >
                  Decision analysis
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-white/70">
                  Understand the evidence behind
                  your comparison.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close intelligence analysis"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 text-white transition-colors hover:bg-white/10"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-jade">
                {verdict.priority}
              </span>

              {verdict.isSimulated && (
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-jade">
                  Simulation mode
                </span>
              )}
            </div>
          </header>

          {/* Independently scrollable content */}

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">

            {/* Verdict overview */}

            <section className="rounded-card border border-mineral bg-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-verified">
                Decision summary
              </p>

              <h3 className="mt-2 text-xl font-semibold text-petrol">
                {verdict.headline}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-muted">
                {verdict.explanation}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-porcelain p-3">
                  <p className="text-[11px] text-slate-muted">
                    Verdict status
                  </p>

                  <p className="mt-1 text-sm font-semibold text-petrol">
                    {formatLabel(verdict.status)}
                  </p>
                </div>

                <div className="rounded-xl bg-porcelain p-3">
                  <p className="text-[11px] text-slate-muted">
                    Confidence
                  </p>

                  <p className="mt-1 text-sm font-semibold text-petrol">
                    {formatLabel(
                      verdict.confidence,
                    )}
                  </p>
                </div>
              </div>
            </section>

            {/* Weighted scores */}

            <section className="rounded-card border border-mineral bg-white p-4">
              <h3 className="text-base font-semibold text-petrol">
                Weighted comparison
              </h3>

              <div className="mt-4 space-y-4">
                <ScoreBar
                  name={firstPhone.name}
                  score={verdict.scoring.firstScore}
                />

                <ScoreBar
                  name={secondPhone.name}
                  score={verdict.scoring.secondScore}
                />
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-slate-muted">
                Relative scores out of 100.
                Unavailable scores are shown as —.
                These are not absolute quality ratings.
              </p>
            </section>

            {/* Evidence coverage */}

            <section className="rounded-card border border-mineral bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-petrol">
                  Evidence coverage
                </h3>

                <span className="numeric-text text-2xl font-semibold text-petrol">
                  {formatPercent(
                    verdict.scoring.evidenceCoverage,
                  )}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Evidence coverage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  verdict.scoring.evidenceCoverage
                }
                className="relative mt-3 h-2 overflow-hidden rounded-full bg-mineral"
              >
                <div
                  className="h-full rounded-full bg-verified"
                  style={{
                    width: `${verdict.scoring.evidenceCoverage}%`,
                  }}
                />

                <div
                  className="absolute inset-y-0 w-px bg-petrol"
                  style={{
                    left: `${MINIMUM_EVIDENCE_COVERAGE}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-xs text-slate-muted">
                Minimum required coverage:{' '}
                {MINIMUM_EVIDENCE_COVERAGE}%
              </p>

              {!verdict.scoring.sufficientEvidence && (
                <div className="mt-3 rounded-xl bg-porcelain p-3 text-xs leading-relaxed text-slate-muted">
                  More comparable verified evidence
                  is required before a reliable
                  score can be generated.
                </div>
              )}
            </section>

            {/* Category-level analysis */}

            <section className="rounded-card border border-mineral bg-white p-4">
              <h3 className="text-base font-semibold text-petrol">
                Category breakdown
              </h3>

              <p className="mt-1 text-xs text-slate-muted">
                Weights for your selected priority.
              </p>

              <div className="mt-4 space-y-3">
                {verdict.scoring.categories.map(
                  (category) => (
                    <div
                      key={category.category}
                      className="rounded-xl border border-mineral p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-petrol">
                          {
                            categoryLabels[
                              category.category
                            ] ?? category.category
                          }
                        </p>

                        <span className="text-[11px] text-slate-muted">
                          {category.weight}% weight
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mineral">
                        <div
                          className="h-full rounded-full bg-verified"
                          style={{
                            width: `${category.weight}%`,
                          }}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div>
                          <p className="text-[10px] text-slate-muted">
                            Phone A
                          </p>

                          <p className="mt-1 text-sm font-semibold text-petrol">
                            {formatScore(
                              category.firstScore,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-muted">
                            Phone B
                          </p>

                          <p className="mt-1 text-sm font-semibold text-petrol">
                            {formatScore(
                              category.secondScore,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-muted">
                            Coverage
                          </p>

                          <p className="mt-1 text-sm font-semibold text-petrol">
                            {category.weight === 0
                              ? 'N/A'
                              : formatPercent(
                                  category.coverage,
                                )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </section>

            {/* Bias sensitivity analysis */}

            <section className="rounded-card bg-petrol p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">
                  Source sensitivity
                </h3>

                <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-jade">
                  {formatLabel(verdict.bias.status)}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-white/70">
                Recalculates the comparison after
                excluding brand and confirmed
                sponsored sources.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-[10px] text-white/65">
                    Original coverage
                  </p>

                  <p className="numeric-text mt-1 text-xl font-semibold">
                    {formatPercent(
                      verdict.bias.original
                        .evidenceCoverage,
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-[10px] text-white/65">
                    Filtered coverage
                  </p>

                  <p className="numeric-text mt-1 text-xl font-semibold">
                    {formatPercent(
                      verdict.bias.filtered
                        .evidenceCoverage,
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-white/60">
                      <th className="py-2">
                        Scores
                      </th>

                      <th className="py-2">
                        Original
                      </th>

                      <th className="py-2">
                        Filtered
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <th className="py-2 font-medium">
                        Phone A
                      </th>

                      <td>
                        {formatScore(
                          verdict.bias.original
                            .firstScore,
                        )}
                      </td>

                      <td>
                        {formatScore(
                          verdict.bias.filtered
                            .firstScore,
                        )}
                      </td>
                    </tr>

                    <tr>
                      <th className="py-2 font-medium">
                        Phone B
                      </th>

                      <td>
                        {formatScore(
                          verdict.bias.original
                            .secondScore,
                        )}
                      </td>

                      <td>
                        {formatScore(
                          verdict.bias.filtered
                            .secondScore,
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-3 space-y-2 border-t border-white/10 pt-3 text-xs text-white/75">
                <p>
                  Excluded sources:{' '}
                  {
                    verdict.bias.excludedSourceIds
                      .length
                  }
                </p>

                <p>
                  Excluded claims:{' '}
                  {
                    verdict.bias.excludedClaimIds
                      .length
                  }
                </p>

                <p>
                  Unknown sponsorship:{' '}
                  {
                    verdict.bias
                      .unknownSponsorshipSourceIds
                      .length
                  }{' '}
                  sources
                </p>
              </div>

              <ul className="mt-3 space-y-2">
                {verdict.bias.reasons.map(
                  (reason) => (
                    <li
                      key={reason}
                      className="text-[11px] leading-relaxed text-jade/85"
                    >
                      • {reason}
                    </li>
                  ),
                )}
              </ul>
            </section>

            {/* Supported advantages */}

            {verdict.advantages.length > 0 && (
              <section className="rounded-card border border-mineral bg-white p-4">
                <h3 className="text-base font-semibold text-petrol">
                  Evidence-supported advantages
                </h3>

                <div className="mt-3 space-y-2">
                  {verdict.advantages.map(
                    (advantage) => (
                      <div
                        key={advantage.specPath}
                        className="rounded-xl bg-porcelain p-3"
                      >
                        <p className="text-xs font-semibold text-petrol">
                          {advantage.label}
                        </p>

                        <p className="mt-1 text-sm text-carbon">
                          {advantage.phoneName}:{' '}
                          {advantage.value} vs{' '}
                          {advantage.comparedValue}
                        </p>

                        <p className="mt-1 text-[11px] text-slate-muted">
                          {advantage.claimIds.length}{' '}
                          supporting claims
                        </p>
                      </div>
                    ),
                  )}
                </div>
              </section>
            )}

            {/* Missing evidence */}

            {verdict.missingMetrics.length > 0 && (
              <section className="rounded-card border border-mineral bg-white p-4">
                <h3 className="text-base font-semibold text-petrol">
                  Missing evidence
                </h3>

                <p className="mt-2 text-xs text-slate-muted">
                  These metrics lack comparable
                  verified evidence.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {verdict.missingMetrics.map(
                    (metric) => (
                      <span
                        key={metric}
                        className="break-all rounded-lg bg-porcelain px-2.5 py-1.5 text-[11px] text-petrol"
                      >
                        {metric}
                      </span>
                    ),
                  )}
                </div>
              </section>
            )}

            {/* Transparency */}

            <section className="rounded-card border border-mineral bg-white p-4">
              <h3 className="text-base font-semibold text-petrol">
                Methodology & limitations
              </h3>

              <ul className="mt-3 space-y-2">
                {verdict.limitations.map(
                  (limitation) => (
                    <li
                      key={limitation}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-muted"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-verified" />

                      {limitation}
                    </li>
                  ),
                )}
              </ul>
            </section>
          </div>

          {/* Sticky drawer footer */}

          <footer className="shrink-0 border-t border-mineral bg-white p-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-control bg-petrol px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-petrol/90"
            >
              Back to comparison
            </button>

            <p className="mt-2 text-center text-[10px] text-slate-muted">
              {verdict.isSimulated
                ? 'Simulation only. Not real purchasing advice.'
                : 'Evidence before influence.'}
            </p>
          </footer>
        </motion.aside>
      )}
    </dialog>
  )
}
