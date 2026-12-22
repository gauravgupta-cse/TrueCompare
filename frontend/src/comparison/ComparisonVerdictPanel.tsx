import {
  COMPARISON_PRIORITIES,
  createUnevaluatedVerdict,
  getComparisonCompatibility,
} from "./comparison.types";

import type {
  ComparisonSelection,
  ComparisonPriority,
  ComparisonVerdict,
} from "./comparison.types";

// ----------------------------------------
// Component props
// ----------------------------------------

interface ComparisonVerdictPanelProps {
  selection: ComparisonSelection;
  priority: ComparisonPriority;
  verdict?: ComparisonVerdict;
}

// ----------------------------------------
// Conservative fallback verdict
// ----------------------------------------

export function buildFallbackVerdict(
  selection: ComparisonSelection
): ComparisonVerdict {
  const { left, right } = selection;

  if (!left || !right) {
    return {
      ...createUnevaluatedVerdict(),
      summary:
        "Select two products to begin evaluation.",
    };
  }

  const compatibility =
    getComparisonCompatibility(selection);

  if (compatibility === "INCOMPATIBLE") {
    return {
      ...createUnevaluatedVerdict(),
      summary:
        "The selected products cannot be evaluated together.",
      limitations: [
        "Products must have compatible categories and data origins.",
        "The same product cannot be compared against itself.",
      ],
    };
  }

  if (left.isSample || right.isSample) {
    return {
      ...createUnevaluatedVerdict(),
      summary:
        "Sample data cannot establish a real-world winner.",
      limitations: [
        "Sample information is intended for demonstration.",
        "Real product evidence is required for recommendations.",
      ],
    };
  }

  if (compatibility === "UNKNOWN") {
    return {
      ...createUnevaluatedVerdict(),
      summary:
        "Product category compatibility is unconfirmed.",
      limitations: [
        "Product categories must be established.",
        "Specification comparability must be evaluated.",
      ],
    };
  }

  return {
    status: "INSUFFICIENT_EVIDENCE",
    winner: null,
    leftScore: null,
    rightScore: null,
    summary:
      "A reliable winner cannot be established from the available information.",
    reasons: [],
    limitations: [
      "Independent product evidence is required.",
      "Comparable performance measurements are required.",
      "A validated scoring evaluation must be completed.",
    ],
  };
}

// ----------------------------------------
// Validate score format
// ----------------------------------------

function isValidScore(
  score: number | null
): score is number {
  return (
    typeof score === "number" &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  );
}

// ----------------------------------------
// Validate verdict consistency
// ----------------------------------------

function isConsistentVerdict(
  verdict: ComparisonVerdict
): boolean {
  if (verdict.status !== "EVALUATED") {
    return false;
  }

  if (
    !isValidScore(verdict.leftScore) ||
    !isValidScore(verdict.rightScore)
  ) {
    return false;
  }

  if (!verdict.summary.trim()) {
    return false;
  }

  if (
    !verdict.reasons.some(
      (reason) => reason.trim().length > 0
    )
  ) {
    return false;
  }

  switch (verdict.winner) {
    case "LEFT":
      return verdict.leftScore >
        verdict.rightScore;

    case "RIGHT":
      return verdict.rightScore >
        verdict.leftScore;

    case "TIE":
      return verdict.leftScore ===
        verdict.rightScore;

    default:
      return false;
  }
}

// ----------------------------------------
// Main verdict component
// ----------------------------------------

