
import { useState } from 'react'

import type { Phone } from '../schemas/phone.schema'
import type { VerdictResult } from '../engine/verdict'

import AnimatedButton from './AnimatedButton'
import IntelligenceDrawer from './IntelligenceDrawer'

interface VerdictPanelProps {
  firstPhone: Phone
  secondPhone: Phone
  verdict: VerdictResult
  onViewEvidence: () => void
  onAskAI: () => void
}

function formatScore(
  score: number | null,
): string {
  return score === null
    ? '—'
    : score.toFixed(1)
}

function ArrowIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  )
}

function SparkleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M12 3 14.5 9.5 21 12 14.5 14.5 12 21 9.5 14.5 3 12 9.5 9.5Z" />
    </svg>
  )
}

export default function VerdictPanel({
  firstPhone,
  secondPhone,
  verdict,
  onViewEvidence,
  onAskAI,
}: VerdictPanelProps) {
  const [drawerOpen, setDrawerOpen] =
    useState(false)

  const coverage =
    verdict.scoring.evidenceCoverage

  const headline = verdict.headline.replace(
    /^Simulation: /,
    '',
  )

  const explanation =
    verdict.explanation.replace(
      /^Sample data only\. /,
      '',
    )

  return (
    <>
      {/* Compact decision brief */}

      <section
        aria-label="TrueCompare decision brief"
        className="flex h-full min-w-0 flex-col rounded-card border border-petrol bg-petrol p-5 text-white shadow-card"
      >
        {/* Header */}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-jade">
            <SparkleIcon />

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em]">
              Decision brief
            </span>
          </div>

          {verdict.isSimulated && (
            <span className="rounded-full border border-white/15 px-2 py-1 text-[9px] text-jade">
              Simulation
            </span>
          )}
        </div>

        {/* Editorial heading */}

        <div className="mt-4">
          <h2 className="text-2xl font-semibold leading-tight tracking-tight text-white">
            Clarity, not hype.
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-white/65">
            Your priorities. Transparent evidence.
            An informed decision.
          </p>
        </div>

        {/* Dynamic verdict */}

        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-jade" />

            <span className="text-[10px] font-medium uppercase tracking-wider text-jade">
              Current verdict
            </span>
          </div>

          <h3 className="mt-2 text-sm font-semibold text-white">
            {headline}
          </h3>

          <p className="mt-1.5 text-[11px] leading-relaxed text-white/70">
            {explanation}
          </p>
        </div>

        {/* Selected priority */}

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] text-white/60">
            Selected priority
          </span>

          <span className="rounded-full bg-jade/10 px-3 py-1 text-[10px] font-semibold text-jade">
            {verdict.priority}
          </span>
        </div>

        {/* Compact score summary */}

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            {
              label: 'Phone A',
              title: firstPhone.name,
              value: formatScore(
                verdict.scoring.firstScore,
              ),
            },
            {
              label: 'Phone B',
              title: secondPhone.name,
              value: formatScore(
                verdict.scoring.secondScore,
              ),
            },
            {
              label: 'Coverage',
              title:
                'Comparable evidence coverage',
              value: `${Number(
                coverage.toFixed(1),
              )}%`,
            },
          ].map((item) => (
            <div
              key={item.label}
              title={item.title}
              className="min-w-0 rounded-lg border border-white/10 bg-white/5 px-2 py-2.5"
            >
              <p className="text-[10px] text-white/60">
                {item.label}
              </p>

              <p className="numeric-text mt-1 text-xl font-semibold text-white">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Main drawer trigger */}

        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setDrawerOpen(true)}
          className="mt-4 flex w-full items-center justify-between gap-2 rounded-control bg-jade px-3 py-3 text-xs font-semibold text-petrol transition-colors hover:bg-white"
        >
          <span>View full analysis</span>

          <ArrowIcon />
        </button>

        {/* Secondary actions */}

        <div className="mt-2 grid grid-cols-2 gap-2">
          <AnimatedButton
            variant="outline"
            size="sm"
            fullWidth
            className="!border-white/20 !bg-transparent !text-white hover:!bg-white/10"
            onClick={onViewEvidence}
          >
            Evidence
          </AnimatedButton>

          <AnimatedButton
            variant="outline"
            size="sm"
            fullWidth
            className="!border-white/20 !bg-transparent !text-white hover:!bg-white/10"
            leftIcon={<SparkleIcon />}
            onClick={onAskAI}
          >
            Ask AI
          </AnimatedButton>
        </div>

        {/* Transparency */}

        <p className="mt-3 text-[9px] leading-relaxed text-white/60">
          {verdict.isSimulated
            ? 'Sample data only. Not real purchasing advice.'
            : 'Relative scores based on comparable verified evidence.'}
        </p>
      </section>

      {/* Independent intelligence drawer */}

      <IntelligenceDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        firstPhone={firstPhone}
        secondPhone={secondPhone}
        verdict={verdict}
      />
    </>
  )
}