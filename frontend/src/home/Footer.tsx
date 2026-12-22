import type { NavigationView } from "./Navbar";

interface FooterProps {
  onNavigate: (view: NavigationView) => void;
}

const FOOTER_LINKS: {
  label: string;
  view: NavigationView;
}[] = [
  { label: "Home", view: "HOME" },
  { label: "Discover", view: "DISCOVER" },
  { label: "Compare", view: "COMPARE" },
  { label: "AI Studio", view: "AI" },
];

export default function Footer({
  onNavigate,
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="
        mt-10 rounded-t-[32px]
        bg-[#142F32] text-white
      "
    >
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8">
        {/* Main footer */}
        <div
          className="
            flex flex-col gap-8
            lg:flex-row lg:items-center
            lg:justify-between
          "
        >
          {/* Brand identity */}
          <div>
            <button
              type="button"
              onClick={() => onNavigate("HOME")}
              aria-label="TrueCompare home"
              className="flex items-center gap-3 text-left"
            >
              <div
                className="
                  flex h-10 w-10 items-center
                  justify-center rounded-xl
                  bg-[#C8E5D5] text-[#142F32]
                "
              >
                <BrandIcon />
              </div>

              <div>
                <p className="text-lg font-bold tracking-tight">
                  TrueCompare
                </p>

                <p className="text-[9px] font-semibold uppercase tracking-widest text-[#C8E5D5]">
                  Intelligence Studio
                </p>
              </div>
            </button>

            <h2 className="mt-5 text-2xl font-bold tracking-tight">
              Less noise. More clarity.
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-white/65">
              Discover intelligently.
              Compare transparently.
            </p>
          </div>

          {/* Footer navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-6 gap-y-3"
          >
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.view}
                type="button"
                onClick={() => onNavigate(link.view)}
                className="
                  text-sm font-medium text-white/70
                  transition-colors
                  hover:text-[#C8E5D5]
                  focus-visible:outline-2
                  focus-visible:outline-offset-4
                  focus-visible:outline-[#C8E5D5]
                "
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Transparency section */}
        <div className="mt-8 border-t border-white/10 pt-5">
          <div className="flex items-center gap-2 text-[#C8E5D5]">
            <ShieldIcon />

            <span className="text-xs font-semibold">
              Evidence-first approach
            </span>
          </div>

          <p
            className="
              mt-3 max-w-3xl text-[11px]
              leading-relaxed text-white/60
            "
          >
            TrueCompare provides product discovery and
            evidence-assisted comparisons. Reported
            shopping prices, product variants and
            availability may not be independently verified.
            AI-generated explanations can contain errors.
            Always confirm listing details before purchasing.
          </p>
        </div>

        {/* Bottom footer */}
        <div
          className="
            mt-6 flex flex-col gap-2
            border-t border-white/10 pt-5
            text-[11px] text-white/55
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <p>
            © {currentYear} TrueCompare.
          </p>

          <p>
            Built for informed decisions.
          </p>
        </div>
      </div>
    </footer>
  );
}

function BrandIcon() {
  return (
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