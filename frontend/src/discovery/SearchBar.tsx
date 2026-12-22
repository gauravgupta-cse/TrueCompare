import { useState, useId } from "react";
import type { FormEvent } from "react";

interface SearchBarProps {
  onSearch: (query: string) => void;

  query?: string;
  onQueryChange?: (query: string) => void;

  initialQuery?: string;
  isLoading?: boolean;
  disabled?: boolean;
}

const SUGGESTED_QUERIES = [
  "Samsung Galaxy S25 256GB",
  "iPhone 16",
  "Sony WH-1000XM5",
  "MacBook Air M4",
];

export default function SearchBar({
  onSearch,
  query: controlledQuery,
  onQueryChange,
  initialQuery = "",
  isLoading = false,
  disabled = false,
}: SearchBarProps) {
  const [localQuery, setLocalQuery] =
    useState(initialQuery);

  const [error, setError] =
    useState<string | null>(null);

  const errorId = useId();

  const isControlled =
    controlledQuery !== undefined;

  const query = controlledQuery ?? localQuery;

  const isDisabled = isLoading || disabled;

  // Synchronize local or global search state

  function updateQuery(value: string) {
    const nextQuery = value.slice(0, 500);

    if (!isControlled) {
      setLocalQuery(nextQuery);
    }

    onQueryChange?.(nextQuery);
    setError(null);
  }

  // Search submission

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isDisabled) return;

    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setError("Enter at least 2 characters.");
      return;
    }

    if (trimmedQuery.length > 500) {
      setError("Search query is too long.");
      return;
    }

    setError(null);
    onSearch(trimmedQuery);
  }

  // Suggestions only prefill the input

  function selectSuggestion(suggestion: string) {
    if (isDisabled) return;

    updateQuery(suggestion);
  }

  function clearSearch() {
    if (isDisabled) return;

    updateQuery("");
  }

  return (
    <section className="w-full space-y-4">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-busy={isLoading}
        className="w-full"
      >
        <div
          className="
            flex items-center gap-2
            rounded-2xl border border-[#DFE3DD]
            bg-white p-2 shadow-sm
            transition-shadow duration-200
            focus-within:border-[#142F32]
            focus-within:shadow-md
          "
        >
          {/* Search icon */}

          <div className="hidden shrink-0 pl-3 text-[#687674] sm:block">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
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

          {/* Search input */}

          <input
            type="search"
            value={query}
            maxLength={500}
            disabled={isDisabled}
            aria-label="Search products"
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : undefined
            }
            placeholder="Search any electronic product..."
            autoComplete="off"
            onChange={(event) => {
              updateQuery(event.target.value);
            }}
            className="
              min-w-0 flex-1 bg-transparent
              px-2 py-3 text-sm font-medium
              text-[#142F32] outline-none
              placeholder:text-[#687674]
              disabled:opacity-60
              sm:text-base
              [&::-webkit-search-cancel-button]:hidden
            "
          />

          {/* Clear button */}

          {query && !isDisabled && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="
                flex h-8 w-8 shrink-0
                items-center justify-center
                rounded-lg text-[#687674]
                hover:bg-[#F5F4EF]
              "
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          )}

          {/* Search action */}

          <button
            type="submit"
            disabled={
              isDisabled ||
              query.trim().length < 2 ||
              query.trim().length > 500
            }
            className="
              flex shrink-0 items-center justify-center
              gap-2 rounded-xl bg-[#142F32]
              px-4 py-3.5 text-sm font-semibold
              text-white transition-colors
              hover:bg-[#23484C]
              disabled:cursor-not-allowed
              disabled:opacity-50
              sm:px-6
            "
          >
            {isLoading ? (
              <>
                <span
                  aria-hidden="true"
                  className="
                    h-4 w-4 animate-spin rounded-full
                    border-2 border-white/30
                    border-t-white
                    motion-reduce:animate-none
                  "
                />

                <span>Searching...</span>
              </>
            ) : (
              <>
                <span>Search</span>

                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                  className="hidden sm:block"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </>
            )}
          </button>
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-2 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        )}
      </form>

      {/* Suggested searches */}

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-[#687674]">
          Try searching:
        </span>

        {SUGGESTED_QUERIES.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={isDisabled}
            onClick={() =>
              selectSuggestion(suggestion)
            }
            className="
              rounded-full border border-[#DFE3DD]
              bg-white px-3 py-1.5
              text-xs font-medium text-[#687674]
              transition-colors
              hover:border-[#142F32]
              hover:text-[#142F32]
              disabled:opacity-50
            "
          >
            {suggestion}
          </button>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[#687674]">
        Discover shopping listings across supported retailers.
        Independent product and price verification may be pending.
      </p>
    </section>
  );
}