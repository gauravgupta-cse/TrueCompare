import { useState } from "react";

import type {
  ProductDetails,
} from "../product/product.types";

import {
  getComparisonCompatibility,
} from "./comparison.types";

import type {
  ComparisonSelection,
  ComparisonSlot,
} from "./comparison.types";

interface ComparisonSelectionPanelProps {
  selection: ComparisonSelection;
  onSelectProduct: (slot: ComparisonSlot) => void;
  onRemoveProduct: (slot: ComparisonSlot) => void;
  onSwapProducts: () => void;
}

const VERIFICATION_STYLES = {
  VERIFIED: {
    label: "Verified",
    style: "bg-[#C8E5D5] text-[#142F32]",
  },
  SINGLE_SOURCE: {
    label: "Single source",
    style: "bg-[#DCE5EA] text-[#142F32]",
  },
  CONFLICTING: {
    label: "Conflicting",
    style: "bg-[#F7DDD2] text-[#9A4427]",
  },
  UNVERIFIED: {
    label: "Unverified",
    style: "bg-[#F5E8CE] text-[#85632B]",
  },
};

const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }
);

function safeImageUrl(
  value: string | null | undefined
): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function getReportedPrice(
  product: ProductDetails
): string | null {
  const pricing = product.listings[0]?.pricing;

  if (
    !pricing ||
    pricing.status !== "AVAILABLE" ||
    pricing.currency !== "INR" ||
    typeof pricing.price !== "number" ||
    !Number.isFinite(pricing.price) ||
    pricing.price <= 0
  ) {
    return null;
  }

  return currencyFormatter.format(pricing.price);
}

