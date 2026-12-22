import type { ProductListing } from "./product.types";

interface ProductPricingProps {
  listings: ProductListing[];
}

const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }
);

function getSafeUrl(
  url: string | null
): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password
    )
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function hasAvailablePrice(
  listing: ProductListing
): boolean {
  const { pricing } = listing;

  return (
    pricing.status === "AVAILABLE" &&
    pricing.currency === "INR" &&
    typeof pricing.price === "number" &&
    Number.isFinite(pricing.price) &&
    pricing.price > 0
  );
}

function formatPrice(
  listing: ProductListing
): string {
  if (
    !hasAvailablePrice(listing) ||
    listing.pricing.price === null
  ) {
    return "Unavailable";
  }

  return currencyFormatter.format(
    listing.pricing.price
  );
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown retrieval time";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const CONDITION_LABELS = {
  NEW: "New — source reported",
  REFURBISHED: "Refurbished",
  USED: "Used",
  UNKNOWN: "Condition unknown",
};

const MATCH_LABELS = {
  POSSIBLE: "Possible match",
  UNVERIFIED: "Identity unconfirmed",
  MISMATCH: "Identity mismatch",
};

export default function ProductPricing({
  listings,
}: ProductPricingProps) {
  const availableCount = listings.filter(
    hasAvailablePrice
  ).length;

  const retailerCount = new Set(
    listings.map(
      (listing) =>
        listing.retailer.retailerName
          .trim()
          .toLowerCase()
    )
  ).size;

  return (
    <section
      aria-label="Product retailer listings"
      className="min-w-0 space-y-5"
    >
      {/* Section heading */}
      <div>
        <p
          className="
            text-[10px] font-bold uppercase
            tracking-[0.18em] text-[#687674]
          "
        >
          Price intelligence
        </p>

        <h2
          className="
            mt-1 text-2xl font-bold
            tracking-tight text-[#142F32]
          "
        >
          Retailer listings
        </h2>

        <p className="mt-2 text-xs text-[#687674]">
          Explore reported prices, product
          identity and listing conditions.
        </p>
      </div>

      {/* Pricing statistics */}
      <div
        className="
          grid grid-cols-2 gap-3
          sm:grid-cols-4
        "
      >
        <StatCard
          label="Total listings"
          value={listings.length}
        />

        <StatCard
          label="Retailer names"
          value={retailerCount}
        />

        <StatCard
          label="Reported prices"
          value={availableCount}
        />

        <StatCard
          label="Verified comparable offers"
          value={0}
        />
      </div>

      {/* Verification warning */}
      <div
        className="
          flex items-start gap-3
          rounded-2xl border border-[#E8D6AF]
          bg-[#F5E8CE] p-4
        "
      >
        <InfoIcon />

        <div>
          <p className="text-xs font-bold text-[#85632B]">
            Verified price comparison unavailable
          </p>

          <p
            className="
              mt-1 text-[11px] leading-relaxed
              text-[#85632B]
            "
          >
            These listings have not been independently
            verified as the exact same product variant.
            A lowest-price recommendation cannot
            be established from this information.
          </p>
        </div>
      </div>

      {/* Retailer listings */}
      {listings.length > 0 ? (
        <div className="space-y-3">
          {listings.map((listing) => (
            <RetailerCard
              key={listing.id}
              listing={listing}
            />
          ))}
        </div>
      ) : (
        <div
          className="
            rounded-[24px] border
            border-dashed border-[#DFE3DD]
            bg-white p-8 text-center
          "
        >
          <div
            className="
              mx-auto flex h-14 w-14
              items-center justify-center
              rounded-2xl bg-[#E9EDE8]
              text-[#687674]
            "
          >
            <StoreIcon />
          </div>

          <h3 className="mt-4 text-sm font-bold text-[#142F32]">
            No retailer listings available
          </h3>

          <p
            className="
              mt-2 text-xs leading-relaxed
              text-[#687674]
            "
          >
            No shopping listings were provided
            for this product.
          </p>
        </div>
      )}

      {/* Pricing transparency */}
      <p
        className="
          px-1 text-[11px] leading-relaxed
          text-[#687674]
        "
      >
        Reported prices may change after retrieval.
        Shipping charges, stock availability,
        seller reliability and additional fees
        are not independently confirmed.
        Listing links may open a shopping aggregator.
      </p>
    </section>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div
      className="
        min-w-0 rounded-2xl
        border border-[#DFE3DD]
        bg-white p-4
      "
    >
      <p
        className="
          text-[10px] leading-relaxed
          text-[#687674]
        "
      >
        {label}
      </p>

      <p
        className="
          mt-2 text-2xl font-bold
          tracking-tight text-[#142F32]
          tabular-nums
        "
      >
        {value}
      </p>
    </div>
  );
}

function RetailerCard({
  listing,
}: {
  listing: ProductListing;
}) {
  const url = getSafeUrl(listing.productUrl);

  const score = Number.isFinite(
    listing.match.score
  )
    ? Math.max(
        0,
        Math.min(100, listing.match.score)
      )
    : null;

  const condition =
    CONDITION_LABELS[listing.condition.condition];

  const matchLabel =
    MATCH_LABELS[listing.match.status];

  const retailerInitial =
    listing.retailer.retailerName
      .trim()
      .charAt(0)
      .toUpperCase() || "?";

  const warnings = [
    ...new Set([
      ...listing.pricing.warnings,
      ...listing.condition.warnings,
    ]),
  ];

  return (
    <article
      className="
        rounded-[22px] border
        border-[#DFE3DD] bg-white p-4
        transition-shadow duration-200
        hover:shadow-[0_8px_24px_rgba(20,47,50,0.06)]
        motion-reduce:transition-none
        sm:p-5
      "
    >
      {/* Retailer and price */}
      <div
        className="
          flex flex-wrap items-start
          justify-between gap-4
        "
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            aria-hidden="true"
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-2xl bg-[#E9EDE8]
              text-lg font-bold text-[#142F32]
            "
          >
            {retailerInitial}
          </div>

          <div className="min-w-0">
            <h3
              className="
                break-words text-sm font-bold
                text-[#142F32]
              "
            >
              {listing.retailer.retailerName}
            </h3>

            <p
              className="
                mt-1 text-[10px]
                text-[#687674]
              "
            >
              {listing.retailer.isRecognized
                ? "Recognized retailer name"
                : "Retailer identity unconfirmed"}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] text-[#687674]">
            Reported price
          </p>

          <p
            className="
              mt-1 text-xl font-bold
              tracking-tight text-[#142F32]
              tabular-nums
            "
          >
            {formatPrice(listing)}
          </p>
        </div>
      </div>

      {/* Listing title */}
      <p
        className="
          mt-4 break-words text-xs
          leading-relaxed text-[#687674]
        "
      >
        {listing.title}
      </p>

      {/* Listing status */}
      <div className="mt-3 flex flex-wrap gap-2">
        <span
          className="
            rounded-md bg-[#F5E8CE]
            px-2 py-1 text-[10px]
            font-semibold text-[#85632B]
          "
        >
          Unverified listing
        </span>

        <span
          className="
            rounded-md bg-[#E9EDE8]
            px-2 py-1 text-[10px]
            font-medium text-[#687674]
          "
        >
          {condition}
        </span>

        <span
          className="
            rounded-md bg-[#E9EDE8]
            px-2 py-1 text-[10px]
            font-medium text-[#687674]
          "
        >
          {matchLabel}
        </span>
      </div>

      {/* Identity score */}
      {score !== null && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-[#687674]">
              Identity match score
            </p>

            <p className="text-xs font-bold text-[#142F32]">
              {Math.round(score)}%
            </p>
          </div>

          <div
            role="meter"
            aria-label="Identity match score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(score)}
            className="
              mt-2 h-1.5 overflow-hidden
              rounded-full bg-[#E9EDE8]
            "
          >
            <div
              style={{ width: `${score}%` }}
              className="h-full rounded-full bg-[#C49759]"
            />
          </div>
        </div>
      )}

      {/* Expandable listing diagnostics */}
      <details className="mt-4 rounded-xl bg-[#F5F4EF] p-3">
        <summary
          className="
            cursor-pointer text-[11px]
            font-semibold text-[#142F32]
          "
        >
          Listing details and limitations
        </summary>

        <div
          className="
            mt-3 space-y-2 text-[11px]
            leading-relaxed text-[#687674]
          "
        >
          <p>
            Price status:{" "}
            {listing.pricing.status
              .replace(/_/g, " ")
              .toLowerCase()}
          </p>

          {listing.pricing.rawPrice && (
            <p className="break-words">
              Source price text:{" "}
              {listing.pricing.rawPrice}
            </p>
          )}

          <p>
            Retrieved:{" "}
            {formatDate(listing.retrievedAt)}
          </p>

          <p>
            Eligible for verified comparison: No
          </p>

          {listing.match.missingFields.length > 0 && (
            <p>
              Missing identity confirmation:{" "}
              {listing.match.missingFields.join(", ")}
            </p>
          )}

          {warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-4">
              {warnings.map((warning) => (
                <li key={warning}>
                  {warning}
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {/* Listing action */}
      <div
        className="
          mt-4 flex flex-wrap items-center
          justify-between gap-3
          border-t border-[#DFE3DD] pt-4
        "
      >
        <p className="text-[10px] text-[#687674]">
          Confirm final price at source
        </p>

        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="
              inline-flex min-h-10 items-center
              justify-center gap-2 rounded-xl
              bg-[#142F32] px-4 py-2
              text-xs font-bold text-white
              transition-colors hover:bg-[#23484C]
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#142F32]
            "
          >
            View listing
            <ExternalLinkIcon />
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="
              min-h-10 cursor-not-allowed
              rounded-xl bg-[#E9EDE8]
              px-4 py-2 text-xs
              text-[#687674]
            "
          >
            Link unavailable
          </button>
        )}
      </div>
    </article>
  );
}

function InfoIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className="mt-0.5 shrink-0 text-[#85632B]"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}

function StoreIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 9 5 3h14l2 6" />
      <path d="M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9Z" />
      <path d="M5 15v6h14v-6M10 21v-5h4v5" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 5h6v6M19 5l-9 9" />
      <path d="M19 13v6H5V5h6" />
    </svg>
  );
}