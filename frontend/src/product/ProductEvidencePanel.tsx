import type {
  ProductDetails,
  ProductEvidence,
  ProductEvidenceTier,
} from "./product.types";

interface ProductEvidencePanelProps {
  product: ProductDetails;
}

const EVIDENCE_TIERS: Record<
  ProductEvidenceTier,
  {
    label: string;
    description: string;
    dot: string;
    style: string;
  }
> = {
  VERIFIED: {
    label: "Verified",
    description: "Independent supporting evidence",
    dot: "bg-[#38785C]",
    style: "bg-[#C8E5D5] text-[#142F32]",
  },
  SINGLE_SOURCE: {
    label: "Single source",
    description: "Limited supporting evidence",
    dot: "bg-[#668497]",
    style: "bg-[#DCE5EA] text-[#142F32]",
  },
  CONFLICTING: {
    label: "Conflicting",
    description: "Available sources disagree",
    dot: "bg-[#C76D46]",
    style: "bg-[#F7DDD2] text-[#9A4427]",
  },
  UNVERIFIED: {
    label: "Unverified",
    description: "Insufficient supporting evidence",
    dot: "bg-[#C49759]",
    style: "bg-[#F5E8CE] text-[#85632B]",
  },
};

const TIER_ORDER: ProductEvidenceTier[] = [
  "VERIFIED",
  "SINGLE_SOURCE",
  "CONFLICTING",
  "UNVERIFIED",
];

