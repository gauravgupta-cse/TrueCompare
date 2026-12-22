import ProductCard from "./ProductCard";

import type { useDiscovery } from "./useDiscovery";

import type {
  ProductCandidate,
} from "./discovery.types";

import type {
  ComparisonSlot,
} from "../comparison/comparison.types";

// ----------------------------------------
// Search results integration props
// ----------------------------------------

interface SearchResultsProps {
  discovery: ReturnType<typeof useDiscovery>;

  onViewDetails?: (
    candidate: ProductCandidate
  ) => void;

  onAddToCompare?: (
    candidate: ProductCandidate,
    slot: ComparisonSlot
  ) => void;

  selectionTarget?: ComparisonSlot | null;
}

// ----------------------------------------
// Loading skeleton
// ----------------------------------------

function LoadingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-3xl border border-[#DFE3DD] bg-white p-4"
    >
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="mb-4 flex justify-between">
          <div className="h-3 w-20 rounded bg-[#DFE3DD]" />
          <div className="h-3 w-16 rounded bg-[#DFE3DD]" />
        </div>

        <div className="h-48 rounded-2xl bg-[#F5F4EF]" />

        <div className="mt-5 space-y-3">
          <div className="h-3 w-20 rounded bg-[#DFE3DD]" />
          <div className="h-5 w-full rounded bg-[#DFE3DD]" />
          <div className="h-4 w-2/3 rounded bg-[#DFE3DD]" />
          <div className="h-8 w-1/2 rounded bg-[#DFE3DD]" />
          <div className="h-16 rounded-xl bg-[#F5F4EF]" />
          <div className="h-10 rounded-xl bg-[#DFE3DD]" />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------
// Search results
// ----------------------------------------

export default function SearchResults({
  discovery,
  onViewDetails,
  onAddToCompare,
  selectionTarget = null,
}: SearchResultsProps) {
  const {
    status,
    data,
    meta,
    error,
    candidates,
    providers,
    warnings,
    cancel,
    retry,
  } = discovery;

  const isSelectionMode =
    selectionTarget !== null;

  const selectionLabel =
    selectionTarget === "LEFT"
      ? "Product A"
      : "Product B";

  // --------------------------------------
  // Idle state
  // --------------------------------------

  if (status === "IDLE") {
    return null;
  }

  // --------------------------------------
  // Loading state
  // --------------------------------------

  if (status === "LOADING") {
    return (
      <section
        aria-busy="true"
        className="space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div role="status">
            <h2 className="text-xl font-bold text-[#142F32]">
              Discovering products
            </h2>

            <p className="mt-1 text-sm text-[#687674]">
              Searching listings and checking
              product identity...
            </p>
          </div>

          <button
            type="button"
            onClick={cancel}
            className="
              rounded-xl border border-[#DFE3DD]
              bg-white px-4 py-2 text-sm
              font-semibold text-[#142F32]
            "
          >
            Cancel
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from(
            { length: 3 },
            (_, index) => (
              <LoadingSkeleton key={index} />
            )
          )}
        </div>
      </section>
    );
  }

  // --------------------------------------
  // Error and rate-limit states
  // --------------------------------------

  if (
    status === "ERROR" ||
    status === "RATE_LIMITED"
  ) {
    const isRateLimited =
      status === "RATE_LIMITED";

    return (
      <section
        role="alert"
        className="
          rounded-3xl border border-[#DFE3DD]
          bg-white p-6 sm:p-8
        "
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-xl text-amber-700">
          !
        </div>

        <h2 className="text-xl font-bold text-[#142F32]">
          {isRateLimited
            ? "Search limit reached"
            : "Search unavailable"}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#687674]">
          {error?.message ??
            "Unable to complete the search."}
        </p>

        {isRateLimited ? (
          <p className="mt-3 text-sm font-semibold text-amber-700">
            Follow the search cooldown notice
            before submitting another request.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => void retry()}
            className="
              mt-5 rounded-xl bg-[#142F32]
              px-5 py-3 text-sm
              font-semibold text-white
            "
          >
            Try again
          </button>
        )}
      </section>
    );
  }

  // --------------------------------------
  // Empty search results
  // --------------------------------------

  if (status === "EMPTY") {
    return (
      <section className="rounded-3xl border border-[#DFE3DD] bg-white px-6 py-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F4EF] text-[#687674]">
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle
              cx="10.5"
              cy="10.5"
              r="6.5"
            />

            <path d="m16 16 5 5" />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-[#142F32]">
          No matching listings found
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#687674]">
          Try a different product name,
          model number, or fewer filters.
        </p>

        {data?.query && (
          <p className="mt-4 text-xs text-[#687674]">
            Searched for: {data.query}
          </p>
        )}

        {warnings.length > 0 && (
          <details className="mx-auto mt-5 max-w-md text-left">
            <summary className="cursor-pointer text-xs font-semibold text-[#142F32]">
              Search diagnostics
            </summary>

            <ul className="mt-3 space-y-2 text-xs text-[#687674]">
              {warnings.map(
                (warning, index) => (
                  <li key={index}>
                    {warning}
                  </li>
                )
              )}
            </ul>
          </details>
        )}
      </section>
    );
  }

  // --------------------------------------
  // Successful search results
  // --------------------------------------

  const successfulProviders =
    providers.filter(
      (provider) =>
        provider.status === "SUCCESS" ||
        provider.status === "NO_RESULTS"
    ).length;

  return (
    <section className="space-y-5">

      {/* Search heading */}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#687674]">
            Live product discovery
          </p>

          <h2 className="mt-1 break-words text-2xl font-bold tracking-tight text-[#142F32]">
            {data?.query}
          </h2>

          <p className="mt-1 text-sm text-[#687674]">
            {candidates.length} shopping{" "}
            {candidates.length === 1
              ? "listing"
              : "listings"}{" "}
            found
          </p>
        </div>

        {/* Search performance metadata */}

        {meta && (
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-[#F5F4EF] px-3 py-1.5 font-medium text-[#142F32]">
              {meta.responseTimeMs} ms
            </span>

            <span className="rounded-full bg-[#F5F4EF] px-3 py-1.5 font-medium text-[#142F32]">
              {meta.cacheStatus === "HIT"
                ? "Cached results"
                : meta.cacheStatus === "COALESCED"
                  ? "Shared request"
                  : "New search"}
            </span>
          </div>
        )}
      </div>

      {/* Comparison selection guidance */}

      {isSelectionMode && onAddToCompare && (
        <div
          className="
            rounded-2xl border border-[#B6D8C5]
            bg-[#E8F3EC] p-4
          "
        >
          <p className="text-sm font-semibold text-[#142F32]">
            Select {selectionLabel}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-[#687674]">
            Choose a listing to add it to your
            comparison workspace. You can also
            inspect its details before selecting.
          </p>
        </div>
      )}

      {/* Verification notice */}

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">
          Independent verification pending
        </p>

        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          These listings contain provider-reported
          prices. Product variants, seller
          information and availability may not
          be confirmed. They are not eligible
          for verified price comparison.
        </p>
      </div>

      {/* Partial provider failure */}

      {data?.status === "PARTIAL_SUCCESS" && (
        <div className="rounded-xl border border-[#DFE3DD] bg-white p-3 text-xs text-[#687674]">
          Some providers could not complete
          the search. Results may be incomplete.
        </div>
      )}

      {/* Product grid with connected actions */}

      {candidates.length > 0 ? (
        <div
          className="
            grid grid-cols-1 gap-4
            sm:grid-cols-2 xl:grid-cols-3
            2xl:grid-cols-4
          "
        >
          {candidates.map((candidate) => (
            <ProductCard
              key={candidate.id}
              candidate={candidate}
              onViewDetails={onViewDetails}
              onAddToCompare={onAddToCompare}
              selectionTarget={selectionTarget}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DFE3DD] bg-white p-5 text-sm text-[#687674]">
          No shopping candidates are available
          to display.
        </div>
      )}

      {/* Future verified product support */}

      {(data?.totalResults ?? 0) > 0 && (
        <p className="text-xs text-[#687674]">
          Additional product records were returned.
          Their display interface is not yet
          available.
        </p>
      )}

      {/* Search diagnostics */}

      <details className="rounded-2xl border border-[#DFE3DD] bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold text-[#142F32]">
          Search transparency
        </summary>

        <div className="mt-4 space-y-4">

          {/* Provider statistics */}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F5F4EF] p-3">
              <p className="text-xs text-[#687674]">
                Providers completed
              </p>

              <p className="mt-1 text-lg font-bold text-[#142F32]">
                {successfulProviders}/
                {providers.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#F5F4EF] p-3">
              <p className="text-xs text-[#687674]">
                Shopping listings
              </p>

              <p className="mt-1 text-lg font-bold text-[#142F32]">
                {candidates.length}
              </p>
            </div>
          </div>

          {/* Search timestamp */}

          {data?.searchedAt && (
            <p className="text-xs text-[#687674]">
              Search timestamp:{" "}
              {new Date(
                data.searchedAt
              ).toLocaleString("en-IN")}
            </p>
          )}

          {/* Provider diagnostics */}

          {providers.map((provider) => (
            <div
              key={provider.providerId}
              className="
                flex flex-wrap items-center
                justify-between gap-2
                border-b border-[#DFE3DD]
                pb-3 text-xs
              "
            >
              <span className="font-medium text-[#142F32]">
                {provider.providerName}
              </span>

              <span className="text-[#687674]">
                {provider.status.replaceAll(
                  "_",
                  " "
                )}
                {" - "}
                {provider.durationMs} ms
              </span>
            </div>
          ))}

          {/* Search observations */}

          {warnings.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-[#142F32]">
                Search observations
              </p>

              <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#687674]">
                {warnings.map(
                  (warning, index) => (
                    <li key={index}>
                      {warning}
                    </li>
                  )
                )}
              </ul>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}