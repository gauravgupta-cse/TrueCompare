import type { NavigationView } from "./Navbar";

interface TrustPanelProps {
  onNavigate: (view: NavigationView) => void;
}

const EVIDENCE_LEVELS = [
  {
    label: "Verified",
    description: "Independent supporting sources",
    color: "#C8E5D5",
  },
  {
    label: "Single source",
    description: "Limited supporting evidence",
    color: "#DCE5EA",
  },
  {
    label: "Conflicting",
    description: "Sources disagree",
    color: "#E7BA87",
  },
  {
    label: "Unverified",
    description: "Insufficient supporting evidence",
    color: "#A1ADAD",
  },
];

export default function TrustPanel({
  onNavigate,
}: TrustPanelProps) {
  return (
    <section
      aria-labelledby="trust-heading"
      className="space-y-5"
    >
      {/* Section heading */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#687674]">
          The TrueCompare difference
        </p>

        <h2
          id="trust-heading"
          className="
            mt-2 text-2xl font-bold
            tracking-tight text-[#142F32]
            sm:text-3xl
          "
        >
          Built for better decisions.
        </h2>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#687674]">
          Understand the information behind a recommendation,
          instead of relying only on ratings and marketing.
        </p>
      </div>

      {/* Intelligence Bento grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Evidence engine */}
        <article
          className="
            relative isolate overflow-hidden
            rounded-[28px] bg-[#142F32]
            p-6 text-white sm:p-7
            md:col-span-2
            lg:col-span-6 lg:row-span-2
          "
        >
          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute
              -right-20 -top-20 -z-10
              h-64 w-64 rounded-full
              bg-[#C8E5D5]/10 blur-3xl
            "
          />

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#C8E5D5]">
            <FeatureIcon type="EVIDENCE" />
          </div>

          <p className="mt-5 text-[10px] font-bold uppercase tracking-widest text-[#C8E5D5]">
            Evidence engine
          </p>

          <h3 className="mt-2 text-2xl font-bold tracking-tight">
            Evidence, not just claims.
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Explore how product claims are classified
            according to their available supporting evidence.
          </p>

          {/* Evidence classification legend */}
          <div className="mt-6 space-y-3">
            {EVIDENCE_LEVELS.map((level) => (
              <div
                key={level.label}
                className="
                  flex items-center gap-3
                  rounded-xl border border-white/10
                  bg-white/5 p-3
                "
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: level.color,
                  }}
                />

                <div>
                  <p className="text-xs font-bold text-white">
                    {level.label}
                  </p>

                  <p className="mt-0.5 text-[11px] text-white/65">
                    {level.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("COMPARE")}
            className="
              mt-6 inline-flex items-center gap-2
              rounded-xl bg-[#C8E5D5]
              px-4 py-3 text-sm font-bold
              text-[#142F32]
              transition-colors hover:bg-white
            "
          >
            Explore evidence

            <ArrowIcon />
          </button>
        </article>

        {/* Bias analysis */}
        <article
          className="
            flex flex-col justify-between
            rounded-[28px] bg-[#DCE5EA]
            p-6 text-[#142F32]
            lg:col-span-3
          "
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142F32]/10">
              <FeatureIcon type="BIAS" />
            </div>

            <h3 className="mt-5 text-xl font-bold tracking-tight">
              Bias awareness
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#142F32]/75">
              Explore how brand claims and sponsored
              sources can influence a comparison.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("COMPARE")}
            className="
              mt-5 inline-flex items-center gap-2
              self-start text-xs font-bold
              hover:underline
            "
          >
            Explore analysis

            <ArrowIcon />
          </button>
        </article>

        {/* Price transparency */}
        <article
          className="
            flex flex-col justify-between
            rounded-[28px] bg-[#C8E5D5]
            p-6 text-[#142F32]
            lg:col-span-3
          "
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142F32]/10">
              <FeatureIcon type="PRICE" />
            </div>

            <h3 className="mt-5 text-xl font-bold tracking-tight">
              Price transparency
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#142F32]/75">
              Discover reported shopping prices with
              clear product matching and verification
              limitations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("DISCOVER")}
            className="
              mt-5 inline-flex items-center gap-2
              self-start text-xs font-bold
              hover:underline
            "
          >
            Discover listings

            <ArrowIcon />
          </button>
        </article>

        {/* AI intelligence */}
        <article
          className="
            relative overflow-hidden
            rounded-[28px] border border-[#DFE3DD]
            bg-white p-6 text-[#142F32]
            md:col-span-2 lg:col-span-6
          "
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F5F4EF]">
              <FeatureIcon type="AI" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#687674]">
                Intelligence studio
              </p>

              <h3 className="mt-2 text-xl font-bold tracking-tight">
                Evidence-grounded AI
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#687674]">
                Explore AI-assisted explanations designed
                to use available product evidence, supporting
                citations and explicit uncertainty.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  "Source citations",
                  "Missing information",
                  "Evidence-based answers",
                ].map((feature) => (
                  <span
                    key={feature}
                    className="
                      rounded-full bg-[#F5F4EF]
                      px-3 py-1.5 text-[10px]
                      font-semibold text-[#687674]
                    "
                  >
                    {feature}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate("AI")}
                className="
                  mt-5 inline-flex items-center gap-2
                  rounded-xl bg-[#142F32]
                  px-4 py-3 text-xs font-bold
                  text-white transition-colors
                  hover:bg-[#23484C]
                "
              >
                Open AI Studio

                <ArrowIcon />
              </button>
            </div>
          </div>
        </article>
      </div>

      {/* Transparency statement */}
      <div
        className="
          flex items-start gap-3 rounded-2xl
          border border-[#DFE3DD]
          bg-[#F5F4EF] p-4
        "
      >
        <div className="shrink-0 text-[#687674]">
          <FeatureIcon type="EVIDENCE" />
        </div>

        <p className="text-xs leading-relaxed text-[#687674]">
          TrueCompare distinguishes available evidence
          from unverified shopping information.
          Product coverage and evidence availability
          may vary. AI-generated explanations can
          contain errors.
        </p>
      </div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="15"
      height="15"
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

type IconType =
  | "EVIDENCE"
  | "BIAS"
  | "PRICE"
  | "AI";

function FeatureIcon({
  type,
}: {
  type: IconType;
}) {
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
      {type === "EVIDENCE" && (
        <>
          <path d="m12 22 7-4V5l-7-3-7 3v13l7 4Z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}

      {type === "BIAS" && (
        <>
          <path d="M12 3v18M6 21h12M3 7h18" />
          <path d="m6 7-4 8h8L6 7ZM18 7l-4 8h8l-4-8Z" />
        </>
      )}

      {type === "PRICE" && (
        <>
          <path d="M20 13 11 22 2 13V3h10l8 10Z" />
          <circle cx="7" cy="8" r="1.5" />
        </>
      )}

      {type === "AI" && (
        <>
          <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
          <path d="M20 2v4M18 4h4" />
        </>
      )}
    </svg>
  );
}