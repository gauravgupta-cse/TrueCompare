import BentoHero from "./BentoHero";
import CategoryExplorer from "./CategoryExplorer";
import TrustPanel from "./TrustPanel";

import type { NavigationView } from "./Navbar";

interface HomePageProps {
  onNavigate: (view: NavigationView) => void;
  onExplore: (query: string) => void;
}

export default function HomePage({
  onNavigate,
  onExplore,
}: HomePageProps) {
  return (
    <div
      className="
        min-h-screen w-full
        bg-[#F5F4EF] text-[#142F32]
      "
    >
      <div
        className="
          mx-auto w-full max-w-7xl
          space-y-10 px-4 py-5
          sm:space-y-12 sm:px-6 sm:py-7
          lg:px-8
        "
      >
        {/* Premium Bento Hero */}
        <BentoHero onNavigate={onNavigate} />

        {/* Category Explorer */}
        <CategoryExplorer onExplore={onExplore} />

        {/* Trust and Intelligence */}
        <TrustPanel onNavigate={onNavigate} />

        {/* Final discovery action */}
        <section
          aria-labelledby="discovery-cta-heading"
          className="
            relative isolate overflow-hidden
            rounded-[28px]
            border border-[#DFE3DD]
            bg-white p-6 sm:p-8
          "
        >
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-16 -top-16 -z-10
              h-64 w-64 rounded-full
              bg-[#C8E5D5]/50 blur-3xl
            "
          />

          <div
            className="
              flex flex-col gap-5
              sm:flex-row sm:items-center
              sm:justify-between
            "
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#687674]">
                Your next decision starts here
              </p>

              <h2
                id="discovery-cta-heading"
                className="
                  mt-2 text-2xl font-bold
                  tracking-tight sm:text-3xl
                "
              >
                Ready to discover smarter?
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#687674]">
                Explore shopping listings, understand
                product identity, and look beyond
                marketing claims.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("DISCOVER")}
              className="
                inline-flex shrink-0 items-center
                justify-center gap-3 rounded-xl
                bg-[#142F32] px-6 py-4
                text-sm font-bold text-white
                transition-colors hover:bg-[#23484C]
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-[#142F32]
              "
            >
              Start discovering

              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}