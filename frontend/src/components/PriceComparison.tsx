
import { useState } from 'react'
import type { Phone } from '../schemas/phone.schema'

type PriceComparisonProps = {
  firstPhone: Phone
  secondPhone: Phone
}

type RetailerOffer = {
  id: string
  phoneId: string
  retailer: string
  price: number
  availability: 'IN_STOCK' | 'OUT_OF_STOCK' | 'UNKNOWN'
  updatedAt: string | null
  url: string | null
  isSample: boolean
}

type SortMode =
  | 'LOWEST'
  | 'HIGHEST'
  | 'RETAILER'

/* ========================================
   FICTIONAL DEMONSTRATION DATA
======================================== */

const retailerOffers: RetailerOffer[] = [
  {
    id: 'sample-offer-001',
    phoneId: 'sample-phone-a',
    retailer: 'Sample Store A',
    price: 24999,
    availability: 'IN_STOCK',
    updatedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-offer-002',
    phoneId: 'sample-phone-a',
    retailer: 'Sample Store B',
    price: 25499,
    availability: 'IN_STOCK',
    updatedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-offer-003',
    phoneId: 'sample-phone-a',
    retailer: 'Sample Store C',
    price: 24499,
    availability: 'OUT_OF_STOCK',
    updatedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-offer-004',
    phoneId: 'sample-phone-b',
    retailer: 'Sample Store A',
    price: 27999,
    availability: 'IN_STOCK',
    updatedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-offer-005',
    phoneId: 'sample-phone-b',
    retailer: 'Sample Store B',
    price: 27499,
    availability: 'IN_STOCK',
    updatedAt: null,
    url: null,
    isSample: true,
  },
  {
    id: 'sample-offer-006',
    phoneId: 'sample-phone-b',
    retailer: 'Sample Store C',
    price: 28499,
    availability: 'UNKNOWN',
    updatedAt: null,
    url: null,
    isSample: true,
  },
]

/* ========================================
   HELPER FUNCTIONS
======================================== */

const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price)

const availabilityLabels = {
  IN_STOCK: 'In stock',
  OUT_OF_STOCK: 'Out of stock',
  UNKNOWN: 'Availability unknown',
}

const availabilityStyles = {
  IN_STOCK: 'bg-jade text-petrol',
  OUT_OF_STOCK: 'bg-[#F8E6E6] text-contradiction',
  UNKNOWN: 'bg-porcelain text-slate-muted',
}

