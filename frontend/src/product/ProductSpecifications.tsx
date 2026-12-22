import type {
  ProductSpecification,
  ProductEvidenceTier,
} from "./product.types";

interface ProductSpecificationsProps {
  specifications: ProductSpecification[];
}

const EVIDENCE_STYLES: Record<
  ProductEvidenceTier,
  {
    label: string;
    className: string;
  }
> = {
  VERIFIED: {
    label: "Verified",
    className: "bg-[#C8E5D5] text-[#142F32]",
  },
  SINGLE_SOURCE: {
    label: "Single source",
    className: "bg-[#DCE5EA] text-[#142F32]",
  },
  CONFLICTING: {
    label: "Conflicting",
    className: "bg-[#F7DDD2] text-[#9A4427]",
  },
  UNVERIFIED: {
    label: "Unverified",
    className: "bg-[#F5E8CE] text-[#85632B]",
  },
};

function formatValue(
  specification: ProductSpecification
): string {
  const { value, unit } = specification;

  let formattedValue: string;

  if (Array.isArray(value)) {
    formattedValue = value.join(", ");
  } else if (typeof value === "boolean") {
    formattedValue = value ? "Yes" : "No";
  } else if (typeof value === "number") {
    formattedValue = Number.isFinite(value)
      ? new Intl.NumberFormat("en-IN").format(value)
      : "";
  } else {
    formattedValue = value.trim();
  }

  if (!formattedValue) {
    return "Not available";
  }

  return unit
    ? `${formattedValue} ${unit}`
    : formattedValue;
}

function groupSpecifications(
  specifications: ProductSpecification[]
) {
  const groups = new Map<
    string,
    ProductSpecification[]
  >();

  for (const specification of specifications) {
    const group =
      specification.group.trim() ||
      "General specifications";

    const existing = groups.get(group) ?? [];

    existing.push(specification);

    groups.set(group, existing);
  }

  return Array.from(groups.entries());
}