export default function ComparisonVerdictPanel({
  selection,
  priority,
  verdict,
}: ComparisonVerdictPanelProps) {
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
    verdict &&
    isConsistentVerdict(verdict)
  );

  const safeVerdict =
    evaluated && verdict
      ? verdict
      : buildFallbackVerdict(selection);

  const priorityLabel =
    COMPARISON_PRIORITIES.find(
      (item) => item.id === priority
    )?.label ?? "Everyday use";

  const winnerName =
    safeVerdict.winner === "LEFT"
      ? left?.title
      : safeVerdict.winner === "RIGHT"
        ? right?.title
        : null;

  const heading = evaluated
    ? safeVerdict.winner === "TIE"
      ? "Balanced result"
      : "Recommended product"
    : safeVerdict.status ===
        "INSUFFICIENT_EVIDENCE"
      ? "Insufficient evidence"
      : "Verdict not available";

  return (
    <section
      aria-label="Evidence-based comparison verdict"
      className="
        min-w-0 overflow-hidden
        rounded-[26px] bg-[#142F32]
        p-5 text-white sm:p-6
      "
    >
      {/* Verdict heading */}
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-2xl bg-[#23484C]
            text-[#C8E5D5]
          "
        >
          <ShieldIcon />
        </div>

        <div className="min-w-0">
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.15em] text-[#C8E5D5]
            "
          >
            Evidence-based intelligence
          </p>

          <h2
            className="
              mt-2 text-2xl font-bold
              tracking-tight text-white
            "
          >
            {heading}
          </h2>
        </div>
      </div>

      {/* Winner identity */}
      {evaluated && winnerName && (
        <div
          className="
            mt-5 rounded-2xl
            bg-[#C8E5D5] p-4
            text-[#142F32]
          "
        >
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-wider
            "
          >
            Recommended for your priority
          </p>

          <h3
            className="
              mt-2 break-words
              text-lg font-bold
            "
          >
            {winnerName}
          </h3>
        </div>
      )}

      {/* Verdict explanation */}
      <p
        className="
          mt-4 text-sm leading-relaxed
          text-[#DCE5EA]
        "
      >
        {safeVerdict.summary}
      </p>

      {/* Product scores */}
      <div
        className="
          mt-5 grid grid-cols-2 gap-3
        "
      >
        <ScoreCard
          label="Product A"
          productName={left?.title}
          score={
            evaluated
              ? safeVerdict.leftScore
              : null
          }
          winner={
            evaluated &&
            safeVerdict.winner === "LEFT"
          }
        />

        <ScoreCard
          label="Product B"
          productName={right?.title}
          score={
            evaluated
              ? safeVerdict.rightScore
              : null
          }
          winner={
            evaluated &&
            safeVerdict.winner === "RIGHT"
          }
        />
      </div>

      {/* Selected priority */}
      <div
        className="
          mt-5 flex items-center gap-3
          border-y border-white/15 py-4
        "
      >
        <div
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-xl bg-[#23484C]
            text-[#C8E5D5]
          "
        >
          <PriorityIcon />
        </div>

        <div>
          <p
            className="
              text-[10px] text-[#DCE5EA]
            "
          >
            Selected priority
          </p>

          <p
            className="
              mt-1 text-sm font-bold
              text-[#C8E5D5]
            "
          >
            {priorityLabel}
          </p>
        </div>
      </div>

      {/* Evidence-based reasons */}
      {evaluated &&
        safeVerdict.reasons.length > 0 && (
          <div className="mt-5">
            <h3
              className="
                text-xs font-bold
                text-[#C8E5D5]
              "
            >
              Why this recommendation?
            </h3>

            <ul className="mt-3 space-y-3">
              {safeVerdict.reasons
                .filter((reason) => reason.trim())
                .map((reason, index) => (
                  <li
                    key={index}
                    className="
                      flex items-start gap-2
                      text-xs leading-relaxed
                      text-[#DCE5EA]
                    "
                  >
                    <CheckIcon />

                    <span>{reason}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}

      {/* Limitations */}
      {safeVerdict.limitations.length > 0 && (
        <div className="mt-5">
          <h3
            className="
              text-xs font-bold
              text-[#C8E5D5]
            "
          >
            {evaluated
              ? "Evaluation limitations"
              : "What is missing?"}
          </h3>

          <ul className="mt-3 space-y-3">
            {safeVerdict.limitations.map(
              (limitation, index) => (
                <li
                  key={index}
                  className="
                    flex items-start gap-2
                    text-xs leading-relaxed
                    text-[#DCE5EA]
                  "
                >
                  <InfoIcon />

                  <span>{limitation}</span>
                </li>
              )
            )}
          </ul>
        </div>
      )}

      {/* Transparency notice */}
      <div
        className="
          mt-6 rounded-2xl
          border border-white/10
          bg-[#23484C] p-4
        "
      >
        <p
          className="
            text-xs font-bold
            text-[#C8E5D5]
          "
        >
          Evidence first.
          Recommendations second.
        </p>

        <p
          className="
            mt-2 text-[10px]
            leading-relaxed text-[#DCE5EA]
          "
        >
          Missing information is not treated
          as poor performance. Reported prices,
          brand popularity and larger
          specification values alone do not
          establish a reliable winner.
        </p>
      </div>
    </section>
  );
}

// ----------------------------------------
// Product score card
// ----------------------------------------

interface ScoreCardProps {
  label: string;
  productName?: string;
  score: number | null;
  winner: boolean;
}

function ScoreCard({
  label,
  productName,
  score,
  winner,
}: ScoreCardProps) {
  const available = isValidScore(score);

  return (
    <article
      className={`
        min-w-0 rounded-2xl
        border p-4
        ${
          winner
            ? "border-[#C8E5D5] bg-[#2C5355]"
            : "border-white/10 bg-[#23484C]"
        }
      `}
    >
      <p
        className="
          text-[10px] font-bold uppercase
          tracking-wider text-[#DCE5EA]
        "
      >
        {label}
      </p>

      <p
        title={productName}
        className="
          mt-2 line-clamp-2 break-words
          text-xs font-semibold text-white
        "
      >
        {productName ?? "Not selected"}
      </p>

      <div
        className="
          mt-4 flex flex-wrap
          items-baseline gap-1
        "
      >
        <span
          className="
            text-3xl font-bold
            tracking-tight text-white
            tabular-nums
          "
        >
          {available
            ? Number(score.toFixed(2))
            : "—"}
        </span>

        <span
          className="
            text-xs text-[#DCE5EA]
          "
        >
          / 100
        </span>
      </div>

      {/* Never represent missing scores as zero */}
      {available ? (
        <div
          role="progressbar"
          aria-label={`${label} evaluation score`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          className="
            mt-4 h-2 overflow-hidden
            rounded-full bg-white/10
          "
        >
          <div
            className="
              h-full rounded-full
              bg-[#C8E5D5]
              transition-[width]
              duration-300
              motion-reduce:transition-none
            "
            style={{
              width: `${score}%`,
            }}
          />
        </div>
      ) : (
        <p
          className="
            mt-3 text-[10px]
            text-[#DCE5EA]
          "
        >
          Score unavailable
        </p>
      )}

      {winner && (
        <span
          className="
            mt-3 inline-block rounded-md
            bg-[#C8E5D5] px-2 py-1
            text-[9px] font-bold
            text-[#142F32]
          "
        >
          Recommended
        </span>
      )}
    </article>
  );
}

// ----------------------------------------
// Custom SVG icons
// ----------------------------------------

function ShieldIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" />

      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function PriorityIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 17h16" />

      <circle
        cx="9"
        cy="7"
        r="2"
        fill="#23484C"
      />

      <circle
        cx="15"
        cy="17"
        r="2"
        fill="#23484C"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="
        mt-0.5 shrink-0
        text-[#C8E5D5]
      "
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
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
        text-[#C8E5D5]
      "
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />

      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}