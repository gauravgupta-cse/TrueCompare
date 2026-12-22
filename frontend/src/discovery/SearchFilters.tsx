import { useState } from "react";
import type { Retailer } from "./discovery.types";

export interface DiscoveryFilters {
  retailers: Retailer[];
  minPrice?: number;
  maxPrice?: number;
  limit: number;
}

export const DEFAULT_FILTERS: DiscoveryFilters = {
  retailers: [
    "AMAZON",
    "FLIPKART",
    "MYNTRA",
    "CROMA",
    "RELIANCE_DIGITAL",
    "VIJAY_SALES",
  ],
  limit: 10,
};

const RETAILER_OPTIONS: {
  value: Retailer;
  label: string;
}[] = [
  { value: "AMAZON", label: "Amazon" },
  { value: "FLIPKART", label: "Flipkart" },
  { value: "MYNTRA", label: "Myntra" },
  { value: "CROMA", label: "Croma" },
  {
    value: "RELIANCE_DIGITAL",
    label: "Reliance Digital",
  },
  { value: "VIJAY_SALES", label: "Vijay Sales" },
  { value: "OTHER", label: "Other stores" },
];

interface SearchFiltersProps {
  filters: DiscoveryFilters;
  onApply: (filters: DiscoveryFilters) => void;
  disabled?: boolean;
}

