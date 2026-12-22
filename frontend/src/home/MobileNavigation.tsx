import type { NavigationView } from "./Navbar";

interface MobileNavigationProps {
  activeView: NavigationView;
  onNavigate: (view: NavigationView) => void;
}

const NAV_ITEMS: {
  label: string;
  view: NavigationView;
}[] = [
  { label: "Home", view: "HOME" },
  { label: "Discover", view: "DISCOVER" },
  { label: "Compare", view: "COMPARE" },
  { label: "AI Studio", view: "AI" },
];

export default function MobileNavigation({
  activeView,
  onNavigate,
}: MobileNavigationProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="
        fixed inset-x-0 bottom-0 z-50
        border-t border-[#DFE3DD]
        bg-white/95 backdrop-blur-xl
        px-3 pt-2
        pb-[calc(0.5rem+env(safe-area-inset-bottom))]
        shadow-[0_-4px_24px_rgba(20,47,50,0.06)]
        md:hidden
      "
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.view;

          return (
            <button
              key={item.view}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(item.view)}
              className={`
                flex min-h-14 flex-col
                items-center justify-center
                gap-1 rounded-2xl px-1 py-2
                transition-colors duration-200
                focus-visible:outline-2
                focus-visible:outline-[#142F32]
                motion-reduce:transition-none
                ${
                  active
                    ? "bg-[#C8E5D5] text-[#142F32]"
                    : "text-[#687674] hover:bg-[#F5F4EF]"
                }
              `}
            >
              <span
                className={`
                  transition-transform duration-200
                  motion-reduce:transition-none
                  ${
                    active
                      ? "-translate-y-0.5 motion-reduce:transform-none"
                      : ""
                  }
                `}
              >
                <NavigationIcon view={item.view} />
              </span>

              <span
                className={`
                  whitespace-nowrap text-[10px]
                  ${
                    active
                      ? "font-bold"
                      : "font-medium"
                  }
                `}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function NavigationIcon({
  view,
}: {
  view: NavigationView;
}) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Home */}
      {view === "HOME" && (
        <>
          <path d="m3 10 9-7 9 7" />

          <path d="M5 9v12h14V9" />

          <path d="M9 21v-7h6v7" />
        </>
      )}

      {/* Discover */}
      {view === "DISCOVER" && (
        <>
          <circle cx="10.5" cy="10.5" r="6.5" />

          <path d="m16 16 5 5" />
        </>
      )}

      {/* Compare */}
      {view === "COMPARE" && (
        <>
          <path d="M3 7h17m-4-4 4 4-4 4" />

          <path d="M21 17H4m4-4-4 4 4 4" />
        </>
      )}

      {/* AI Studio */}
      {view === "AI" && (
        <>
          <path
            d="
              m12 3 2.5 6.5
              L21 12l-6.5 2.5
              L12 21l-2.5-6.5
              L3 12l6.5-2.5L12 3Z
            "
          />

          <path d="M20 2v4M18 4h4" />
        </>
      )}
    </svg>
  );
}