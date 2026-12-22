import type { NavigationView } from "./Navbar";

interface BentoHeroProps {
  onNavigate: (view: NavigationView) => void;
}

export default function BentoHero({
  onNavigate,
}: BentoHeroProps) {
  return (
    <section
      aria-label="TrueCompare introduction"
      className="
        grid grid-cols-1 gap-4
        lg:grid-cols-12
      "
    >
      {/* Main hero */}
      <article
        className="
          relative isolate flex min-h-[420px]
          flex-col justify-between overflow-hidden
          rounded-[32px] bg-[#142F32]
          p-6 text-white sm:p-9
          lg:col-span-8 lg:row-span-2
        "
      >
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-24 -top-24 -z-10
            h-96 w-96 rounded-full
            bg-[#C8E5D5]/10 blur-3xl
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -bottom-24 -left-24 -z-10
            h-80 w-80 rounded-full
            bg-[#16877C]/20 blur-3xl
          "
        />

        {/* Hero content */}
        <div className="relative z-10 max-w-xl">
          <div
            className="
              inline-flex items-center gap-2
              rounded-full border border-white/15
              bg-white/5 px-3 py-2
            "
          >
            <span className="h-2 w-2 rounded-full bg-[#C8E5D5]" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8E5D5]">
              Evidence-driven shopping
            </span>
          </div>

          <h1
            className="
              mt-6 text-4xl font-bold
              leading-[1.08] tracking-[-0.045em]
              sm:text-5xl xl:text-6xl
            "
          >
            Beyond the hype.

            <span className="mt-1 block text-[#C8E5D5]">
              Discover the truth.
            </span>
          </h1>

          <p
            className="
              mt-5 max-w-md text-sm
              leading-relaxed text-white/70
              sm:text-base
            "
          >
            Discover electronic products, understand
            the evidence behind claims, and make
            informed purchase decisions.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate("DISCOVER")}
              className="
                inline-flex items-center gap-3
                rounded-xl bg-[#C8E5D5]
                px-5 py-3.5 text-sm font-bold
                text-[#142F32]
                transition-all duration-200
                hover:bg-white
                active:scale-[0.98]
                motion-reduce:transform-none
              "
            >
              Explore products

              <ArrowIcon />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("COMPARE")}
              className="
                rounded-xl border border-white/20
                bg-white/5 px-5 py-3.5
                text-sm font-semibold text-white
                transition-colors
                hover:bg-white/10
              "
            >
              Compare products
            </button>
          </div>
        </div>

        {/* Abstract intelligence visual */}
        <div
          className="
            relative mt-8 flex min-h-[180px]
            items-center justify-center
            sm:justify-end
          "
        >
          <IntelligenceVisual />
        </div>

        <p className="relative z-10 mt-3 text-[11px] text-white/60">
          Discover first. Verify before deciding.
        </p>
      </article>

      {/* Evidence tile */}
      <article
        className="
          group flex min-h-[230px]
          flex-col justify-between
          rounded-[28px] bg-[#C8E5D5]
          p-6 text-[#142F32]
          lg:col-span-4
        "
      >
        <div
          className="
            flex h-12 w-12 items-center
            justify-center rounded-2xl
            bg-[#142F32]/10
          "
        >
          <ShieldIcon />
        </div>

        <div className="mt-6">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#142F32]/70">
            Evidence engine
          </p>

          <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight">
            Evidence over opinions.
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#142F32]/75">
            Understand supporting sources,
            conflicting claims and missing evidence.
          </p>

          <button
            type="button"
            onClick={() => onNavigate("COMPARE")}
            className="
              mt-4 inline-flex items-center gap-2
              text-sm font-bold
              transition-all hover:gap-3
            "
          >
            Explore comparison

            <ArrowIcon />
          </button>
        </div>
      </article>

      {/* AI tile */}
      <article
        className="
          group flex min-h-[230px]
          flex-col justify-between
          rounded-[28px] bg-[#DCE5EA]
          p-6 text-[#142F32]
          lg:col-span-4
        "
      >
        <div
          className="
            flex h-12 w-12 items-center
            justify-center rounded-2xl
            bg-[#142F32]/10
          "
        >
          <SparkleIcon />
        </div>

        <div className="mt-6">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#142F32]/70">
            AI intelligence
          </p>

          <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight">
            Intelligence, simplified.
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#142F32]/75">
            Explore AI-assisted explanations
            grounded in available product evidence.
          </p>

          <button
            type="button"
            onClick={() => onNavigate("AI")}
            className="
              mt-4 inline-flex items-center gap-2
              text-sm font-bold
              transition-all hover:gap-3
            "
          >
            Open AI Studio

            <ArrowIcon />
          </button>
        </div>
      </article>
    </section>
  );
}

function IntelligenceVisual() {
  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none relative
        h-[180px] w-full max-w-[340px]
        select-none
      "
      style={{ perspective: "1000px" }}
    >
      {/* Background decorative card */}
      <div
        className="
          absolute inset-x-6 bottom-5 top-4
          rounded-2xl border border-white/10
          bg-white/5
        "
        style={{
          transform: "rotate(-9deg) translateX(-12px)",
        }}
      />

      {/* Main glass card */}
      <div
        className="
          absolute inset-x-3 bottom-4 top-1
          rounded-2xl border border-white/20
          bg-[#23484C]/90 p-5
          shadow-2xl backdrop-blur-md
        "
        style={{
          transform: "rotateY(-12deg) rotateZ(-5deg)",
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#C8E5D5]">
              Intelligence layer
            </p>

            <p className="mt-1 text-sm font-bold text-white">
              Product analysis
            </p>
          </div>

          <div className="rounded-lg bg-[#C8E5D5]/10 p-2 text-[#C8E5D5]">
            <ShieldIcon />
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {[
            { label: "Product identity", width: "85%" },
            { label: "Source evidence", width: "65%" },
            { label: "Price transparency", width: "75%" },
          ].map((item) => (
            <div key={item.label}>
              <p className="mb-1 text-[9px] text-white/70">
                {item.label}
              </p>

              <div className="h-1.5 rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#C8E5D5]/80"
                  style={{ width: item.width }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating decorative card */}
      <div
        className="
          absolute -bottom-1 right-0
          rounded-xl border border-white/30
          bg-[#DCE5EA] px-4 py-3
          text-[#142F32] shadow-xl
        "
        style={{
          transform: "rotate(6deg)",
        }}
      >
        <div className="flex items-center gap-2">
          <SparkleIcon />

          <div>
            <p className="text-[9px] font-semibold uppercase tracking-wider">
              Evidence first
            </p>

            <p className="text-xs font-bold">
              Beyond ratings
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="17"
      height="17"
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
  );
}

function ShieldIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 22 7-4V5l-7-3-7 3v13l7 4Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
      <path d="M20 2v4M18 4h4" />
    </svg>
  );
}