export default function ProductSpecifications({
  specifications,
}: ProductSpecificationsProps) {
  const groups = groupSpecifications(specifications);

  const verifiedCount = specifications.filter(
    (item) => item.evidenceTier === "VERIFIED"
  ).length;

  return (
    <section
      aria-label="Product specifications"
      className="min-w-0 space-y-6"
    >
      {/* Section heading */}
      <div
        className="
          flex flex-wrap items-start
          justify-between gap-3
        "
      >
        <div>
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.18em] text-[#687674]
            "
          >
            Product intelligence
          </p>

          <h2
            className="
              mt-1 text-2xl font-bold
              tracking-tight text-[#142F32]
            "
          >
            Specifications
          </h2>

          <p className="mt-2 text-xs text-[#687674]">
            Available product information and
            its evidence status.
          </p>
        </div>

        {specifications.length > 0 && (
          <div
            className="
              rounded-xl border border-[#DFE3DD]
              bg-white px-4 py-3
            "
          >
            <p className="text-[10px] text-[#687674]">
              Verified specifications
            </p>

            <p
              className="
                mt-1 text-xl font-bold
                text-[#142F32] tabular-nums
              "
            >
              {verifiedCount}
              <span
                className="
                  text-sm font-medium
                  text-[#687674]
                "
              >
                {" / "}
                {specifications.length}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Empty state */}
      {specifications.length === 0 ? (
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
              flex h-14 w-14 items-center
              justify-center rounded-2xl
              bg-[#E9EDE8] text-[#687674]
            "
          >
            <SpecificationIcon label="general" />
          </div>

          <h3
            className="
              mt-4 text-sm font-bold
              text-[#142F32]
            "
          >
            Specifications unavailable
          </h3>

          <p
            className="
              mt-2 max-w-sm text-xs
              leading-relaxed text-[#687674]
            "
          >
            The available listing does not provide
            sufficient specification information.
            Missing values will not be estimated.
          </p>
        </div>
      ) : (
        groups.map(([group, items]) => (
          <section key={group} className="space-y-3">
            {/* Specification group */}
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#142F32]">
                {group}
              </h3>

              <span className="text-[11px] text-[#687674]">
                {items.length} fields
              </span>
            </div>

            {/* Specification cards */}
            <div
              className="
                grid grid-cols-2 gap-3
                lg:grid-cols-3 xl:grid-cols-4
              "
            >
              {items.map((specification) => (
                <SpecificationCard
                  key={specification.id}
                  specification={specification}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {/* Evidence transparency */}
      <div
        className="
          flex items-start gap-3
          rounded-2xl border border-[#DFE3DD]
          bg-[#E9EDE8] p-4
        "
      >
        <InfoIcon />

        <div>
          <p className="text-xs font-bold text-[#142F32]">
            Specifications are not always verified facts
          </p>

          <p
            className="
              mt-1 text-[11px] leading-relaxed
              text-[#687674]
            "
          >
            Listing-derived specifications may be
            incomplete or inaccurate. Verification
            requires supporting evidence from
            appropriate independent sources.
          </p>
        </div>
      </div>
    </section>
  );
}

function SpecificationCard({
  specification,
}: {
  specification: ProductSpecification;
}) {
  const evidence =
    EVIDENCE_STYLES[specification.evidenceTier];

  return (
    <article
      className="
        group min-w-0 rounded-2xl
        border border-[#DFE3DD]
        bg-white p-4
        transition-[transform,box-shadow,border-color]
        duration-200
        hover:-translate-y-0.5
        hover:border-[#A8C5B7]
        hover:shadow-[0_8px_24px_rgba(20,47,50,0.06)]
        motion-reduce:transform-none
        motion-reduce:transition-none
      "
    >
      {/* Specification icon */}
      <div
        className="
          flex h-10 w-10 items-center
          justify-center rounded-xl
          bg-[#C8E5D5] text-[#142F32]
        "
      >
        <SpecificationIcon
          label={specification.label}
        />
      </div>

      {/* Specification label */}
      <p
        className="
          mt-4 break-words text-[11px]
          font-medium text-[#687674]
        "
      >
        {specification.label}
      </p>

      {/* Specification value */}
      <p
        className="
          mt-1 break-words text-base
          font-bold leading-snug
          tracking-tight text-[#142F32]
          sm:text-lg
        "
      >
        {formatValue(specification)}
      </p>

      {/* Evidence status */}
      <span
        className={`
          mt-3 inline-block rounded-md
          px-2 py-1 text-[9px] font-semibold
          ${evidence.className}
        `}
      >
        {evidence.label}
      </span>
    </article>
  );
}

function SpecificationIcon({
  label,
}: {
  label: string;
}) {
  const normalized = label.toLowerCase();

  const isMemory =
    /\bram\b|memory/.test(normalized);

  const isStorage =
    /storage|ssd|rom|disk/.test(normalized);

  const isBattery =
    /battery|charging|power/.test(normalized);

  const isDisplay =
    /display|screen|resolution|refresh/.test(
      normalized
    );

  const isCamera =
    /camera|lens|megapixel/.test(normalized);

  const isConnectivity =
    /connectivity|network|wi-fi|bluetooth/.test(
      normalized
    );

  const isProcessor =
    /processor|chipset|cpu|model/.test(normalized);

  const isAudio =
    /audio|sound|speaker|driver/.test(normalized);

  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {isMemory ? (
        <>
          <rect x="3" y="7" width="18" height="10" rx="2" />
          <path d="M7 10v4M12 10v4M17 10v4" />
          <path d="M6 17v3M10 17v3M14 17v3M18 17v3" />
        </>
      ) : isStorage ? (
        <>
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="12" cy="11" r="4" />
          <path d="m12 11 5-3M6 17h2" />
        </>
      ) : isBattery ? (
        <>
          <rect x="2" y="6" width="18" height="12" rx="2" />
          <path d="M22 10v4M11 9l-3 4h5l-2 3" />
        </>
      ) : isDisplay ? (
        <>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M12 17v4M7 21h10" />
        </>
      ) : isCamera ? (
        <>
          <path d="M3 7h4l2-3h6l2 3h4v13H3Z" />
          <circle cx="12" cy="13" r="4" />
        </>
      ) : isConnectivity ? (
        <>
          <path d="M2 8a16 16 0 0 1 20 0" />
          <path d="M5 12a11 11 0 0 1 14 0" />
          <path d="M9 16a5 5 0 0 1 6 0" />
          <circle cx="12" cy="20" r=".7" />
        </>
      ) : isProcessor ? (
        <>
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3" />
          <path d="M3 9h3M3 15h3M18 9h3M18 15h3" />
        </>
      ) : isAudio ? (
        <>
          <path d="M3 9h4l5-5v16l-5-5H3Z" />
          <path d="M16 8a6 6 0 0 1 0 8" />
          <path d="M19 5a10 10 0 0 1 0 14" />
        </>
      ) : (
        <>
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </>
      )}
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className="mt-0.5 shrink-0 text-[#687674]"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}