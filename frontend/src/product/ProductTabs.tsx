import { useRef } from "react";

import type { KeyboardEvent } from "react";
import type { ProductDetailsTab } from "./product.types";

interface ProductTabsProps {
  activeTab: ProductDetailsTab;
  onTabChange: (tab: ProductDetailsTab) => void;
  idPrefix: string;
}

const TABS: {
  id: ProductDetailsTab;
  label: string;
  mobileLabel: string;
}[] = [
  {
    id: "OVERVIEW",
    label: "Overview",
    mobileLabel: "Overview",
  },
  {
    id: "SPECIFICATIONS",
    label: "Specifications",
    mobileLabel: "Specs",
  },
  {
    id: "PRICES",
    label: "Prices",
    mobileLabel: "Prices",
  },
  {
    id: "EVIDENCE",
    label: "Evidence",
    mobileLabel: "Evidence",
  },
];

export default function ProductTabs({
  activeTab,
  onTabChange,
  idPrefix,
}: ProductTabsProps) {
  const tabRefs = useRef<
    (HTMLButtonElement | null)[]
  >([]);

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    let nextIndex: number;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % TABS.length;
        break;

      case "ArrowLeft":
        nextIndex =
          (index - 1 + TABS.length) %
          TABS.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = TABS.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    const nextTab = TABS[nextIndex];

    if (!nextTab) return;

    onTabChange(nextTab.id);

    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div
      className="
        rounded-2xl border
        border-[#DFE3DD] bg-white p-1.5
        shadow-[0_4px_16px_rgba(20,47,50,0.04)]
      "
    >
      <div
        role="tablist"
        aria-label="Product details sections"
        aria-orientation="horizontal"
        className="grid grid-cols-4 gap-1.5"
      >
        {TABS.map((tab, index) => {
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${tab.id}`}
              aria-controls={`${idPrefix}-panel-${tab.id}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              onKeyDown={(event) =>
                handleKeyDown(event, index)
              }
              className={`
                relative flex min-h-14 min-w-0
                flex-col items-center
                justify-center gap-1.5
                rounded-xl px-1 py-3
                transition-[background-color,color,box-shadow]
                duration-200
                sm:flex-row sm:gap-2 sm:px-4
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#142F32]
                motion-reduce:transition-none
                ${
                  active
                    ? `
                      bg-[#142F32] text-white
                      shadow-[0_4px_12px_rgba(20,47,50,0.12)]
                    `
                    : `
                      text-[#687674]
                      hover:bg-[#F5F4EF]
                      hover:text-[#142F32]
                    `
                }
              `}
            >
              {/* Tab icon */}
              <TabIcon tab={tab.id} />

              {/* Desktop label */}
              <span
                className="
                  hidden whitespace-nowrap
                  text-xs font-semibold sm:inline
                "
              >
                {tab.label}
              </span>

              {/* Mobile label */}
              <span
                className="
                  whitespace-nowrap text-[10px]
                  font-semibold sm:hidden
                "
              >
                {tab.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TabIcon({
  tab,
}: {
  tab: ProductDetailsTab;
}) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Overview */}
      {tab === "OVERVIEW" && (
        <>
          <rect
            x="3"
            y="3"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="13"
            y="3"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="3"
            y="13"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="13"
            y="13"
            width="8"
            height="8"
            rx="2"
          />
        </>
      )}

      {/* Specifications */}
      {tab === "SPECIFICATIONS" && (
        <>
          <rect
            x="6"
            y="6"
            width="12"
            height="12"
            rx="2"
          />

          <rect
            x="9"
            y="9"
            width="6"
            height="6"
            rx="1"
          />

          <path d="M9 3v3M15 3v3" />

          <path d="M9 18v3M15 18v3" />

          <path d="M3 9h3M3 15h3" />

          <path d="M18 9h3M18 15h3" />
        </>
      )}

      {/* Prices */}
      {tab === "PRICES" && (
        <>
          <path
            d="
              M3 3h8l10 10
              -8 8L3 11V3Z
            "
          />

          <circle cx="7.5" cy="7.5" r="1.2" />
        </>
      )}

      {/* Evidence */}
      {tab === "EVIDENCE" && (
        <>
          <path
            d="
              m12 22 7-4V5
              l-7-3-7 3v13l7 4Z
            "
          />

          <path d="m9 12 2 2 4-4" />
        </>
      )}
    </svg>
  );
}