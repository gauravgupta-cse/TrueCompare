import { useState } from "react";

export type NavigationView =
  | "HOME"
  | "DISCOVER"
  | "COMPARE"
  | "AI";

interface NavbarProps {
  activeView: NavigationView;
  onNavigate: (view: NavigationView) => void;
}

const NAV_ITEMS: {
  label: string;
  value: NavigationView;
}[] = [
  { label: "Home", value: "HOME" },
  { label: "Discover", value: "DISCOVER" },
  { label: "Compare", value: "COMPARE" },
];

export default function Navbar({
  activeView,
  onNavigate,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  function navigate(view: NavigationView) {
    setMenuOpen(false);
    onNavigate(view);
  }

  return (
    <header
      className="
        sticky top-0 z-50
        border-b border-[#DFE3DD]
        bg-[#F5F4EF]/90 backdrop-blur-xl
      "
    >
      <nav
        aria-label="Main navigation"
        className="
          relative mx-auto flex max-w-7xl
          items-center justify-between
          gap-4 px-4 py-3 sm:px-6
        "
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate("HOME")}
          aria-label="TrueCompare home"
          className="flex shrink-0 items-center gap-3 text-left"
        >
          <div
            className="
              flex h-10 w-10 items-center
              justify-center rounded-xl
              bg-[#142F32] text-[#C8E5D5]
            "
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12 3 9 5-9 5-9-5 9-5Z" />
              <path d="m3 12 9 5 9-5" />
              <path d="m3 16 9 5 9-5" />
            </svg>
          </div>

          <div>
            <p className="text-lg font-bold leading-tight tracking-tight text-[#142F32]">
              TrueCompare
            </p>

            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#687674]">
              Intelligence Studio
            </p>
          </div>
        </button>

        {/* Desktop navigation */}
        <div
          className="
            hidden items-center gap-1
            rounded-xl border border-[#DFE3DD]
            bg-white p-1 md:flex
          "
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.value;

            return (
              <button
                key={item.value}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => navigate(item.value)}
                className={`
                  rounded-lg px-4 py-2
                  text-sm font-semibold
                  transition-colors duration-200
                  ${
                    active
                      ? "bg-[#142F32] text-white"
                      : "text-[#687674] hover:bg-[#F5F4EF] hover:text-[#142F32]"
                  }
                `}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Desktop AI action */}
        <button
          type="button"
          onClick={() => navigate("AI")}
          aria-current={
            activeView === "AI" ? "page" : undefined
          }
          className="
            hidden items-center gap-2
            rounded-xl bg-[#142F32]
            px-4 py-2.5 text-sm font-semibold
            text-white transition-colors
            hover:bg-[#23484C] md:flex
          "
        >
          <SparkleIcon />

          AI Studio
        </button>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label={
            menuOpen ? "Close navigation" : "Open navigation"
          }
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((current) => !current)}
          className="
            flex h-10 w-10 items-center
            justify-center rounded-xl
            border border-[#DFE3DD]
            bg-white text-[#142F32] md:hidden
          "
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Mobile navigation */}
        {menuOpen && (
          <div
            id="mobile-navigation"
            className="
              absolute left-4 right-4 top-full
              mt-2 space-y-1 rounded-2xl
              border border-[#DFE3DD]
              bg-white p-3 shadow-xl md:hidden
            "
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-current={
                  activeView === item.value
                    ? "page"
                    : undefined
                }
                onClick={() => navigate(item.value)}
                className={`
                  block w-full rounded-xl
                  px-4 py-3 text-left
                  text-sm font-semibold
                  ${
                    activeView === item.value
                      ? "bg-[#142F32] text-white"
                      : "text-[#687674] hover:bg-[#F5F4EF]"
                  }
                `}
              >
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => navigate("AI")}
              aria-current={
                activeView === "AI" ? "page" : undefined
              }
              className="
                flex w-full items-center gap-2
                rounded-xl bg-[#C8E5D5]
                px-4 py-3 text-sm font-bold
                text-[#142F32]
              "
            >
              <SparkleIcon />

              AI Studio
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
      <path d="M19 2v4M17 4h4" />
    </svg>
  );
}