function safeSourceUrl(
  url: string | null
): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password
    )
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function formatDate(
  value: string | null
): string {
  if (!value) {
    return "Retrieval time unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Retrieval time unavailable";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ProductEvidencePanel({
  product,
}: ProductEvidencePanelProps) {
  const specificationMap = new Map(
    product.specifications.map((item) => [
      item.id,
      item,
    ])
  );

  // Exclude sample records from real evidence counts.
  const realEvidence = product.isSample
    ? []
    : product.evidence.filter(
        (item) => !item.isSample
      );

  // Display only records linked to known specifications.
  const linkedEvidence = realEvidence.filter(
    (item) =>
      specificationMap.has(item.specificationId) &&
      item.sourceName.trim() !== "" &&
      item.exactQuote.trim() !== ""
  );

  const linkedSpecificationIds = new Set(
    linkedEvidence.map(
      (item) => item.specificationId
    )
  );

  const tierCounts: Record<
    ProductEvidenceTier,
    number
  > = {
    VERIFIED: 0,
    SINGLE_SOURCE: 0,
    CONFLICTING: 0,
    UNVERIFIED: 0,
  };

  for (const specification of product.specifications) {
    const tier =
      product.isSample ||
      !linkedSpecificationIds.has(specification.id)
        ? "UNVERIFIED"
        : specification.evidenceTier;

    tierCounts[tier] += 1;
  }

  const verifiedCount = tierCounts.VERIFIED;

  const coverage =
    product.specifications.length > 0
      ? Math.round(
          (verifiedCount /
            product.specifications.length) *
            100
        )
      : null;

  const excludedCount =
    product.evidence.length -
    linkedEvidence.length;

  const warnings = [
    ...new Set(product.warnings),
  ];

  const overviewTitle = product.isSample
    ? "Sample evidence only"
    : linkedEvidence.length === 0
      ? "Insufficient evidence"
      : tierCounts.CONFLICTING > 0
        ? "Conflicting evidence present"
        : verifiedCount > 0
          ? "Verified specifications available"
          : "Verification incomplete";

  return (
    <section
      aria-label="Product evidence and verification"
      className="min-w-0 space-y-5"
    >
      {/* Section heading */}
      <div>
        <p
          className="
            text-[10px] font-bold uppercase
            tracking-[0.18em] text-[#687674]
          "
        >
          TrueCompare intelligence
        </p>

        <h2
          className="
            mt-1 text-2xl font-bold
            tracking-tight text-[#142F32]
          "
        >
          Evidence & Verification
        </h2>

        <p className="mt-2 text-xs text-[#687674]">
          Understand the supporting information
          behind product specifications.
        </p>
      </div>

      {/* Verification overview */}
      <div
        className="
          relative isolate overflow-hidden
          rounded-[26px] bg-[#142F32]
          p-5 text-white sm:p-7
        "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-16 -top-16 -z-10
            h-56 w-56 rounded-full
            bg-[#C8E5D5]/10 blur-3xl
          "
        />

        <div className="flex items-center gap-3">
          <div
            className="
              flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-white/10 text-[#C8E5D5]
            "
          >
            <ShieldIcon />
          </div>

          <p
            className="
              text-xs font-semibold
              text-[#C8E5D5]
            "
          >
            Verification overview
          </p>
        </div>

        <h3
          className="
            mt-4 text-2xl font-bold
            tracking-tight
          "
        >
          {overviewTitle}
        </h3>

        <p
          className="
            mt-2 max-w-xl text-xs
            leading-relaxed text-white/65
          "
        >
          Evidence status describes the available
          support for product information.
          It does not guarantee product quality,
          authenticity or seller reliability.
        </p>

        {/* Evidence statistics */}
        <div
          className="
            mt-5 grid grid-cols-2 gap-3
            border-t border-white/10 pt-5
            sm:grid-cols-3
          "
        >
          <OverviewStat
            label="Verified specifications"
            value={String(verifiedCount)}
          />

          <OverviewStat
            label="Evidence records"
            value={String(linkedEvidence.length)}
          />

          <OverviewStat
            label="Verified field coverage"
            value={
              coverage === null
                ? "N/A"
                : `${coverage}%`
            }
          />
        </div>

        {/* Coverage meter */}
        {coverage !== null && (
          <div className="mt-5">
            <div
              role="meter"
              aria-label="Verified field coverage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={coverage}
              className="
                h-1.5 overflow-hidden
                rounded-full bg-white/15
              "
            >
              <div
                style={{
                  width: `${coverage}%`,
                }}
                className="
                  h-full rounded-full
                  bg-[#C8E5D5]
                "
              />
            </div>

            <p
              className="
                mt-2 text-[10px]
                leading-relaxed text-white/55
              "
            >
              Coverage applies only to available
              specification fields, not every
              possible product specification.
            </p>
          </div>
        )}
      </div>

      {/* Evidence classification */}
      <div
        className="
          rounded-[22px] border
          border-[#DFE3DD] bg-white p-5
        "
      >
        <h3
          className="
            text-sm font-bold
            text-[#142F32]
          "
        >
          Evidence classification
        </h3>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {TIER_ORDER.map((tier) => {
            const config = EVIDENCE_TIERS[tier];

            return (
              <div
                key={tier}
                className="
                  flex items-center gap-3
                  rounded-xl bg-[#F5F4EF] p-3
                "
              >
                <span
                  aria-hidden="true"
                  className={`
                    h-2.5 w-2.5 shrink-0
                    rounded-full ${config.dot}
                  `}
                />

                <div className="min-w-0 flex-1">
                  <p
                    className="
                      text-xs font-bold
                      text-[#142F32]
                    "
                  >
                    {config.label}
                  </p>

                  <p
                    className="
                      mt-1 text-[10px]
                      leading-relaxed
                      text-[#687674]
                    "
                  >
                    {config.description}
                  </p>
                </div>

                <span
                  className="
                    text-lg font-bold
                    text-[#142F32]
                    tabular-nums
                  "
                >
                  {tierCounts[tier]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Evidence records */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#142F32]">
            Supporting evidence
          </h3>

          <span className="text-[11px] text-[#687674]">
            {linkedEvidence.length} records
          </span>
        </div>

        {linkedEvidence.length > 0 ? (
          linkedEvidence.map((evidence) => (
            <EvidenceCard
              key={evidence.id}
              evidence={evidence}
              specificationLabel={
                specificationMap.get(
                  evidence.specificationId
                )?.label ?? "Unknown specification"
              }
            />
          ))
        ) : (
          <div
            className="
              flex flex-col items-center
              rounded-[24px] border
              border-dashed border-[#DFE3DD]
              bg-white p-8 text-center
            "
          >
            <div
              className="
                flex h-16 w-16 items-center
                justify-center rounded-2xl
                bg-[#E9EDE8] text-[#687674]
              "
            >
              <EvidenceIcon />
            </div>

            <h4
              className="
                mt-4 text-sm font-bold
                text-[#142F32]
              "
            >
              No independent evidence available
            </h4>

            <p
              className="
                mt-2 max-w-md text-xs
                leading-relaxed text-[#687674]
              "
            >
              Available shopping information
              does not provide sufficient
              independent supporting evidence.
              Missing evidence does not mean
              a product claim is false.
            </p>
          </div>
        )}

        {excludedCount > 0 && (
          <p className="text-[11px] text-[#687674]">
            {excludedCount} sample, incomplete or
            unlinked evidence records excluded
            from this overview.
          </p>
        )}
      </div>

      {/* Known limitations */}
      {warnings.length > 0 && (
        <details
          className="
            rounded-2xl border
            border-[#E8D6AF]
            bg-[#F5E8CE] p-4
          "
        >
          <summary
            className="
              cursor-pointer text-xs
              font-bold text-[#85632B]
            "
          >
            Data limitations ({warnings.length})
          </summary>

          <ul
            className="
              mt-3 list-disc space-y-2
              pl-4 text-[11px]
              leading-relaxed text-[#85632B]
            "
          >
            {warnings.map((warning) => (
              <li
                key={warning}
                className="break-words"
              >
                {warning}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Methodology note */}
      <div
        className="
          rounded-2xl border
          border-[#DFE3DD]
          bg-[#E9EDE8] p-4
        "
      >
        <p className="text-xs font-bold text-[#142F32]">
          How verification works
        </p>

        <p
          className="
            mt-2 text-[11px] leading-relaxed
            text-[#687674]
          "
        >
          TrueCompare aims to classify claims
          using source independence, supporting
          quotations and agreement between sources.
          This panel displays supplied evidence
          classifications; it does not independently
          validate or retrieve evidence.
        </p>
      </div>
    </section>
  );
}

function OverviewStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      className="
        min-w-0 rounded-xl
        bg-white/5 p-3
      "
    >
      <p
        className="
          text-2xl font-bold
          tracking-tight text-white
          tabular-nums
        "
      >
        {value}
      </p>

      <p
        className="
          mt-1 text-[10px]
          leading-relaxed text-white/60
        "
      >
        {label}
      </p>
    </div>
  );
}

function EvidenceCard({
  evidence,
  specificationLabel,
}: {
  evidence: ProductEvidence;
  specificationLabel: string;
}) {
  const tier = EVIDENCE_TIERS[evidence.tier];

  const sourceUrl = safeSourceUrl(
    evidence.sourceUrl
  );

  return (
    <article
      className="
        min-w-0 rounded-[22px]
        border border-[#DFE3DD]
        bg-white p-5
      "
    >
      {/* Source identity */}
      <div
        className="
          flex flex-wrap items-start
          justify-between gap-3
        "
      >
        <div className="min-w-0">
          <p
            className="
              break-words text-[10px]
              font-semibold uppercase
              tracking-wider text-[#687674]
            "
          >
            {specificationLabel}
          </p>

          <h4
            className="
              mt-1 break-words text-sm
              font-bold text-[#142F32]
            "
          >
            {evidence.sourceName}
          </h4>
        </div>

        <span
          className={`
            rounded-md px-2 py-1
            text-[10px] font-semibold
            ${tier.style}
          `}
        >
          {tier.label}
        </span>
      </div>

      {/* Supporting quotation */}
      <blockquote
        className="
          mt-4 break-words rounded-r-xl
          border-l-2 border-[#A8C5B7]
          bg-[#F5F4EF] p-4
          text-xs leading-relaxed
          text-[#142F32]
        "
      >
        {evidence.exactQuote}
      </blockquote>

      {/* Source metadata */}
      <div
        className="
          mt-4 flex flex-wrap
          items-center justify-between gap-3
        "
      >
        <p className="text-[10px] text-[#687674]">
          {formatDate(evidence.retrievedAt)}
        </p>

        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="
              inline-flex items-center
              gap-2 rounded-lg
              border border-[#DFE3DD]
              px-3 py-2 text-[11px]
              font-bold text-[#142F32]
              transition-colors
              hover:bg-[#C8E5D5]
              focus-visible:outline-2
              focus-visible:outline-[#142F32]
            "
          >
            View source
            <ExternalLinkIcon />
          </a>
        ) : (
          <span className="text-[11px] text-[#687674]">
            Source link unavailable
          </span>
        )}
      </div>
    </article>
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

function EvidenceIcon() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H5v20h14v-6" />
      <path d="M14 2v5h5l-5-5Z" />
      <circle cx="15" cy="12" r="4" />
      <path d="m18 15 4 4M8 7h2M8 17h3" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 5h6v6M19 5l-9 9" />
      <path d="M19 13v6H5V5h6" />
    </svg>
  );
}