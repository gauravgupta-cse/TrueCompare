import { useEffect, useState } from "react";

import SearchBar from "./SearchBar";
import SearchFilters, {
  DEFAULT_FILTERS,
} from "./SearchFilters";
import SearchResults from "./SearchResults";

import { useDiscovery } from "./useDiscovery";

import type {
  DiscoveryFilters,
} from "./SearchFilters";

import type {
  ProductCandidate,
} from "./discovery.types";

import type {
  ComparisonSlot,
} from "../comparison/comparison.types";

// ----------------------------------------
// Workspace integration props
// ----------------------------------------

interface DiscoveryWorkspaceProps {
  query?: string;

  onQueryChange?: (query: string) => void;

  selectionTarget?: ComparisonSlot | null;

  onCancelSelection?: () => void;

  onViewDetails?: (
    candidate: ProductCandidate
  ) => void;

  onAddToCompare?: (
    candidate: ProductCandidate,
    slot: ComparisonSlot
  ) => void;

  selectionError?: string | null;
}

// ----------------------------------------
// Discovery workspace
// ----------------------------------------

export default function DiscoveryWorkspace({
  query,
  onQueryChange,
  selectionTarget = null,
  onCancelSelection,
  onViewDetails,
  onAddToCompare,
  selectionError = null,
}: DiscoveryWorkspaceProps) {
  const discovery = useDiscovery();

  const [filters, setFilters] =
    useState<DiscoveryFilters>({
      ...DEFAULT_FILTERS,
      retailers: [...DEFAULT_FILTERS.retailers],
    });

  const [retryAt, setRetryAt] = useState(0);

  const [now, setNow] = useState(
    () => Date.now()
  );

  const [filtersChanged, setFiltersChanged] =
    useState(false);

  const cooldownSeconds = Math.max(
    0,
    Math.ceil((retryAt - now) / 1000)
  );

  const isCoolingDown = cooldownSeconds > 0;

  const isSelectionMode =
    selectionTarget !== null;

  const selectionLabel =
    selectionTarget === "LEFT"
      ? "Product A"
      : "Product B";

  // --------------------------------------
  // Cooldown countdown
  // --------------------------------------

  useEffect(() => {
    if (retryAt === 0) return;

    const timer = window.setInterval(() => {
      const timestamp = Date.now();

      setNow(timestamp);

      if (timestamp >= retryAt) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [retryAt]);

  // --------------------------------------
  // Rate-limit response
  // --------------------------------------

  useEffect(() => {
    if (discovery.status !== "RATE_LIMITED") {
      return;
    }

    const seconds =
      discovery.error?.retryAfterSeconds ?? 60;

    const duration =
      Number.isFinite(seconds) && seconds > 0
        ? seconds
        : 60;

    const timestamp = Date.now();

    const timer = window.setTimeout(() => {
      setNow(timestamp);

      setRetryAt(
        timestamp + duration * 1000
      );
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    discovery.status,
    discovery.error?.retryAfterSeconds,
  ]);

  // --------------------------------------
  // Search submission
  // --------------------------------------

  async function handleSearch(
    searchQuery: string
  ) {
    if (
      discovery.isLoading ||
      Date.now() < retryAt
    ) {
      return;
    }

    const trimmedQuery = searchQuery.trim();

    if (
      trimmedQuery.length < 2 ||
      trimmedQuery.length > 500
    ) {
      return;
    }

    onQueryChange?.(trimmedQuery);

    setFiltersChanged(false);

    await discovery.search({
      query: trimmedQuery,
      searchMode: "PRODUCT_NAME",
      retailers: filters.retailers,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      limit: filters.limit,
      currency: "INR",
      country: "IN",
    });
  }

  // --------------------------------------
  // Filter configuration
  // --------------------------------------

  function handleFiltersApply(
    updatedFilters: DiscoveryFilters
  ) {
    setFilters(updatedFilters);
    setFiltersChanged(true);
  }

  return (
    <section
      aria-label="Product discovery workspace"
      className="
        mx-auto w-full max-w-7xl
        space-y-6
      "
    >
      {/* Comparison selection mode */}

      {isSelectionMode && (
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-4
            rounded-2xl border border-[#B6D8C5]
            bg-[#E8F3EC] p-4 sm:p-5
          "
        >
          <div className="min-w-0">
            <p
              className="
                text-[10px] font-bold uppercase
                tracking-[0.18em] text-[#687674]
              "
            >
              Comparison selection
            </p>

            <h2 className="mt-1 text-lg font-bold text-[#142F32]">
              Choose {selectionLabel}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-[#687674]">
              Search for the product you want
              to compare.
            </p>
          </div>

          {onCancelSelection && (
            <button
              type="button"
              onClick={onCancelSelection}
              className="
                shrink-0 rounded-xl border
                border-[#142F32]/20 bg-white
                px-4 py-2.5 text-xs font-semibold
                text-[#142F32]
                transition-colors
                hover:bg-[#C8E5D5]
              "
            >
              Back to comparison
            </button>
          )}
        </div>
      )}

      {/* Product selection feedback */}

      {selectionError && (
        <div
          role="alert"
          className="
            rounded-2xl border border-red-200
            bg-red-50 p-4
          "
        >
          <p className="text-sm font-semibold text-red-800">
            Unable to select product
          </p>

          <p className="mt-1 text-xs leading-relaxed text-red-700">
            {selectionError}
          </p>
        </div>
      )}

      {/* Search workspace */}

      <div
        className="
          rounded-3xl border border-[#DFE3DD]
          bg-white p-5 sm:p-7
        "
      >
        <div className="mb-5">
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.2em] text-[#687674]
            "
          >
            TrueCompare Discovery
          </p>

          <h2
            className="
              mt-2 text-2xl font-bold
              tracking-tight text-[#142F32]
              sm:text-3xl
            "
          >
            {isSelectionMode
              ? `Find ${selectionLabel}.`
              : "Discover your next product."}
          </h2>

          <p
            className="
              mt-2 max-w-xl text-sm
              leading-relaxed text-[#687674]
            "
          >
            Explore electronic products across
            supported shopping platforms with
            transparent pricing and product
            identity information.
          </p>
        </div>

        {/* Global search query */}

        <SearchBar
          query={query}
          onQueryChange={onQueryChange}
          onSearch={(value) =>
            void handleSearch(value)
          }
          isLoading={discovery.isLoading}
          disabled={
            isCoolingDown ||
            (
              discovery.isRateLimited &&
              retryAt === 0
            )
          }
        />

        {/* Search filters */}

        <div className="mt-5 border-t border-[#DFE3DD] pt-4">
          <SearchFilters
            filters={filters}
            onApply={handleFiltersApply}
            disabled={discovery.isLoading}
          />

          {filtersChanged && (
            <p
              role="status"
              className="
                mt-3 rounded-lg bg-[#F5F4EF]
                px-3 py-2 text-xs
                leading-relaxed text-[#687674]
              "
            >
              Filters updated. Run a new search
              to apply them to the results.
            </p>
          )}
        </div>

        {/* Rate-limit notification */}

        {isCoolingDown && (
          <div
            role="status"
            className="
              mt-4 rounded-xl border
              border-amber-200 bg-amber-50
              p-3 text-sm text-amber-800
            "
          >
            Search will be available in
            approximately{" "}
            <strong>
              {cooldownSeconds} seconds.
            </strong>
          </div>
        )}
      </div>

      {/* Initial workspace state */}

      {discovery.status === "IDLE" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FeatureTile
            number="01"
            title="Discover products"
            description="Search electronic product listings from supported retailers."
          />

          <FeatureTile
            number="02"
            title="Check identity"
            description="Explore product matching scores and missing variant information."
          />

          <FeatureTile
            number="03"
            title="Understand prices"
            description="View reported prices with clear verification limitations."
          />
        </div>
      )}

      {/* Connected live search results */}

      <SearchResults
        discovery={discovery}
        onViewDetails={onViewDetails}
        onAddToCompare={onAddToCompare}
        selectionTarget={selectionTarget}
      />
    </section>
  );
}

// ----------------------------------------
// Discovery feature tile
// ----------------------------------------

interface FeatureTileProps {
  number: string;
  title: string;
  description: string;
}

function FeatureTile({
  number,
  title,
  description,
}: FeatureTileProps) {
  return (
    <article
      className="
        rounded-2xl border border-[#DFE3DD]
        bg-[#F5F4EF] p-5
        transition-colors hover:bg-white
      "
    >
      <span
        className="
          inline-flex h-9 w-9 items-center
          justify-center rounded-xl
          bg-[#C8E5D5] text-xs font-bold
          text-[#142F32]
        "
      >
        {number}
      </span>

      <h3 className="mt-4 text-sm font-bold text-[#142F32]">
        {title}
      </h3>

      <p className="mt-2 text-xs leading-relaxed text-[#687674]">
        {description}
      </p>
    </article>
  );
}