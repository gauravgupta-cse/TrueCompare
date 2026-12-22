import type {
  ProductDetails,
  ProductDetailsTab,
} from "./product.types";

interface ProductSummaryProps {
  product: ProductDetails;
  onTabChange: (tab: ProductDetailsTab) => void;
}

const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }
);

const numberFormatter = new Intl.NumberFormat("en-IN");

function safeUrl(url: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    return parsed.href;
  } catch {
    return null;
  }
}

const STATUS_STYLES = {
  VERIFIED: {
    label: "Verified",
    style: "bg-[#C8E5D5] text-[#142F32]",
  },
  SINGLE_SOURCE: {
    label: "Single source",
    style: "bg-[#DCE5EA] text-[#142F32]",
  },
  CONFLICTING: {
    label: "Conflicting evidence",
    style: "bg-[#F7DDD2] text-[#9A4427]",
  },
  UNVERIFIED: {
    label: "Unverified",
    style: "bg-[#F5E8CE] text-[#85632B]",
  },
};

const ORIGIN_LABELS = {
  LIVE_DISCOVERY: "Live discovery",
  SAMPLE_DATA: "Sample data",
  VALIDATED_CATALOG: "Validated catalog",
};

export default function ProductSummary({
  product,
  onTabChange,
}: ProductSummaryProps) {
  const listing = product.listings[0];

  const status =
    STATUS_STYLES[product.verificationStatus];

  const price = listing?.pricing.price;

  const hasPrice =
    listing?.pricing.status === "AVAILABLE" &&
    listing.pricing.currency === "INR" &&
    typeof price === "number" &&
    Number.isFinite(price) &&
    price > 0;

  const listingUrl = safeUrl(
    listing?.productUrl ?? null
  );

  const rawScore = listing?.match.score;

  const matchScore =
    typeof rawScore === "number" &&
    Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100, rawScore))
      : null;

  const hasRating =
    typeof product.rating === "number" &&
    Number.isFinite(product.rating) &&
    product.rating >= 0 &&
    product.rating <= 5;

  const identityFields = [
    {
      label: "Model",
      value: product.identity?.model,
    },
    {
      label: "Edition",
      value: product.identity?.edition,
    },
    {
      label: "RAM",
      value: product.identity?.ram,
    },
    {
      label: "Storage",
      value: product.identity?.storage,
    },
    {
      label: "Connectivity",
      value: product.identity?.connectivity,
    },
  ].filter((field) => Boolean(field.value));

  return (
    <section
      aria-label="Product summary"
      className="min-w-0 space-y-5"
    >
      {/* Brand and verification status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className="
            text-[10px] font-bold uppercase
            tracking-[0.15em] text-[#687674]
          "
        >
          {product.brand || "Unknown brand"}
          {" · "}
          {ORIGIN_LABELS[product.origin]}
        </p>

        <span
          className={`
            rounded-full px-3 py-1.5
            text-[10px] font-bold
            ${status.style}
          `}
        >
          {status.label}
        </span>
      </div>

      {/* Product name */}
      <div>
        <h1
          className="
            break-words text-3xl font-bold
            leading-tight tracking-tight
            text-[#142F32] sm:text-4xl
          "
        >
          {product.title}
        </h1>

        {product.category && (
          <p className="mt-2 text-xs text-[#687674]">
            {product.category}
          </p>
        )}

        {product.description && (
          <p
            className="
              mt-3 text-sm leading-relaxed
              text-[#687674]
            "
          >
            {product.description}
          </p>
        )}
      </div>

      {/* Sample warning */}
      {product.isSample && (
        <div
          className="
            rounded-xl border border-[#E8D6AF]
            bg-[#F5E8CE] p-3
            text-xs text-[#85632B]
          "
        >
          This product contains sample data.
          It does not represent a verified live offer.
        </div>
      )}

      {/* Reported rating */}
      {hasRating && (
        <div className="flex flex-wrap items-center gap-2">
          <StarIcon />

          <span className="text-sm font-bold text-[#142F32]">
            {product.rating?.toFixed(1)} / 5
          </span>

          {typeof product.reviewCount === "number" &&
            Number.isFinite(product.reviewCount) &&
            product.reviewCount >= 0 && (
              <span className="text-xs text-[#687674]">
                ({numberFormatter.format(
                  product.reviewCount
                )} reported reviews)
              </span>
            )}

          <span
            className="
              rounded-md bg-[#E9EDE8]
              px-2 py-1 text-[10px]
              text-[#687674]
            "
          >
            Source-reported
          </span>
        </div>
      )}

      {/* Reported price */}
      <div className="border-y border-[#DFE3DD] py-5">
        <p
          className="
            text-[11px] font-semibold
            text-[#687674]
          "
        >
          Reported listing price
        </p>

        <p
          className="
            mt-1 text-4xl font-bold
            tracking-tight text-[#142F32]
            tabular-nums
          "
        >
          {hasPrice && typeof price === "number"
            ? currencyFormatter.format(price)
            : "Unavailable"}
        </p>

        {listing && (
          <p className="mt-2 text-xs text-[#687674]">
            {listing.retailer.retailerName}
            {" · "}
            Price not independently verified
          </p>
        )}

        <p
          className="
            mt-2 text-[11px] leading-relaxed
            text-[#687674]
          "
        >
          Final price, availability and variant
          must be confirmed at the listing source.
        </p>
      </div>

      {/* Reported identity fields */}
      {identityFields.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {identityFields.map((field) => (
            <div
              key={field.label}
              className="
                rounded-xl border border-[#DFE3DD]
                bg-white px-3 py-2
              "
            >
              <p className="text-[10px] text-[#687674]">
                {field.label}
              </p>

              <p
                className="
                  mt-0.5 text-xs font-bold
                  text-[#142F32]
                "
              >
                {field.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Product identity match */}
      {listing && matchScore !== null && (
        <div
          className="
            rounded-2xl border border-[#DFE3DD]
            bg-white p-4
          "
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold text-[#142F32]">
              Identity match score
            </p>

            <span className="text-lg font-bold text-[#142F32]">
              {Math.round(matchScore)}%
            </span>
          </div>

          <div
            role="meter"
            aria-label="Identity match score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(matchScore)}
            className="
              mt-3 h-1.5 overflow-hidden
              rounded-full bg-[#E9EDE8]
            "
          >
            <div
              style={{ width: `${matchScore}%` }}
              className="
                h-full rounded-full bg-[#C49759]
                transition-[width] duration-300
                motion-reduce:transition-none
              "
            />
          </div>

          <p className="mt-3 text-xs text-[#687674]">
            {listing.match.status === "POSSIBLE"
              ? "Possible identity match"
              : listing.match.status === "MISMATCH"
                ? "Product identity mismatch"
                : "Product identity requires confirmation"}
          </p>

          {listing.match.missingFields.length > 0 && (
            <p
              className="
                mt-2 break-words text-[11px]
                leading-relaxed text-[#85632B]
              "
            >
              Missing confirmation:{" "}
              {listing.match.missingFields.join(", ")}
            </p>
          )}

          <p
            className="
              mt-2 text-[10px] leading-relaxed
              text-[#687674]
            "
          >
            This score measures matching identity
            fields. It is not a product quality
            rating or verification probability.
          </p>
        </div>
      )}

      {/* Primary actions */}
      <div className="grid gap-2 sm:grid-cols-2">
        {listingUrl ? (
          <a
            href={listingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="
              inline-flex min-h-12 items-center
              justify-center gap-2 rounded-xl
              bg-[#142F32] px-4 py-3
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
              min-h-12 rounded-xl bg-[#E9EDE8]
              px-4 py-3 text-xs font-semibold
              text-[#687674] cursor-not-allowed
            "
          >
            Listing unavailable
          </button>
        )}

        <button
          type="button"
          onClick={() => onTabChange("EVIDENCE")}
          className="
            inline-flex min-h-12 items-center
            justify-center gap-2 rounded-xl
            border border-[#142F32]
            px-4 py-3 text-xs font-bold
            text-[#142F32] transition-colors
            hover:bg-[#C8E5D5]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#142F32]
          "
        >
          <ShieldIcon />
          Explore evidence
        </button>
      </div>

      {/* Data transparency */}
      <p
        className="
          text-[11px] leading-relaxed
          text-[#687674]
        "
      >
        Listing links may open a shopping aggregator
        rather than a direct retailer page.
        TrueCompare does not guarantee listing accuracy.
      </p>
    </section>
  );
}

function StarIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="#C49759"
      stroke="#C49759"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="
          m12 3 2.8 5.7 6.2.9
          -4.5 4.4 1.1 6.2
          -5.6-2.9-5.6 2.9
          1.1-6.2L3 9.6l6.2-.9L12 3Z
        "
      />
    </svg>
  );
}

function ExternalLinkIcon() {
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
      <path d="M13 5h6v6M19 5l-9 9" />
      <path d="M19 13v6H5V5h6" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 22 7-4V5l-7-3-7 3v13l7 4Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}