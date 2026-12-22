import {
  createUnevaluatedBiasAnalysis,
  getComparisonCompatibility,
} from "./comparison.types";

import type {
  ComparisonSelection,
  ComparisonBiasAnalysis,
} from "./comparison.types";

// ----------------------------------------
// Component props
// ----------------------------------------

interface ComparisonBiasPanelProps {
  selection: ComparisonSelection;
  analysis?: ComparisonBiasAnalysis;
}

// ----------------------------------------
// Status configuration
// ----------------------------------------

const STATUS_CONFIG = {
  NOT_EVALUATED: {
    label: "Not evaluated",
    style: "bg-[#E9EDE8] text-[#687674]",
  },

  INSUFFICIENT_EVIDENCE: {
    label: "Insufficient evidence",
    style: "bg-[#F5E8CE] text-[#85632B]",
  },

  EVALUATED: {
    label: "Evaluated",
    style: "bg-[#C8E5D5] text-[#142F32]",
  },
};

// ----------------------------------------
// Conservative fallback analysis
// ----------------------------------------

export function buildFallbackBiasAnalysis(
  selection: ComparisonSelection
): ComparisonBiasAnalysis {
  const { left, right } = selection;

  if (!left || !right) {
    return {
      ...createUnevaluatedBiasAnalysis(),

      summary:
        "Select two products to begin source analysis.",
    };
  }

  const compatibility =
    getComparisonCompatibility(selection);

  if (compatibility === "INCOMPATIBLE") {
    return {
      ...createUnevaluatedBiasAnalysis(),

      summary:
        "The selected products cannot be evaluated together.",

      sourceLimitations: [
        "Compatible products are required.",
        "Sample and live information must remain separate.",
      ],
    };
  }

  if (left.isSample || right.isSample) {
    return {
      ...createUnevaluatedBiasAnalysis(),

      summary:
        "Sample information cannot establish real-world source bias.",

      sourceLimitations: [
        "Sample sources are intended for demonstration.",
        "Real source relationships and disclosures are required.",
      ],
    };
  }

  if (compatibility === "UNKNOWN") {
    return {
      ...createUnevaluatedBiasAnalysis(),

      summary:
        "Product category compatibility is unconfirmed.",

      sourceLimitations: [
        "Comparable product identities must be established.",
        "Source independence has not been evaluated.",
      ],
    };
  }

  return {
    status: "INSUFFICIENT_EVIDENCE",

    summary:
      "Source independence and sponsorship influence cannot yet be established.",

    sponsorshipDisclosures: [],

    sourceLimitations: [
      "Independent source relationships are not established.",
      "Sponsorship information is unavailable or incomplete.",
      "A controlled scoring comparison has not been completed.",
    ],

    scoreImpact: null,
  };
}

// ----------------------------------------
// Validate score impact
// ----------------------------------------

function isValidScoreImpact(
  value: number | null
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -100 &&
    value <= 100
  );
}

// ----------------------------------------
// Validate supplied analysis
// ----------------------------------------

function isConsistentAnalysis(
  analysis: ComparisonBiasAnalysis
): boolean {
  if (analysis.status !== "EVALUATED") {
    return false;
  }

  if (!analysis.summary.trim()) {
    return false;
  }

  if (
    analysis.scoreImpact !== null &&
    !isValidScoreImpact(analysis.scoreImpact)
  ) {
    return false;
  }

  return true;
}

// ----------------------------------------
// Main bias intelligence panel
// ----------------------------------------

