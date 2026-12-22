
import { useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'

import { phones } from './data/phoneLoader'
import { claims, sources } from './data/evidenceLoader'

import { generateVerdict } from './engine/verdict'
import {
  getPriorityWeights,
  type Priority,
} from './engine/priorities'

import PhoneVisual from './components/PhoneVisual'
import Specifications from './components/Specifications'
import EvidenceExplorer from './components/EvidenceExplorer'
import PriceComparison from './components/PriceComparison'
import Reviews from './components/Reviews'
import AIAssistant from './components/AIAssistant'

import AnimatedCard from './components/AnimatedCard'
import AnimatedTabs from './components/AnimatedTabs'
import AnimatedButton from './components/AnimatedButton'
import AnimatedPanel from './components/AnimatedPanel'
import VerdictPanel from './components/VerdictPanel'

import './components/PhoneVisual.css'
import './styles/responsive.css'

const tabs = [
  'Overview',
  'Specifications',
  'Evidence',
  'Prices',
  'Reviews',
] as const

type Tab = (typeof tabs)[number]

const priorities: Priority[] = [
  'Everyday',
  'Gaming',
  'Camera',
  'Battery',
  'Value',
]

const priorityDescriptions: Record<Priority, string> = {
  Everyday:
    'A balanced comparison for everyday usage.',
  Gaming:
    'Prioritizes performance, display and battery.',
  Camera:
    'Prioritizes comparable camera test results.',
  Battery:
    'Prioritizes endurance, capacity and charging.',
  Value:
    'Balances useful features with purchase price.',
}

const categoryLabels = {
  display: 'Display',
  performance: 'Performance',
  camera: 'Camera',
  battery: 'Battery',
  buildAndSoftware: 'Build & software',
  connectivity: 'Connectivity',
  price: 'Price',
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function SparkleIcon() {
  return (
    <svg
      width="18"
      height="18"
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

function SwapIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16m-5-5 5 5-5 5" />
      <path d="M20 17H4m5-5-5 5 5 5" />
    </svg>
  )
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

function BrandIcon() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-petrol text-jade">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 6h16M12 6v14" />
        <path d="m4 13 3 3 4-5" />
      </svg>
    </div>
  )
}

function App() {
  const [activeTab, setActiveTab] =
    useState<Tab>('Overview')

  const [priority, setPriority] =
    useState<Priority>('Everyday')

  const [firstId, setFirstId] =
    useState(phones[0].id)

  const [secondId, setSecondId] =
    useState(phones[1].id)

  const [aiOpen, setAiOpen] =
    useState(false)

  const assistantTriggerRef =
    useRef<HTMLButtonElement>(null)

  const firstPhone =
    phones.find((phone) => phone.id === firstId) ??
    phones[0]

  const secondPhone =
    phones.find((phone) => phone.id === secondId) ??
    phones[1]

  const selectedPhones = [
    firstPhone,
    secondPhone,
  ]

  const isSampleComparison =
    firstPhone.isSample &&
    secondPhone.isSample

  const comparisonKey = [
    firstPhone.id,
    secondPhone.id,
  ]
    .sort()
    .join('|')

  const assistantKey = [
    firstPhone.id,
    secondPhone.id,
    priority,
  ].join('|')

  // Deterministic intelligence engine

  const verdict = useMemo(
    () =>
      generateVerdict(
        firstPhone,
        secondPhone,
        claims,
        sources,
        priority,
      ),
    [firstPhone, secondPhone, priority],
  )

  const priorityWeights =
    getPriorityWeights(priority)

  const verifiedGroups =
    verdict.evidence.filter(
      (result) => result.tier === 'VERIFIED',
    ).length

  const selectedClaims = claims.filter(
    (claim) =>
      claim.phoneId === firstPhone.id ||
      claim.phoneId === secondPhone.id,
  )

  const selectedSourceCount = new Set(
    selectedClaims.map(
      (claim) => claim.sourceId,
    ),
  ).size

  const keyDifferences = [
    {
      label: 'Refresh rate',
      first:
        `${firstPhone.display.refreshRateHz} Hz`,
      second:
        `${secondPhone.display.refreshRateHz} Hz`,
    },
    {
      label: 'RAM',
      first:
        `${firstPhone.performance.ramGB} GB`,
      second:
        `${secondPhone.performance.ramGB} GB`,
    },
    {
      label: 'Storage',
      first:
        `${firstPhone.performance.storageGB} GB`,
      second:
        `${secondPhone.performance.storageGB} GB`,
    },
    {
      label: 'Battery capacity',
      first:
        `${firstPhone.battery.capacityMah} mAh`,
      second:
        `${secondPhone.battery.capacityMah} mAh`,
    },
    {
      label: 'Charging power',
      first:
        `${firstPhone.battery.chargingWatts} W`,
      second:
        `${secondPhone.battery.chargingWatts} W`,
    },
  ]

  function swapPhones() {
    setFirstId(secondId)
    setSecondId(firstId)
  }

  function openAssistant() {
    setAiOpen(true)

    requestAnimationFrame(() => {
      const reducedMotion =
        window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches

      document
        .getElementById('ai-assistant')
        ?.scrollIntoView({
          behavior: reducedMotion
            ? 'instant'
            : 'smooth',
          block: 'start',
        })
    })
  }

  function closeAssistant() {
    setAiOpen(false)
    assistantTriggerRef.current?.focus()
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-porcelain text-carbon">
        {/* Navigation */}

        <header className="sticky top-0 z-40 border-b border-mineral bg-porcelain/95 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 lg:px-8">
            <button
              type="button"
              onClick={() => setActiveTab('Overview')}
              className="flex shrink-0 items-center gap-2"
              aria-label="TrueCompare home"
            >
              <BrandIcon />

              <div className="text-left">
                <p className="text-xl font-bold tracking-tight text-petrol">
                  truecompare.
                </p>

                <p className="hidden text-[9px] uppercase tracking-[0.16em] text-slate-muted sm:block">
                  Intelligence studio
                </p>
              </div>
            </button>

            <nav
              className="hidden items-center gap-5 md:flex"
              aria-label="Main navigation"
            >
              {[
                {
                  label: 'Compare',
                  tab: 'Overview',
                },
                {
                  label: 'Evidence',
                  tab: 'Evidence',
                },
                {
                  label: 'Prices',
                  tab: 'Prices',
                },
                {
                  label: 'Reviews',
                  tab: 'Reviews',
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() =>
                    setActiveTab(item.tab as Tab)
                  }
                  className={`text-sm font-medium transition-colors ${
                    activeTab === item.tab
                      ? 'text-petrol'
                      : 'text-slate-muted hover:text-petrol'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <AnimatedButton
              variant="primary"
              size="sm"
              leftIcon={<SparkleIcon />}
              onClick={openAssistant}
            >
              Ask AI
            </AnimatedButton>
          </div>
        </header>

        {/* Main workspace */}

        <main className="tc-workspace mx-auto space-y-4">
          {/* Heading and selectors */}

          <section className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-verified">
                Evidence-first product comparison
              </p>

              <h1 className="tc-page-heading mt-1 font-semibold tracking-tight text-petrol">
                Beyond the spec sheet.
              </h1>

              <p className="mt-1 text-sm text-slate-muted">
                Two products. One informed decision.
              </p>
            </div>

            <div className="tc-product-selectors">
              <select
                aria-label="First phone"
                value={firstId}
                onChange={(event) =>
                  setFirstId(event.target.value)
                }
                className="rounded-control border border-mineral bg-white px-3 py-3 text-sm font-medium text-petrol"
              >
                {phones.map((phone) => (
                  <option
                    key={phone.id}
                    value={phone.id}
                    disabled={
                      phone.id === secondId ||
                      phone.isSample !==
                        secondPhone.isSample
                    }
                  >
                    {phone.name}
                  </option>
                ))}
              </select>

              <AnimatedButton
                variant="outline"
                size="icon"
                onClick={swapPhones}
                aria-label="Swap selected phones"
              >
                <SwapIcon />
              </AnimatedButton>

              <select
                aria-label="Second phone"
                value={secondId}
                onChange={(event) =>
                  setSecondId(event.target.value)
                }
                className="rounded-control border border-mineral bg-white px-3 py-3 text-sm font-medium text-petrol"
              >
                {phones.map((phone) => (
                  <option
                    key={phone.id}
                    value={phone.id}
                    disabled={
                      phone.id === firstId ||
                      phone.isSample !==
                        firstPhone.isSample
                    }
                  >
                    {phone.name}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Sample transparency */}

          {isSampleComparison && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-mineral bg-jade/25 px-4 py-3">
              <span className="rounded-full bg-petrol px-2.5 py-1 text-[10px] font-semibold text-white">
                SAMPLE MODE
              </span>

              <p className="text-xs text-petrol">
                Fictional products and evidence.
                All verification and scoring results
                are simulations.
              </p>
            </div>
          )}

          {/* Product comparison and decision */}

          <section className="tc-product-grid items-start">
            {selectedPhones.map((phone, index) => (
              <AnimatedCard
                key={phone.id}
                variant="product"
                hoverEffect
                delay={index * 0.09}
                className="tc-product-card premium-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-muted">
                    Product {index === 0 ? 'A' : 'B'}
                  </span>

                  {phone.isSample && (
                    <span className="rounded-full bg-glacier/60 px-2 py-1 text-[10px] text-petrol">
                      Sample
                    </span>
                  )}
                </div>

                <PhoneVisual
                  variant={
                    phone.id === 'sample-phone-a'
                      ? 'sage'
                      : 'glacier'
                  }
                />

                <div className="mt-3">
                  <p className="text-xs text-slate-muted">
                    {phone.brand}
                  </p>

                  <h2 className="mt-1 text-xl font-semibold text-petrol">
                    {phone.name}
                  </h2>

                  <p className="numeric-text mt-2 text-2xl font-semibold text-carbon">
                    {formatPrice(phone.price)}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-muted">
                    {phone.isSample
                      ? 'Illustrative price'
                      : 'Recorded reference price'}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    {
                      label: 'RAM',
                      value:
                        `${phone.performance.ramGB} GB`,
                    },
                    {
                      label: 'Display',
                      value:
                        `${phone.display.refreshRateHz} Hz`,
                    },
                    {
                      label: 'Battery',
                      value:
                        `${phone.battery.capacityMah} mAh`,
                    },
                  ].map((spec) => (
                    <div
                      key={spec.label}
                      className="min-w-0 rounded-lg bg-porcelain p-2"
                    >
                      <p className="text-[10px] text-slate-muted">
                        {spec.label}
                      </p>

                      <p className="numeric-text mt-1 break-words text-xs font-semibold text-petrol">
                        {spec.value}
                      </p>
                    </div>
                  ))}
                </div>

                <AnimatedButton
                  variant="outline"
                  fullWidth
                  size="sm"
                  className="mt-4"
                  rightIcon={<ArrowIcon />}
                  onClick={() => setActiveTab('Prices')}
                >
                  Compare retailer prices
                </AnimatedButton>
              </AnimatedCard>
            ))}

            <AnimatedCard
              variant="panel"
              delay={0.18}
              className="tc-decision-card min-w-0"
            >
              <VerdictPanel
                firstPhone={firstPhone}
                secondPhone={secondPhone}
                verdict={verdict}
                onViewEvidence={() =>
                  setActiveTab('Evidence')
                }
                onAskAI={openAssistant}
              />
            </AnimatedCard>
          </section>

          {/* Comparison navigation */}

          <AnimatedTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          {/* Dynamic comparison content */}

          <AnimatedPanel
            panelKey={activeTab}
            variant="fade"
          >
            {activeTab === 'Overview' && (
              <div className="tc-overview-grid">
                {/* Recorded specification differences */}

                <AnimatedCard
                  variant="panel"
                  className="premium-card p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-verified">
                        Side-by-side comparison
                      </p>

                      <h2 className="mt-1 text-xl text-petrol">
                        Key differences
                      </h2>
                    </div>

                    <AnimatedButton
                      variant="ghost"
                      size="sm"
                      rightIcon={<ArrowIcon />}
                      onClick={() =>
                        setActiveTab('Specifications')
                      }
                    >
                      All specs
                    </AnimatedButton>
                  </div>

                  <div className="tc-scroll-area mt-4">
                    <table className="w-full min-w-[340px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-mineral text-slate-muted">
                          <th className="p-2 font-medium">
                            Specification
                          </th>

                          <th className="p-2 font-medium">
                            {firstPhone.name}
                          </th>

                          <th className="p-2 font-medium">
                            {secondPhone.name}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {keyDifferences.map((item) => (
                          <tr
                            key={item.label}
                            className="border-b border-mineral/60"
                          >
                            <th
                              scope="row"
                              className="p-3 pl-2 font-medium text-slate-muted"
                            >
                              {item.label}
                            </th>

                            <td className="numeric-text p-2 font-semibold text-carbon">
                              {item.first}
                            </td>

                            <td className="numeric-text p-2 font-semibold text-carbon">
                              {item.second}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-slate-muted">
                    Recorded specifications are not
                    automatically verified evidence.
                    Larger numbers do not necessarily
                    mean better real-world performance.
                  </p>

                  {/* Evidence snapshot */}

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[
                      {
                        label: 'Claims',
                        value: selectedClaims.length,
                      },
                      {
                        label: 'Sources',
                        value: selectedSourceCount,
                      },
                      {
                        label: isSampleComparison
                          ? 'Simulated verified groups'
                          : 'Verified groups',
                        value: verifiedGroups,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-mineral bg-porcelain p-3"
                      >
                        <p className="text-[10px] text-slate-muted">
                          {stat.label}
                        </p>

                        <p className="numeric-text mt-1 text-xl font-semibold text-petrol">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </AnimatedCard>

                {/* Personalized priorities */}

                <AnimatedCard
                  variant="panel"
                  className="premium-card p-5"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-verified">
                    Personalized intelligence
                  </p>

                  <h2 className="mt-1 text-xl text-petrol">
                    What matters to you?
                  </h2>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {priorities.map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={priority === item}
                        onClick={() => setPriority(item)}
                        className={`rounded-full border px-3 py-2 text-xs font-medium transition-colors ${
                          priority === item
                            ? 'border-petrol bg-petrol text-white'
                            : 'border-mineral bg-porcelain text-petrol hover:border-petrol'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-muted">
                    {priorityDescriptions[priority]}
                  </p>

                  {/* Transparent scoring weights */}

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-petrol">
                        Scoring priorities
                      </h3>

                      <span className="text-[10px] text-slate-muted">
                        Total: 100%
                      </span>
                    </div>

                    {Object.entries(
                      priorityWeights,
                    ).map(([category, weight]) => (
                      <div key={category}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-muted">
                            {
                              categoryLabels[
                                category as keyof typeof categoryLabels
                              ]
                            }
                          </span>

                          <span className="numeric-text text-[11px] font-semibold text-petrol">
                            {weight}%
                          </span>
                        </div>

                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mineral">
                          <div
                            className="h-full rounded-full bg-verified transition-all duration-500"
                            style={{
                              width: `${weight}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 rounded-xl bg-porcelain p-3">
                    <p className="text-[11px] leading-relaxed text-slate-muted">
                      Changing your priority recalculates
                      the verdict using comparable
                      verified evidence. These weights
                      are provisional and not learned
                      from user behavior.
                    </p>
                  </div>

                  <AnimatedButton
                    variant="outline"
                    size="sm"
                    fullWidth
                    className="mt-4"
                    onClick={() => setActiveTab('Evidence')}
                  >
                    Explore supporting evidence
                  </AnimatedButton>
                </AnimatedCard>
              </div>
            )}

            {activeTab === 'Specifications' && (
              <Specifications
                firstPhone={firstPhone}
                secondPhone={secondPhone}
              />
            )}

            {activeTab === 'Evidence' && (
              <EvidenceExplorer
                key={comparisonKey}
                firstPhone={firstPhone}
                secondPhone={secondPhone}
                evidence={verdict.evidence}
              />
            )}

            {activeTab === 'Prices' && (
              <PriceComparison
                key={comparisonKey}
                firstPhone={firstPhone}
                secondPhone={secondPhone}
              />
            )}

            {activeTab === 'Reviews' && (
              <Reviews
                key={comparisonKey}
                firstPhone={firstPhone}
                secondPhone={secondPhone}
              />
            )}
          </AnimatedPanel>

          {/* AI Assistant */}

          <section
            id="ai-assistant"
            className="tc-assistant-panel premium-card overflow-hidden"
          >
            <button
              ref={assistantTriggerRef}
              type="button"
              aria-expanded={aiOpen}
              aria-controls="assistant-content"
              onClick={() =>
                setAiOpen((current) => !current)
              }
              className="flex w-full items-center justify-between gap-3 p-4 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-petrol text-jade">
                  <SparkleIcon />
                </div>

                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-petrol">
                    Ask TrueCompare
                  </h2>

                  <p className="mt-1 text-xs text-slate-muted">
                    Evidence-first AI assistant Â· Preview
                  </p>
                </div>
              </div>

              <span
                className="text-xl text-petrol"
                aria-hidden="true"
              >
                {aiOpen ? 'âˆ’' : '+'}
              </span>
            </button>

            <div id="assistant-content">
              <AnimatedPanel
                panelKey={assistantKey}
                isOpen={aiOpen}
                variant="expand"
                preserveState
              >
                <AIAssistant
                  firstPhone={firstPhone}
                  secondPhone={secondPhone}
                  priority={priority}
                  onClose={closeAssistant}
                />
              </AnimatedPanel>
            </div>
          </section>

          {/* Footer */}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-mineral py-4">
            <p className="text-xs font-semibold text-petrol">
              truecompare.
            </p>

            <p className="text-[11px] text-slate-muted">
              Evidence before influence. Clarity before
              conclusions.
            </p>

            <span className="text-[10px] text-slate-muted">
              Intelligence engine Â· Prototype V1
            </span>
          </footer>
        </main>
      </div>
    </MotionConfig>
  )
}

export default App