export default function SearchFilters({
  filters,
  onApply,
  disabled = false,
}: SearchFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [retailers, setRetailers] = useState<Retailer[]>(
    [...filters.retailers]
  );

  const [minPrice, setMinPrice] = useState(
    filters.minPrice?.toString() ?? ""
  );

  const [maxPrice, setMaxPrice] = useState(
    filters.maxPrice?.toString() ?? ""
  );

  const [limit, setLimit] = useState(filters.limit);

  const [error, setError] = useState<string | null>(
    null
  );

  function togglePanel() {
    if (!isOpen) {
      setRetailers([...filters.retailers]);
      setMinPrice(filters.minPrice?.toString() ?? "");
      setMaxPrice(filters.maxPrice?.toString() ?? "");
      setLimit(filters.limit);
      setError(null);
    }

    setIsOpen(!isOpen);
  }

  function toggleRetailer(retailer: Retailer) {
    setRetailers((current) =>
      current.includes(retailer)
        ? current.filter((item) => item !== retailer)
        : [...current, retailer]
    );

    setError(null);
  }

  function resetFilters() {
    setRetailers([...DEFAULT_FILTERS.retailers]);
    setMinPrice("");
    setMaxPrice("");
    setLimit(DEFAULT_FILTERS.limit);
    setError(null);
  }

  function applyFilters() {
    if (retailers.length === 0) {
      setError("Select at least one retailer.");
      return;
    }

    const minimum =
      minPrice.trim() === ""
        ? undefined
        : Number(minPrice);

    const maximum =
      maxPrice.trim() === ""
        ? undefined
        : Number(maxPrice);

    if (
      minimum !== undefined &&
      (!Number.isFinite(minimum) || minimum < 0)
    ) {
      setError("Enter a valid minimum price.");
      return;
    }

    if (
      maximum !== undefined &&
      (!Number.isFinite(maximum) || maximum <= 0)
    ) {
      setError("Enter a valid maximum price.");
      return;
    }

    if (
      minimum !== undefined &&
      maximum !== undefined &&
      minimum > maximum
    ) {
      setError(
        "Minimum price cannot exceed maximum price."
      );
      return;
    }

    onApply({
      retailers: [...retailers],
      minPrice: minimum,
      maxPrice: maximum,
      limit,
    });

    setError(null);
    setIsOpen(false);
  }

  const hasBudget =
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined;

  return (
    <section className="space-y-3">
      {/* Compact filter toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePanel}
          aria-expanded={isOpen}
          disabled={disabled}
          className="
            flex items-center gap-2 rounded-xl
            border border-[#DFE3DD] bg-white
            px-4 py-2.5 text-sm font-semibold
            text-[#142F32] transition-colors
            hover:bg-[#F5F4EF]
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
            <circle cx="8" cy="7" r="2" fill="white" />
            <circle cx="15" cy="12" r="2" fill="white" />
            <circle cx="10" cy="17" r="2" fill="white" />
          </svg>

          Filters

          <span aria-hidden="true">
            {isOpen ? "−" : "+"}
          </span>
        </button>

        <span className="rounded-full bg-[#F5F4EF] px-3 py-2 text-xs font-medium text-[#687674]">
          {filters.retailers.length} stores
        </span>

        <span className="rounded-full bg-[#F5F4EF] px-3 py-2 text-xs font-medium text-[#687674]">
          Up to {filters.limit} results
        </span>

        {hasBudget && (
          <span className="rounded-full bg-[#C8E5D5] px-3 py-2 text-xs font-semibold text-[#142F32]">
            Budget applied
          </span>
        )}
      </div>

      {/* Expandable filter panel */}
      {isOpen && (
        <div className="space-y-5 rounded-2xl border border-[#DFE3DD] bg-white p-5">
          {/* Retailer selection */}
          <fieldset disabled={disabled}>
            <legend className="mb-3 text-sm font-bold text-[#142F32]">
              Select retailers
            </legend>

            <div className="flex flex-wrap gap-2">
              {RETAILER_OPTIONS.map((retailer) => {
                const selected = retailers.includes(
                  retailer.value
                );

                return (
                  <button
                    key={retailer.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      toggleRetailer(retailer.value)
                    }
                    className={`
                      rounded-xl border px-3 py-2
                      text-xs font-semibold
                      transition-colors
                      ${
                        selected
                          ? "border-[#142F32] bg-[#142F32] text-white"
                          : "border-[#DFE3DD] bg-white text-[#687674]"
                      }
                    `}
                  >
                    {retailer.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Budget range */}
          <fieldset disabled={disabled}>
            <legend className="mb-3 text-sm font-bold text-[#142F32]">
              Budget range (₹)
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="block text-xs text-[#687674]">
                  Minimum price
                </span>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={minPrice}
                  placeholder="No minimum"
                  onChange={(event) => {
                    setMinPrice(event.target.value);
                    setError(null);
                  }}
                  className="
                    w-full min-w-0 rounded-xl
                    border border-[#DFE3DD]
                    bg-[#F5F4EF] px-3 py-3
                    text-sm text-[#142F32]
                    outline-none
                    focus:border-[#142F32]
                  "
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs text-[#687674]">
                  Maximum price
                </span>

                <input
                  type="number"
                  min="1"
                  step="any"
                  value={maxPrice}
                  placeholder="No maximum"
                  onChange={(event) => {
                    setMaxPrice(event.target.value);
                    setError(null);
                  }}
                  className="
                    w-full min-w-0 rounded-xl
                    border border-[#DFE3DD]
                    bg-[#F5F4EF] px-3 py-3
                    text-sm text-[#142F32]
                    outline-none
                    focus:border-[#142F32]
                  "
                />
              </label>
            </div>

            <p className="mt-2 text-xs text-[#687674]">
              Budget filtering uses provider-reported,
              unverified prices.
            </p>
          </fieldset>

          {/* Result limit */}
          <fieldset disabled={disabled}>
            <legend className="mb-3 text-sm font-bold text-[#142F32]">
              Maximum results
            </legend>

            <div className="flex flex-wrap gap-2">
              {[5, 10, 15, 20, 30].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={limit === value}
                  onClick={() => setLimit(value)}
                  className={`
                    rounded-xl border px-4 py-2
                    text-sm font-semibold
                    ${
                      limit === value
                        ? "border-[#142F32] bg-[#142F32] text-white"
                        : "border-[#DFE3DD] bg-white text-[#687674]"
                    }
                  `}
                >
                  {value}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Validation error */}
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          {/* Filter actions */}
          <div className="flex items-center justify-between gap-3 border-t border-[#DFE3DD] pt-4">
            <button
              type="button"
              onClick={resetFilters}
              disabled={disabled}
              className="text-sm font-semibold text-[#687674]"
            >
              Reset defaults
            </button>

            <button
              type="button"
              onClick={applyFilters}
              disabled={disabled}
              className="
                rounded-xl bg-[#142F32]
                px-5 py-3 text-sm font-semibold
                text-white hover:bg-[#23484C]
                disabled:opacity-50
              "
            >
              Apply filters
            </button>
          </div>
        </div>
      )}
    </section>
  );
}