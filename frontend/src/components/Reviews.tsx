
import { useState } from 'react'
import type { Phone } from '../schemas/phone.schema'

type ReviewsProps = {
  firstPhone: Phone
  secondPhone: Phone
}

type ReviewType = 'REVIEWER' | 'OWNER'

type Sentiment = 'POSITIVE' | 'NEGATIVE' | 'MIXED'

type Review = {
  id: string
  phoneId: string
  source: string
  type: ReviewType
  category: string
  sentiment: Sentiment
  quote: string
  disclosure: 'VISIBLE' | 'NOT_VISIBLE' | 'UNKNOWN'
  publishedAt: string | null
  url: string | null
  isSample: boolean
}

// Fictional demonstration data only

const reviews: Review[] = [
  {
    id: 'sample-review-001',
    phoneId: 'sample-phone-a',
    source: 'Sample Technology Reviewer A',
    type: 'REVIEWER',
    category: 'Display',
    sentiment: 'POSITIVE',
    quote: 'SAMPLE: Scrolling feels smooth during everyday use.',
    disclosure: 'VISIBLE',
    publishedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-review-002',
    phoneId: 'sample-phone-a',
    source: 'Sample Owner A',
    type: 'OWNER',
    category: 'Performance',
    sentiment: 'NEGATIVE',
    quote: 'SAMPLE: The device feels warm during extended gaming.',
    disclosure: 'UNKNOWN',
    publishedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-review-003',
    phoneId: 'sample-phone-a',
    source: 'Sample Owner B',
    type: 'OWNER',
    category: 'Battery',
    sentiment: 'POSITIVE',
    quote: 'SAMPLE: Charging feels convenient for my daily routine.',
    disclosure: 'UNKNOWN',
    publishedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-review-004',
    phoneId: 'sample-phone-b',
    source: 'Sample Technology Reviewer B',
    type: 'REVIEWER',
    category: 'Camera',
    sentiment: 'MIXED',
    quote: 'SAMPLE: Daylight photos look good, but low-light results vary.',
    disclosure: 'NOT_VISIBLE',
    publishedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-review-005',
    phoneId: 'sample-phone-b',
    source: 'Sample Owner C',
    type: 'OWNER',
    category: 'Battery',
    sentiment: 'POSITIVE',
    quote: 'SAMPLE: Battery endurance meets my everyday needs.',
    disclosure: 'UNKNOWN',
    publishedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-review-006',
    phoneId: 'sample-phone-b',
    source: 'Sample Owner D',
    type: 'OWNER',
    category: 'Build',
    sentiment: 'NEGATIVE',
    quote: 'SAMPLE: The phone feels heavy during prolonged use.',
    disclosure: 'UNKNOWN',
    publishedAt: null,
    url: null,
    isSample: true,
  },
]

const sentimentStyles = {
  POSITIVE: 'bg-jade text-verified',
  NEGATIVE: 'bg-[#F8E6E6] text-contradiction',
  MIXED: 'bg-[#FAF1E9] text-warning',
}

const sentimentLabels = {
  POSITIVE: 'Positive experience',
  NEGATIVE: 'Reported concern',
  MIXED: 'Mixed experience',
}

const disclosureLabels = {
  VISIBLE: 'Disclosure visible',
  NOT_VISIBLE: 'Disclosure not visible',
  UNKNOWN: 'Disclosure unknown',
}