export default function ComparisonBiasPanel({
  selection,
  analysis,
}: ComparisonBiasPanelProps) {
  const { left, right } = selection;

  const compatibility =
    getComparisonCompatibility(selection);

  const canEvaluate = Boolean(
    left &&
    right &&
    !left.isSample &&
    !right.isSample &&
    left.origin === "VALIDATED_CATALOG" &&
    right.origin === "VALIDATED_CATALOG" &&
    compatibility === "COMPATIBLE"
  );

  const evaluated = Boolean(
    canEvaluate &&
    analysis &&
    isConsistentAnalysis(analysis)
  );

  const safeAnalysis =
    evaluated && analysis
      ? analysis
      : buildFallbackBiasAnalysis(selection);

  const status =
    STATUS_CONFIG[safeAnalysis.status];

  const disclosures =
    safeAnalysis.sponsorshipDisclosures.filter(
      (item) => item.trim().length > 0
    );

  const limitations =
    safeAnalysis.sourceLimitations.filter(
      (item) => item.trim().length > 0
    );

  const scoreImpact =
    evaluated &&
    isValidScoreImpact(safeAnalysis.scoreImpact)
      ? safeAnalysis.scoreImpact
      : null;

  return (
    <section
      aria-label="Bias intelligence"
      className="
        min-w-0 rounded-[24px]
        border border-[#DFE3DD]
        bg-white p-4 sm:p-5
      "
    >
      {/* Section heading */}
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-2xl bg-[#DCE5EA]
            text-[#142F32]
          "
        >
          <ScaleIcon />
        </div>

        <div className="min-w-0">
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.15em] text-[#687674]
            "
          >
            Trust and transparency
          </p>

          <h2
            className="
              mt-1 text-xl font-bold
              tracking-tight text-[#142F32]
            "
          >
            Bias Intelligence
          </h2>

          <p
            className="
              mt-1 text-xs leading-relaxed
              text-[#687674]
            "
          >
            Understand source limitations
            and potential influences.
          </p>
        </div>
      </div>

      {/* Analysis summary */}
      <div
        className="
          mt-5 rounded-2xl
          border border-[#DFE3DD]
          bg-[#F5F4EF] p-4
        "
      >
        <span
          className={`
            inline-block rounded-md
            px-2 py-1 text-[10px]
            font-bold ${status.style}
          `}
        >
          {status.label}
        </span>

        <h3
          className="
            mt-3 text-sm font-bold
            leading-relaxed text-[#142F32]
          "
        >
          {evaluated
            ? "Source analysis available"
            : "Source independence unconfirmed"}
        </h3>

        <p
          className="
            mt-2 text-xs leading-relaxed
            text-[#687674]
          "
        >
          {safeAnalysis.summary}
        </p>
      </div>

      {/* Intelligence metrics */}
      <div className="mt-4 space-y-3">
        <MetricCard
          icon="SOURCE"
          label="Source independence"
          value={
            evaluated
              ? "Analysis available"
              : "Not established"
          }
          description="
            Independent sources must be
            distinguished from repeated or
            related claims.
          "
        />

        <MetricCard
          icon="SPONSORSHIP"
          label="Sponsorship disclosures"
          value={
            disclosures.length > 0
              ? `${disclosures.length} recorded disclosures`
              : "Unknown"
          }
          description="
            Missing sponsorship information
            does not establish that a source
            is sponsored or independent.
          "
        />

        <MetricCard
          icon="IMPACT"
          label="Bias-adjusted score impact"
          value={
            scoreImpact === null
              ? "Not calculated"
              : `${
                  scoreImpact > 0 ? "+" : ""
                }${Number(
                  scoreImpact.toFixed(2)
                )} points`
          }
          description="
            A score change after source
            exclusions is a sensitivity
            measurement, not proof of bias.
          "
        />
      </div>

      {/* Sponsorship disclosures */}
      {disclosures.length > 0 && (
        <div
          className="
            mt-5 rounded-2xl
            border border-[#DFE3DD] p-4
          "
        >
          <h3
            className="
              text-xs font-bold
              text-[#142F32]
            "
          >
            Recorded sponsorship disclosures
          </h3>

          <ul className="mt-3 space-y-3">
            {disclosures.map((item, index) => (
              <li
                key={index}
                className="
                  flex items-start gap-2
                  text-xs leading-relaxed
                  text-[#687674]
                "
              >
                <InfoIcon />

                <span className="break-words">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Source limitations */}
      {limitations.length > 0 && (
        <div className="mt-5">
          <h3
            className="
              text-xs font-bold
              text-[#142F32]
            "
          >
            Current limitations
          </h3>

          <ul className="mt-3 space-y-3">
            {limitations.map((item, index) => (
              <li
                key={index}
                className="
                  flex items-start gap-2
                  text-[11px] leading-relaxed
                  text-[#687674]
                "
              >
                <InfoIcon />

                <span className="break-words">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Expandable methodology */}
      <details
        className="
          mt-5 rounded-2xl
          border border-[#DFE3DD]
          bg-[#F5F4EF] p-4
        "
      >
        <summary
          className="
            cursor-pointer text-xs
            font-bold text-[#142F32]
            focus-visible:outline-2
            focus-visible:outline-[#142F32]
          "
        >
          How bias intelligence works
        </summary>

        <div
          className="
            mt-4 space-y-4
            border-t border-[#DFE3DD] pt-4
          "
        >
          <MethodStep
            number="01"
            title="Identify source relationships"
            description="
              Determine whether evidence
              originates from independent
              sources or related publications.
            "
          />

          <MethodStep
            number="02"
            title="Examine sponsorship disclosures"
            description="
              Separate disclosed sponsorship
              from unknown sponsorship status.
              Avoid unsupported assumptions.
            "
          />

          <MethodStep
            number="03"
            title="Recalculate eligible scores"
            description="
              When sufficient evidence exists,
              compare the original evaluation
              with an evaluation excluding
              selected source categories.
            "
          />

          <MethodStep
            number="04"
            title="Explain score sensitivity"
            description="
              Report changes and limitations
              without treating score differences
              as proof of dishonest behaviour.
            "
          />

          <p
            className="
              text-[10px] leading-relaxed
              text-[#687674]
            "
          >
            This describes the intended analysis
            methodology. The panel does not
            independently perform these checks.
          </p>
        </div>
      </details>

      {/* Transparency statement */}
      <div
        className="
          mt-5 rounded-2xl
          bg-[#142F32] p-4
        "
      >
        <p
          className="
            text-xs font-bold
            text-[#C8E5D5]
          "
        >
          Transparency without accusations.
        </p>

        <p
          className="
            mt-2 text-[11px]
            leading-relaxed text-[#DCE5EA]
          "
        >
          TrueCompare does not label a brand,
          reviewer or retailer as biased
          solely because sponsorship
          information is missing or
          reported opinions differ.
        </p>
      </div>
    </section>
  );
}

// ----------------------------------------
// Intelligence metric card
// ----------------------------------------

type MetricIconType =
  | "SOURCE"
  | "SPONSORSHIP"
  | "IMPACT";

interface MetricCardProps {
  icon: MetricIconType;
  label: string;
  value: string;
  description: string;
}

function MetricCard({
  icon,
  label,
  value,
  description,
}: MetricCardProps) {
  return (
    <article
      className="
        flex items-start gap-3
        rounded-2xl border
        border-[#DFE3DD] p-4
      "
    >
      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-[#E9EDE8]
          text-[#142F32]
        "
      >
        <MetricIcon type={icon} />
      </div>

      <div className="min-w-0">
        <p
          className="
            text-[10px] font-semibold
            text-[#687674]
          "
        >
          {label}
        </p>

        <p
          className="
            mt-1 break-words
            text-sm font-bold
            text-[#142F32]
          "
        >
          {value}
        </p>

        <p
          className="
            mt-2 text-[10px]
            leading-relaxed text-[#687674]
          "
        >
          {description}
        </p>
      </div>
    </article>
  );
}

// ----------------------------------------
// Methodology step
// ----------------------------------------

function MethodStep({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="
          flex h-8 w-8 shrink-0
          items-center justify-center
          rounded-lg bg-[#C8E5D5]
          text-[10px] font-bold
          text-[#142F32]
        "
      >
        {number}
      </div>

      <div className="min-w-0">
        <p
          className="
            text-xs font-bold
            text-[#142F32]
          "
        >
          {title}
        </p>

        <p
          className="
            mt-1 text-[11px]
            leading-relaxed text-[#687674]
          "
        >
          {description}
        </p>
      </div>
    </div>
  );
}

// ----------------------------------------
// Custom SVG icons
// ----------------------------------------

function ScaleIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v18M7 21h10M4 7h16" />

      <path d="m5 7-3 7h6L5 7Z" />

      <path d="m19 7-3 7h6l-3-7Z" />
    </svg>
  );
}

function MetricIcon({
  type,
}: {
  type: MetricIconType;
}) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === "SOURCE" && (
        <>
          <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" />

          <path d="m9 12 2 2 4-4" />
        </>
      )}

      {type === "SPONSORSHIP" && (
        <>
          <path d="M3 10v5h4l11 5V5L7 10Z" />

          <path d="m7 15 2 6h3l-2-5" />

          <path d="M21 9v7" />
        </>
      )}

      {type === "IMPACT" && (
        <>
          <path d="M4 3v18h17" />

          <path d="M8 16v-4M13 16V7M18 16v-6" />
        </>
      )}
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className="
        mt-0.5 shrink-0
        text-[#687674]
      "
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />

      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}