function formatDate(value: string | null) {
  if (!value) {
    return 'Not available'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Invalid timestamp'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function getSafeUrl(value: string | null) {
  if (!value) return null

  try {
    const url = new URL(value)

    return url.protocol === 'https:'
      ? url.href
      : null
  } catch {
    return null
  }
}

function getOffers(phone: Phone) {
  return retailerOffers.filter(
    (offer) =>
      offer.phoneId === phone.id &&
      offer.isSample === phone.isSample,
  )
}

function getLowestAvailablePrice(
  offers: RetailerOffer[],
): number | null {
  const availableOffers = offers.filter(
    (offer) => offer.availability === 'IN_STOCK',
  )

  if (availableOffers.length === 0) {
    return null
  }

  return Math.min(
    ...availableOffers.map((offer) => offer.price),
  )
}

/* ========================================
   MAIN COMPONENT
======================================== */

function PriceComparison({
  firstPhone,
  secondPhone,
}: PriceComparisonProps) {
  const [sortMode, setSortMode] =
    useState<SortMode>('LOWEST')

  const [availableOnly, setAvailableOnly] =
    useState(false)

  const selectedPhones = [firstPhone, secondPhone]

  const firstOffers = getOffers(firstPhone)
  const secondOffers = getOffers(secondPhone)

  const firstLowest =
    getLowestAvailablePrice(firstOffers)

  const secondLowest =
    getLowestAvailablePrice(secondOffers)

  const totalOffers =
    firstOffers.length + secondOffers.length

  const isSampleComparison =
    firstPhone.isSample && secondPhone.isSample

  const comparablePrices =
    firstPhone.isSample === secondPhone.isSample

  const priceDifference =
    comparablePrices &&
    firstLowest !== null &&
    secondLowest !== null
      ? Math.abs(firstLowest - secondLowest)
      : null

  function getVisibleOffers(phone: Phone) {
    const filtered = getOffers(phone).filter(
      (offer) =>
        !availableOnly ||
        offer.availability === 'IN_STOCK',
    )

    return [...filtered].sort((a, b) => {
      if (sortMode === 'LOWEST') {
        return a.price - b.price
      }

      if (sortMode === 'HIGHEST') {
        return b.price - a.price
      }

      return a.retailer.localeCompare(b.retailer)
    })
  }

  function resetFilters() {
    setSortMode('LOWEST')
    setAvailableOnly(false)
  }

  return (
    <section className="space-y-4">

      {/* ========================================
          WORKSPACE HEADER
      ======================================== */}

      <article className="premium-card p-5">

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div>

            <p className="text-[10px] font-semibold tracking-[0.18em] text-verified">
              SMART PURCHASE INTELLIGENCE
            </p>

            <h2 className="mt-1 text-2xl font-bold text-petrol">
              Price Comparison
            </h2>

            <p className="mt-1 text-sm text-slate-muted">
              Compare listed prices, availability
              and retailer information.
            </p>

          </div>

          <div className="rounded-xl bg-jade px-5 py-3">

            <p className="numeric-text text-2xl font-bold text-petrol">
              {totalOffers}
            </p>

            <p className="text-xs text-petrol">
              Retailer listings
            </p>

          </div>

        </div>

      </article>

      {/* ========================================
          TRANSPARENCY NOTICE
      ======================================== */}

      <div className="rounded-panel border border-[#DCC7B8] bg-[#FAF1E9] p-4">

        <h3 className="text-sm font-bold text-warning">
          Price transparency
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-carbon">

          {(firstPhone.isSample || secondPhone.isSample) &&
            'Sample prices and stock statuses are fictional. '}

          Live retailer integration is not active.
          Listed prices may exclude delivery charges,
          conditional discounts and bank offers.

        </p>

      </div>

      {/* ========================================
          PRICE SUMMARY
      ======================================== */}

      <div className="grid gap-4 md:grid-cols-3">

        {selectedPhones.map((phone) => {
          const offers = getOffers(phone)

          const lowest =
            getLowestAvailablePrice(offers)

          const isSage =
            phone.id === 'sample-phone-a'

          return (

            <article
              key={phone.id}
              className={`rounded-card p-5 ${
                isSage ? 'bg-sage' : 'bg-glacier'
              }`}
            >

              <p className="text-xs font-medium text-slate-muted">
                {phone.name}
              </p>

              <p className="mt-3 text-xs text-slate-muted">
                Lowest in-stock listed price
              </p>

              <h3 className="numeric-text mt-1 text-3xl font-bold text-petrol">

                {lowest !== null
                  ? formatPrice(lowest)
                  : 'Unavailable'}

              </h3>

              <p className="mt-3 text-xs text-slate-muted">

                {offers.length} retailer listings

                {phone.isSample && ' · Sample data'}

              </p>

            </article>

          )
        })}

        {/* PRICE DIFFERENCE CARD */}

        <article className="rounded-card bg-petrol p-5 text-white">

          <p className="text-[10px] font-semibold tracking-[0.18em] text-jade">
            PRICE DIFFERENCE
          </p>

          <h3 className="numeric-text mt-3 text-3xl font-bold">

            {priceDifference !== null
              ? formatPrice(priceDifference)
              : '—'}

          </h3>

          <p className="mt-2 text-sm text-jade">

            {priceDifference === null
              ? 'Comparable price data unavailable.'
              : priceDifference === 0
                ? 'Both products have the same lowest listed price.'
                : `${
                    firstLowest! < secondLowest!
                      ? firstPhone.name
                      : secondPhone.name
                  } has the lower listed price.`}

          </p>

          <p className="mt-3 text-xs text-white/60">

            {isSampleComparison
              ? 'Illustrative comparison only.'
              : 'Based on recorded in-stock listings.'}

            {' '}Lower price does not guarantee better value.

          </p>

        </article>

      </div>

      {/* ========================================
          FILTER CONTROLS
      ======================================== */}

      <article className="premium-card p-4">

        <div className="flex flex-wrap items-end justify-between gap-3">

          <div>

            <label
              htmlFor="price-sort"
              className="mb-1.5 block text-xs font-medium text-slate-muted"
            >
              Sort listings
            </label>

            <select
              id="price-sort"
              value={sortMode}
              onChange={(event) =>
                setSortMode(
                  event.target.value as SortMode,
                )
              }
              className="rounded-xl border border-mineral bg-porcelain px-4 py-2.5 text-sm"
            >

              <option value="LOWEST">
                Price: Low to high
              </option>

              <option value="HIGHEST">
                Price: High to low
              </option>

              <option value="RETAILER">
                Retailer name
              </option>

            </select>

          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-mineral px-4 py-2.5 text-sm">

            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) =>
                setAvailableOnly(event.target.checked)
              }
              className="h-4 w-4 accent-petrol"
            />

            In-stock offers only

          </label>

          <button
            onClick={resetFilters}
            className="rounded-xl border border-mineral px-4 py-2.5 text-sm font-medium text-petrol transition-colors hover:bg-sage"
          >
            Reset filters
          </button>

        </div>

      </article>

      {/* ========================================
          RETAILER COMPARISON
      ======================================== */}

      <div className="grid gap-4 lg:grid-cols-2">

        {selectedPhones.map((phone) => {
          const visibleOffers =
            getVisibleOffers(phone)

          const lowest =
            getLowestAvailablePrice(getOffers(phone))

          return (

            <article
              key={phone.id}
              className="premium-card overflow-hidden"
            >

              {/* PRODUCT HEADER */}

              <div className="border-b border-mineral p-5">

                <h3 className="text-lg font-bold text-petrol">
                  {phone.name}
                </h3>

                <p className="mt-1 text-xs text-slate-muted">
                  {visibleOffers.length} visible listings
                </p>

              </div>

              {/* RETAILER LIST */}

              <div className="divide-y divide-mineral">

                {visibleOffers.map((offer) => {
                  const isLowest =
                    offer.availability === 'IN_STOCK' &&
                    offer.price === lowest

                  const safeUrl =
                    getSafeUrl(offer.url)

                  return (

                    <div
                      key={offer.id}
                      className="p-4 transition-colors hover:bg-porcelain/50"
                    >

                      <div className="flex items-start justify-between gap-3">

                        {/* RETAILER DETAILS */}

                        <div className="min-w-0">

                          <div className="flex items-center gap-3">

                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage text-petrol">

                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                              >
                                <path
                                  d="M3 9L5 3H19L21 9M3 9V12C3 14 7 14 7 12C7 14 11 14 11 12C11 14 15 14 15 12C15 14 21 14 21 12V9M3 9H21M5 14V21H19V14M9 21V16H15V21"
                                  stroke="currentColor"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>

                            </div>

                            <div>

                              <h4 className="text-sm font-semibold text-petrol">
                                {offer.retailer}
                              </h4>

                              <p className="mt-1 text-xs text-slate-muted">

                                {offer.isSample
                                  ? 'Fictional retailer'
                                  : 'Recorded retailer listing'}

                              </p>

                            </div>

                          </div>

                        </div>

                        {/* PRICE */}

                        <div className="shrink-0 text-right">

                          <p className="numeric-text text-xl font-bold text-petrol">
                            {formatPrice(offer.price)}
                          </p>

                          {isLowest && (

                            <span className="mt-1 inline-block rounded-full bg-jade px-2 py-1 text-[10px] font-semibold text-petrol">
                              Lowest in stock
                            </span>

                          )}

                        </div>

                      </div>

                      {/* AVAILABILITY */}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            availabilityStyles[
                              offer.availability
                            ]
                          }`}
                        >

                          {availabilityLabels[
                            offer.availability
                          ]}

                        </span>

                        {offer.isSample && (

                          <span className="text-xs text-warning">
                            Sample offer
                          </span>

                        )}

                      </div>

                      {/* TIMESTAMP */}

                      <p className="mt-3 text-xs text-slate-muted">

                        Last updated:{' '}

                        {formatDate(offer.updatedAt)}

                      </p>

                      {/* RETAILER LINK */}

                      {safeUrl && !offer.isSample ? (

                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 block rounded-xl border border-mineral px-4 py-2.5 text-center text-xs font-semibold text-petrol transition-colors hover:bg-sage"
                        >
                          View retailer listing ↗
                        </a>

                      ) : (

                        <div className="mt-3 rounded-xl bg-porcelain px-3 py-2.5 text-center text-xs text-slate-muted">

                          {offer.isSample
                            ? 'Demo listing — no purchase link'
                            : 'Retailer link unavailable'}

                        </div>

                      )}

                    </div>

                  )
                })}

              </div>

              {/* EMPTY STATE */}

              {visibleOffers.length === 0 && (

                <div className="p-8 text-center">

                  <h4 className="font-bold text-petrol">
                    No matching offers
                  </h4>

                  <p className="mt-2 text-xs text-slate-muted">
                    Retailer data is unavailable or
                    excluded by the current filters.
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

      {/* ========================================
          PURCHASE TRANSPARENCY
      ======================================== */}

      <article className="premium-card p-5">

        <h3 className="text-lg font-bold text-petrol">
          Before making a purchase
        </h3>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

          {[
            {
              title: 'Check the variant',
              description:
                'Confirm RAM, storage and model before comparing prices.',
            },
            {
              title: 'Check final cost',
              description:
                'Delivery charges and conditional discounts can change the total.',
            },
            {
              title: 'Check the seller',
              description:
                'Review seller reliability, warranty and return policies.',
            },
            {
              title: 'Check freshness',
              description:
                'Prices and availability can change after collection.',
            },
          ].map((item, index) => (

            <div
              key={item.title}
              className="rounded-xl border border-mineral bg-porcelain p-4"
            >

              <div className="mb-3 grid h-8 w-8 place-items-center rounded-lg bg-jade text-xs font-bold text-petrol">

                0{index + 1}

              </div>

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

export default PriceComparison