export default function ComparisonSelectionPanel({
  selection,
  onSelectProduct,
  onRemoveProduct,
  onSwapProducts,
}: ComparisonSelectionPanelProps) {
  const compatibility =
    getComparisonCompatibility(selection);

  const bothSelected = Boolean(
    selection.left && selection.right
  );

  const canSwap = Boolean(
    selection.left || selection.right
  );

  return (
    <section
      aria-label="Comparison product selection"
      className="min-w-0 space-y-4"
    >
      {/* Section heading */}
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div>
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.18em] text-[#687674]
            "
          >
            Comparison studio
          </p>

          <h2
            className="
              mt-1 text-2xl font-bold
              tracking-tight text-[#142F32]
            "
          >
            Compare products
          </h2>

          <p className="mt-1 text-xs text-[#687674]">
            Select two products to explore
            their available information.
          </p>
        </div>

        {/* Swap products */}
        <button
          type="button"
          disabled={!canSwap}
          onClick={onSwapProducts}
          className="
            inline-flex min-h-10 items-center
            justify-center gap-2 rounded-xl
            border border-[#DFE3DD]
            bg-white px-3 py-2
            text-xs font-semibold text-[#142F32]
            transition-colors hover:bg-[#C8E5D5]
            disabled:cursor-not-allowed
            disabled:opacity-40
            focus-visible:outline-2
            focus-visible:outline-[#142F32]
          "
        >
          <SwapIcon />
          Swap
        </button>
      </div>

      {/* Product selection cards */}
      <div
        className="
          grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
          items-center gap-2 sm:gap-3
        "
      >
        <ProductSlot
          key={`left-${selection.left?.id ?? "empty"}`}
          slot="LEFT"
          product={selection.left}
          onSelect={() => onSelectProduct("LEFT")}
          onRemove={() => onRemoveProduct("LEFT")}
        />

        <div
          aria-hidden="true"
          className="
            flex h-7 w-7 shrink-0
            items-center justify-center
            rounded-full bg-[#142F32]
            text-[9px] font-bold text-white
            sm:h-9 sm:w-9 sm:text-[11px]
          "
        >
          VS
        </div>

        <ProductSlot
          key={`right-${selection.right?.id ?? "empty"}`}
          slot="RIGHT"
          product={selection.right}
          onSelect={() => onSelectProduct("RIGHT")}
          onRemove={() => onRemoveProduct("RIGHT")}
        />
      </div>

      {/* Compatibility information */}
      {bothSelected && (
        <CompatibilityNotice
          selection={selection}
          compatibility={compatibility}
        />
      )}

      {/* Incomplete selection */}
      {!bothSelected && (
        <p
          className="
            rounded-xl border border-[#DFE3DD]
            bg-white p-3 text-[11px]
            leading-relaxed text-[#687674]
          "
        >
          Select two products to unlock
          the comparison matrix.
          Verified recommendations require
          sufficient comparable evidence.
        </p>
      )}
    </section>
  );
}

interface ProductSlotProps {
  slot: ComparisonSlot;
  product: ProductDetails | null;
  onSelect: () => void;
  onRemove: () => void;
}

function ProductSlot({
  slot,
  product,
  onSelect,
  onRemove,
}: ProductSlotProps) {
  const [imageFailed, setImageFailed] =
    useState(false);

  const slotLabel =
    slot === "LEFT" ? "Product A" : "Product B";

  const imageUrl = safeImageUrl(
    product?.images[0]?.url
  );

  const reportedPrice = product
    ? getReportedPrice(product)
    : null;

  const verification = product
    ? VERIFICATION_STYLES[
        product.verificationStatus
      ]
    : null;

  return (
    <article
      className="
        relative flex min-h-[320px]
        min-w-0 flex-col self-stretch
        rounded-[22px] border
        border-[#DFE3DD] bg-white
        p-3 sm:p-5
      "
    >
      {/* Slot heading */}
      <div className="flex items-center justify-between gap-1">
        <p
          className="
            text-[9px] font-bold uppercase
            tracking-wider text-[#687674]
          "
        >
          {slotLabel}
        </p>

        {product && (
          <button
            type="button"
            aria-label={`Remove ${slotLabel}`}
            title={`Remove ${slotLabel}`}
            onClick={onRemove}
            className="
              flex h-7 w-7 shrink-0
              items-center justify-center
              rounded-lg bg-[#F5F4EF]
              text-[#687674]
              transition-colors
              hover:bg-[#F7DDD2]
              hover:text-[#9A4427]
              focus-visible:outline-2
              focus-visible:outline-[#142F32]
            "
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {product ? (
        <>
          {/* Product image */}
          <div
            className="
              mt-3 flex h-28 items-center
              justify-center overflow-hidden
              rounded-xl bg-[#F5F4EF]
              p-3 sm:h-36
            "
          >
            {imageUrl && !imageFailed ? (
              <img
                src={imageUrl}
                alt={product.title}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="
                  h-full w-full object-contain
                "
              />
            ) : (
              <PackageIcon />
            )}
          </div>

          {/* Product identity */}
          <div className="mt-3">
            <p
              className="
                truncate text-[10px]
                font-semibold text-[#687674]
              "
            >
              {product.brand || "Unknown brand"}
            </p>

            <h3
              title={product.title}
              className="
                mt-1 line-clamp-3 break-words
                text-xs font-bold leading-snug
                text-[#142F32] sm:text-sm
              "
            >
              {product.title}
            </h3>

            {verification && (
              <span
                className={`
                  mt-2 inline-block rounded-md
                  px-2 py-1 text-[9px]
                  font-semibold
                  ${verification.style}
                `}
              >
                {verification.label}
              </span>
            )}

            {product.isSample && (
              <p
                className="
                  mt-2 text-[10px]
                  font-semibold text-[#85632B]
                "
              >
                Sample data
              </p>
            )}
          </div>

          {/* Reported price */}
          <div className="mt-3">
            <p className="text-[10px] text-[#687674]">
              Reported price
            </p>

            <p
              className="
                mt-0.5 break-words text-lg
                font-bold tracking-tight
                text-[#142F32] tabular-nums
              "
            >
              {reportedPrice ?? "Unavailable"}
            </p>

            {reportedPrice && (
              <p
                className="
                  mt-1 text-[9px]
                  text-[#687674]
                "
              >
                Not independently verified
              </p>
            )}
          </div>

          {/* Change product */}
          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={onSelect}
              className="
                w-full rounded-xl
                border border-[#DFE3DD]
                bg-[#F5F4EF] px-2 py-3
                text-[10px] font-bold
                text-[#142F32]
                transition-colors
                hover:bg-[#C8E5D5]
                focus-visible:outline-2
                focus-visible:outline-[#142F32]
                sm:text-xs
              "
            >
              Change product
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Empty product slot */}
          <div
            className="
              flex flex-1 flex-col
              items-center justify-center
              py-6 text-center
            "
          >
            <div
              className="
                flex h-14 w-14 items-center
                justify-center rounded-2xl
                bg-[#E9EDE8] text-[#687674]
                sm:h-20 sm:w-20
              "
            >
              <PackageIcon />
            </div>

            <h3
              className="
                mt-4 text-xs font-bold
                text-[#142F32] sm:text-sm
              "
            >
              Select product
            </h3>

            <p
              className="
                mt-2 text-[10px]
                leading-relaxed text-[#687674]
              "
            >
              Choose a product to
              compare its information.
            </p>
          </div>

          <button
            type="button"
            onClick={onSelect}
            className="
              inline-flex w-full items-center
              justify-center gap-1
              rounded-xl bg-[#142F32]
              px-2 py-3 text-[10px]
              font-bold text-white
              transition-colors
              hover:bg-[#23484C]
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#142F32]
              sm:gap-2 sm:text-xs
            "
          >
            <PlusIcon />
            Add product
          </button>
        </>
      )}
    </article>
  );
}

function CompatibilityNotice({
  selection,
  compatibility,
}: {
  selection: ComparisonSelection;
  compatibility: ReturnType<
    typeof getComparisonCompatibility
  >;
}) {
  let title: string;
  let message: string;

  if (compatibility === "INCOMPATIBLE") {
    title = "Products are not comparable";

    if (
      selection.left?.id === selection.right?.id
    ) {
      message =
        "Select two different products.";
    } else if (
      selection.left?.isSample !==
      selection.right?.isSample
    ) {
      message =
        "Sample and live products cannot be combined.";
    } else {
      message =
        "The selected products belong to different categories.";
    }
  } else if (compatibility === "UNKNOWN") {
    title = "Category compatibility unconfirmed";

    message =
      "Product categories are not fully established. Information may be displayed side by side, but a verified verdict is not available.";
  } else {
    title = "Matching category";

    message =
      "Both products report the same category. Specification comparability and evidence quality still require evaluation.";
  }

  return (
    <div
      role="status"
      className={`
        flex items-start gap-3 rounded-2xl
        border p-4
        ${
          compatibility === "COMPATIBLE"
            ? "border-[#A8C5B7] bg-[#E9EDE8] text-[#142F32]"
            : "border-[#E8D6AF] bg-[#F5E8CE] text-[#85632B]"
        }
      `}
    >
      <InfoIcon />

      <div>
        <p className="text-xs font-bold">
          {title}
        </p>

        <p
          className="
            mt-1 text-[11px]
            leading-relaxed
          "
        >
          {message}
        </p>
      </div>
    </div>
  );
}

function PackageIcon() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 9 5v8l-9 5-9-5V8Z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
      <path d="m7.5 5.5 9 5" />
    </svg>
  );
}

function SwapIcon() {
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
      <path d="M3 7h18m-5-5 5 5-5 5" />
      <path d="M21 17H3m5-5-5 5 5 5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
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
      className="mt-0.5 shrink-0"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}