function getSafeUrl(value: string | null) {
  if (!value) return null

  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function formatDate(value: string | null) {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Invalid timestamp'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(date)
}

function Reviews({
  firstPhone,
  secondPhone,
}: ReviewsProps) {
  const [search, setSearch] = useState('')

  const [typeFilter, setTypeFilter] =
    useState<'ALL' | ReviewType>('ALL')

  const [sentimentFilter, setSentimentFilter] =
    useState<'ALL' | Sentiment>('ALL')

  const selectedPhones = [firstPhone, secondPhone]

  const selectedReviews = reviews.filter((review) =>
    selectedPhones.some(
      (phone) =>
        phone.id === review.phoneId &&
        phone.isSample === review.isSample,
    ),
  )

  const visibleReviews = selectedReviews.filter((review) => {
    const matchesType =
      typeFilter === 'ALL' ||
      review.type === typeFilter

    const matchesSentiment =
      sentimentFilter === 'ALL' ||
      review.sentiment === sentimentFilter

    const matchesSearch = [
      review.category,
      review.quote,
      review.source,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    return (
      matchesType &&
      matchesSentiment &&
      matchesSearch
    )
  })

  function resetFilters() {
    setSearch('')
    setTypeFilter('ALL')
    setSentimentFilter('ALL')
  }

  return (
    <section className="space-y-4">

      {/* WORKSPACE HEADER */}

      <article className="premium-card p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-verified">
              BEYOND THE NUMBERS
            </p>

            <h2 className="mt-1 text-2xl font-bold text-petrol">
              Reviews & Owner Insights
            </h2>

            <p className="mt-1 text-sm text-slate-muted">
              Explore reviewer opinions and reported
              ownership experiences.
            </p>
          </div>

          <div className="rounded-xl bg-jade px-5 py-3">
            <p className="numeric-text text-2xl font-bold text-petrol">
              {selectedReviews.length}
            </p>

            <p className="text-xs text-petrol">
              Recorded reviews
            </p>
          </div>

        </div>
      </article>

      {/* TRANSPARENCY NOTICE */}

      <div className="rounded-panel border border-[#DCC7B8] bg-[#FAF1E9] p-4">

        <h3 className="text-sm font-bold text-warning">
          Review transparency
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-carbon">
          {selectedReviews.some((review) => review.isSample) &&
            'All sample reviews are fictional demonstration content. '}

          Individual experiences are subjective.
          Reported concerns do not establish widespread
          product defects. Disclosure visibility does not
          prove sponsorship or independence.
        </p>

      </div>

      {/* PRODUCT REVIEW SUMMARIES */}

      <div className="grid gap-4 md:grid-cols-2">

        {selectedPhones.map((phone) => {
          const phoneReviews = selectedReviews.filter(
            (review) => review.phoneId === phone.id,
          )

          const positive = phoneReviews.filter(
            (review) => review.sentiment === 'POSITIVE',
          ).length

          const negative = phoneReviews.filter(
            (review) => review.sentiment === 'NEGATIVE',
          ).length

          const mixed = phoneReviews.filter(
            (review) => review.sentiment === 'MIXED',
          ).length

          const total = phoneReviews.length

          return (
            <article
              key={phone.id}
              className={`rounded-card p-5 ${
                phone.id === 'sample-phone-a'
                  ? 'bg-sage'
                  : 'bg-glacier'
              }`}
            >

              <h3 className="text-lg font-bold text-petrol">
                {phone.name}
              </h3>

              <p className="mt-1 text-xs text-slate-muted">
                {total} recorded reviews
                {phone.isSample && ' · Sample data'}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2">

                {[
                  {
                    label: 'Positive',
                    value: positive,
                    color: 'text-verified',
                  },
                  {
                    label: 'Concerns',
                    value: negative,
                    color: 'text-contradiction',
                  },
                  {
                    label: 'Mixed',
                    value: mixed,
                    color: 'text-warning',
                  },
                ].map((item) => (

                  <div
                    key={item.label}
                    className="rounded-xl bg-white/60 p-3"
                  >
                    <p className={`numeric-text text-2xl font-bold ${item.color}`}>
                      {item.value}
                    </p>

                    <p className="text-xs text-slate-muted">
                      {item.label}
                    </p>
                  </div>

                ))}

              </div>

              {total > 0 && (
                <div
                  role="img"
                  aria-label={`${positive} positive, ${negative} negative and ${mixed} mixed reviews`}
                  className="mt-4 flex h-2 overflow-hidden rounded-full bg-white"
                >
                  <div
                    className="bg-verified"
                    style={{
                      width: `${positive / total * 100}%`,
                    }}
                  />

                  <div
                    className="bg-contradiction"
                    style={{
                      width: `${negative / total * 100}%`,
                    }}
                  />

                  <div
                    className="bg-copper"
                    style={{
                      width: `${mixed / total * 100}%`,
                    }}
                  />
                </div>
              )}

              <p className="mt-3 text-xs text-slate-muted">
                Distribution of collected reviews only,
                not an overall customer satisfaction score.
              </p>

            </article>
          )
        })}

      </div>

      {/* SEARCH AND FILTERS */}

      <article className="premium-card p-4">

        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_auto]">

          <div>
            <label
              htmlFor="review-search"
              className="mb-1.5 block text-xs text-slate-muted"
            >
              Search reviews
            </label>

            <input
              id="review-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Battery, gaming, camera..."
              className="w-full rounded-xl border border-mineral bg-porcelain px-3 py-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="review-type"
              className="mb-1.5 block text-xs text-slate-muted"
            >
              Review type
            </label>

            <select
              id="review-type"
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(
                  event.target.value as 'ALL' | ReviewType,
                )
              }
              className="w-full rounded-xl border border-mineral bg-porcelain px-3 py-3 text-sm"
            >
              <option value="ALL">All reviews</option>
              <option value="REVIEWER">Reviewers</option>
              <option value="OWNER">Owners</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="review-sentiment"
              className="mb-1.5 block text-xs text-slate-muted"
            >
              Experience
            </label>

            <select
              id="review-sentiment"
              value={sentimentFilter}
              onChange={(event) =>
                setSentimentFilter(
                  event.target.value as 'ALL' | Sentiment,
                )
              }
              className="w-full rounded-xl border border-mineral bg-porcelain px-3 py-3 text-sm"
            >
              <option value="ALL">All experiences</option>
              <option value="POSITIVE">Positive</option>
              <option value="NEGATIVE">Reported concerns</option>
              <option value="MIXED">Mixed</option>
            </select>
          </div>

          <button
            onClick={resetFilters}
            className="self-end rounded-xl border border-mineral px-4 py-3 text-sm font-medium text-petrol hover:bg-sage"
          >
            Reset
          </button>

        </div>

      </article>

      <p
        aria-live="polite"
        className="px-1 text-xs text-slate-muted"
      >
        Showing {visibleReviews.length} of{' '}
        {selectedReviews.length} reviews
      </p>

      {/* SIDE-BY-SIDE REVIEW WORKSPACE */}

      <div className="grid gap-4 lg:grid-cols-2">

        {selectedPhones.map((phone) => {
          const phoneReviews = visibleReviews.filter(
            (review) => review.phoneId === phone.id,
          )

          return (
            <article
              key={phone.id}
              className="premium-card overflow-hidden"
            >

              <div className="border-b border-mineral p-5">
                <h3 className="text-lg font-bold text-petrol">
                  {phone.name}
                </h3>

                <p className="mt-1 text-xs text-slate-muted">
                  {phoneReviews.length} matching reviews
                </p>
              </div>

              <div className="divide-y divide-mineral">

                {phoneReviews.map((review) => {
                  const safeUrl = getSafeUrl(review.url)

                  return (
                    <div key={review.id} className="p-4">

                      <div className="flex flex-wrap items-center gap-2">

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${sentimentStyles[review.sentiment]}`}
                        >
                          {sentimentLabels[review.sentiment]}
                        </span>

                        <span className="rounded-full bg-porcelain px-3 py-1 text-xs text-slate-muted">
                          {review.category}
                        </span>

                        {review.isSample && (
                          <span className="text-xs font-medium text-warning">
                            Sample
                          </span>
                        )}

                      </div>

                      <div className="mt-4 flex items-center gap-3">

                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage font-bold text-petrol">
                          {review.type === 'REVIEWER' ? 'R' : 'O'}
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-petrol">
                            {review.source}
                          </h4>

                          <p className="mt-1 text-xs text-slate-muted">
                            {review.type === 'REVIEWER'
                              ? 'Reviewer opinion'
                              : 'Reported owner experience'}
                          </p>
                        </div>

                      </div>

                      <blockquote className="mt-4 rounded-r-xl border-l-4 border-verified bg-porcelain p-4">

                        <p className="mb-1 text-[10px] font-semibold tracking-[0.15em] text-verified">
                          RECORDED REVIEW QUOTE
                        </p>

                        <p className="text-sm leading-relaxed text-carbon">
                          “{review.quote}”
                        </p>

                      </blockquote>

                      <div className="mt-4 grid gap-2 sm:grid-cols-2">

                        <div className="rounded-xl border border-mineral p-3">
                          <p className="text-xs text-slate-muted">
                            Disclosure
                          </p>

                          <p className="mt-1 text-xs font-medium text-petrol">
                            {disclosureLabels[review.disclosure]}
                          </p>
                        </div>

                        <div className="rounded-xl border border-mineral p-3">
                          <p className="text-xs text-slate-muted">
                            Published at
                          </p>

                          <p className="mt-1 text-xs font-medium text-petrol">
                            {formatDate(review.publishedAt)}
                          </p>
                        </div>

                      </div>

                      {safeUrl && !review.isSample ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-block text-xs font-semibold text-verified underline"
                        >
                          Open original review ↗
                        </a>
                      ) : (
                        <p className="mt-3 text-xs text-slate-muted">
                          {review.isSample
                            ? 'Fictional review — no external source.'
                            : 'Original review link unavailable.'}
                        </p>
                      )}

                    </div>
                  )
                })}

              </div>

              {phoneReviews.length === 0 && (
                <div className="p-8 text-center">

                  <h4 className="font-semibold text-petrol">
                    No matching reviews
                  </h4>

                  <p className="mt-2 text-xs text-slate-muted">
                    Review data is unavailable or excluded
                    by the current filters.
                  </p>

                  <button
                    onClick={resetFilters}
                    className="mt-4 rounded-xl bg-petrol px-4 py-2 text-xs text-white"
                  >
                    Reset filters
                  </button>

                </div>
              )}

            </article>
          )
        })}

      </div>

      {/* REVIEW INTERPRETATION GUIDE */}

      <article className="premium-card p-5">

        <h3 className="text-lg font-bold text-petrol">
          How to interpret reviews
        </h3>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">

          {[
            {
              title: 'Facts vs opinions',
              description:
                'A personal experience is not equivalent to a measured technical result.',
            },
            {
              title: 'Repeated concerns',
              description:
                'Multiple independent reports may justify further investigation, but do not establish prevalence.',
            },
            {
              title: 'Source transparency',
              description:
                'Consider testing methods, disclosure information and source independence.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-mineral bg-porcelain p-4"
            >
              <h4 className="text-sm font-semibold text-petrol">
                {item.title}
              </h4>

              <p className="mt-2 text-xs leading-relaxed text-slate-muted">
                {item.description}
              </p>
            </div>
          ))}

        </div>

      </article>

    </section>
  )
}

export default Reviews
