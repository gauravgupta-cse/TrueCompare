import { useMemo, useState } from "react";

import type {
  ProductSpecification,
  ProductEvidenceTier,
} from "../product/product.types";

import {
  createMissingComparisonCell,
  getComparisonCompatibility,
} from "./comparison.types";

import type {
  ComparisonSelection,
  ComparisonCell,
  ComparisonRow,
  ComparisonGroup,
  ComparisonRowStatus,
} from "./comparison.types";

interface ComparisonMatrixProps {
  selection: ComparisonSelection;
}

type MatrixFilter =
  | "ALL"
  | "DIFFERENCES"
  | "INCOMPLETE"
  | "VERIFIED";

const EVIDENCE_LABELS: Record<
  ProductEvidenceTier,
  string
> = {
  VERIFIED: "Verified",
  SINGLE_SOURCE: "Single source",
  CONFLICTING: "Conflicting",
  UNVERIFIED: "Unverified",
};

const EVIDENCE_STYLES: Record<
  ProductEvidenceTier,
  string
> = {
  VERIFIED: "bg-[#C8E5D5] text-[#142F32]",
  SINGLE_SOURCE: "bg-[#DCE5EA] text-[#142F32]",
  CONFLICTING: "bg-[#F7DDD2] text-[#9A4427]",
  UNVERIFIED: "bg-[#F5E8CE] text-[#85632B]",
};

const ROW_LABELS: Record<
  ComparisonRowStatus,
  string
> = {
  MATCHING: "Matching values",
  DIFFERENT: "Different values",
  INCOMPLETE: "Incomplete",
  NOT_COMPARABLE: "Not comparable",
};

const FILTERS: {
  id: MatrixFilter;
  label: string;
}[] = [
  { id: "ALL", label: "All fields" },
  { id: "DIFFERENCES", label: "Differences" },
  { id: "INCOMPLETE", label: "Missing data" },
  { id: "VERIFIED", label: "Verified pairs" },
];

// ----------------------------------------
// Normalize specification labels
// ----------------------------------------

function normalizeText(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function specificationKey(
  specification: ProductSpecification
): string {
  return JSON.stringify([
    normalizeText(specification.group),
    normalizeText(specification.label),
  ]);
}

// ----------------------------------------
// Convert specification into matrix cell
// ----------------------------------------

function createCell(
  specification: ProductSpecification | undefined,
  isSample: boolean
): ComparisonCell {
  if (!specification) {
    return createMissingComparisonCell();
  }

  const value = specification.value;

  const invalidValue =
    (typeof value === "string" &&
      value.trim() === "") ||
    (typeof value === "number" &&
      !Number.isFinite(value)) ||
    (Array.isArray(value) &&
      (value.length === 0 ||
        value.some((item) => !item.trim())));

  if (invalidValue) {
    return createMissingComparisonCell();
  }

  return {
    value,
    unit: specification.unit,
    evidenceTier: isSample
      ? "UNVERIFIED"
      : specification.evidenceTier,
    status: "AVAILABLE",
    specificationId: specification.id,
  };
}

// ----------------------------------------
// Compare values conservatively
// ----------------------------------------

function compareCells(
  left: ComparisonCell,
  right: ComparisonCell
): ComparisonRowStatus {
  if (
    left.status === "MISSING" ||
    right.status === "MISSING"
  ) {
    return "INCOMPLETE";
  }

  if (
    (left.unit?.trim() ?? "") !==
    (right.unit?.trim() ?? "")
  ) {
    return "NOT_COMPARABLE";
  }

  if (
    typeof left.value !== typeof right.value ||
    Array.isArray(left.value) !==
      Array.isArray(right.value)
  ) {
    return "NOT_COMPARABLE";
  }

  if (
    Array.isArray(left.value) &&
    Array.isArray(right.value)
  ) {
    const leftValues = left.value
      .map(normalizeText)
      .sort();

    const rightValues = right.value
      .map(normalizeText)
      .sort();

    return JSON.stringify(leftValues) ===
      JSON.stringify(rightValues)
      ? "MATCHING"
      : "DIFFERENT";
  }

  if (
    typeof left.value === "string" &&
    typeof right.value === "string"
  ) {
    return normalizeText(left.value) ===
      normalizeText(right.value)
      ? "MATCHING"
      : "DIFFERENT";
  }

  return left.value === right.value
    ? "MATCHING"
    : "DIFFERENT";
}

// ----------------------------------------
// Group fields without silently discarding
// duplicate specification labels
// ----------------------------------------

function indexSpecifications(
  specifications: ProductSpecification[]
) {
  const index = new Map<
    string,
    ProductSpecification[]
  >();

  for (const specification of specifications) {
    const key = specificationKey(specification);
    const existing = index.get(key) ?? [];

    existing.push(specification);
    index.set(key, existing);
  }

  return index;
}

// ----------------------------------------
// Build dynamic comparison matrix
// ----------------------------------------

export function buildComparisonGroups(
  selection: ComparisonSelection
): ComparisonGroup[] {
  const { left, right } = selection;

  if (!left || !right) return [];

  const compatibility =
    getComparisonCompatibility(selection);

  if (compatibility === "INCOMPATIBLE") {
    return [];
  }

  const leftIndex = indexSpecifications(
    left.specifications
  );

  const rightIndex = indexSpecifications(
    right.specifications
  );

  const keys = new Set([
    ...leftIndex.keys(),
    ...rightIndex.keys(),
  ]);

  const groups = new Map<
    string,
    ComparisonGroup
  >();

  for (const key of keys) {
    const leftFields = leftIndex.get(key) ?? [];
    const rightFields = rightIndex.get(key) ?? [];

    const count = Math.max(
      leftFields.length,
      rightFields.length
    );

    const ambiguous =
      leftFields.length > 1 ||
      rightFields.length > 1;

    for (let i = 0; i < count; i++) {
      const leftSpec = leftFields[i];
      const rightSpec = rightFields[i];

      const specification = leftSpec ?? rightSpec;

      if (!specification) continue;

      const groupLabel =
        specification.group.trim() ||
        "General specifications";

      const groupId = normalizeText(groupLabel);

      const leftCell = createCell(
        leftSpec,
        left.isSample
      );

      const rightCell = createCell(
        rightSpec,
        right.isSample
      );

      const status: ComparisonRowStatus =
        ambiguous
          ? "NOT_COMPARABLE"
          : compareCells(leftCell, rightCell);

      const row: ComparisonRow = {
        id: `${key}-${i}`,
        label: ambiguous
          ? `${specification.label} (${i + 1})`
          : specification.label,
        group: groupLabel,
        left: leftCell,
        right: rightCell,
        status,
      };

      const group = groups.get(groupId) ?? {
        id: groupId,
        label: groupLabel,
        rows: [],
      };

      group.rows.push(row);
      groups.set(groupId, group);
    }
  }

  return Array.from(groups.values());
}

// ----------------------------------------
// Format specification values
// ----------------------------------------

function formatCell(
  cell: ComparisonCell
): string {
  if (
    cell.status === "MISSING" ||
    cell.value === null
  ) {
    return "Unavailable";
  }

  let value: string;

  if (Array.isArray(cell.value)) {
    value = cell.value.join(", ");
  } else if (typeof cell.value === "boolean") {
    value = cell.value ? "Yes" : "No";
  } else if (typeof cell.value === "number") {
    value = new Intl.NumberFormat("en-IN")
      .format(cell.value);
  } else {
    value = cell.value;
  }

  return cell.unit
    ? `${value} ${cell.unit}`
    : value;
}

// ----------------------------------------
// Filter comparison rows
// ----------------------------------------

function matchesFilter(
  row: ComparisonRow,
  filter: MatrixFilter
): boolean {
  switch (filter) {
    case "DIFFERENCES":
      return row.status === "DIFFERENT";

    case "INCOMPLETE":
      return row.status === "INCOMPLETE";

    case "VERIFIED":
      return (
        row.left.status === "AVAILABLE" &&
        row.right.status === "AVAILABLE" &&
        row.left.evidenceTier === "VERIFIED" &&
        row.right.evidenceTier === "VERIFIED" &&
        row.status !== "NOT_COMPARABLE"
      );

    default:
      return true;
  }
}

// ----------------------------------------
// Main comparison component
// ----------------------------------------

export default function ComparisonMatrix({
  selection,
}: ComparisonMatrixProps) {
  const [filter, setFilter] =
    useState<MatrixFilter>("ALL");

  const groups = useMemo(
    () => buildComparisonGroups(selection),
    [selection]
  );

  const rows = groups.flatMap(
    (group) => group.rows
  );

  const matchingCount = rows.filter(
    (row) => row.status === "MATCHING"
  ).length;

  const differentCount = rows.filter(
    (row) => row.status === "DIFFERENT"
  ).length;

  const incompleteCount = rows.filter(
    (row) => row.status === "INCOMPLETE"
  ).length;

  const notComparableCount = rows.filter(
    (row) => row.status === "NOT_COMPARABLE"
  ).length;

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      rows: group.rows.filter(
        (row) => matchesFilter(row, filter)
      ),
    }))
    .filter((group) => group.rows.length > 0);

  const compatibility =
    getComparisonCompatibility(selection);

  return (
    <section
      aria-label="Specification comparison"
      className="
        min-w-0 rounded-[24px]
        border border-[#DFE3DD]
        bg-white p-4 sm:p-5
      "
    >
      {/* Section heading */}
      <div>
        <p
          className="
            text-[10px] font-bold uppercase
            tracking-[0.18em] text-[#687674]
          "
        >
          Comparison intelligence
        </p>

        <h2
          className="
            mt-1 text-xl font-bold
            tracking-tight text-[#142F32]
          "
        >
          Specification comparison
        </h2>

        <p
          className="
            mt-2 text-xs leading-relaxed
            text-[#687674]
          "
        >
          Explore matching values, differences
          and evidence availability.
        </p>
      </div>

      {/* Missing product selection */}
      {!selection.left || !selection.right ? (
        <EmptyState
          title="Select two products"
          description="
            Choose both products to display
            their specification comparison.
          "
        />
      ) : compatibility === "INCOMPATIBLE" ? (
        <EmptyState
          title="Products are not comparable"
          description="
            Select different products from
            compatible categories and data origins.
          "
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Specifications unavailable"
          description="
            No specification fields are available
            for the selected products.
          "
        />
      ) : (
        <>
          {/* Category limitation */}
          {compatibility === "UNKNOWN" && (
            <p
              className="
                mt-4 rounded-xl bg-[#F5E8CE]
                p-3 text-[11px]
                leading-relaxed text-[#85632B]
              "
            >
              Category compatibility is unconfirmed.
              The table displays reported information,
              not a verified product evaluation.
            </p>
          )}

          {/* Sample limitation */}
          {selection.left.isSample && (
            <p
              className="
                mt-4 rounded-xl bg-[#F5E8CE]
                p-3 text-[11px] text-[#85632B]
              "
            >
              Sample comparison. These values do not
              establish real-world product performance.
            </p>
          )}

          {/* Comparison statistics */}
          <div
            className="
              mt-5 grid grid-cols-2 gap-2
              sm:grid-cols-4
            "
          >
            <StatCard
              label="Matching"
              value={matchingCount}
            />

            <StatCard
              label="Different"
              value={differentCount}
            />

            <StatCard
              label="Incomplete"
              value={incompleteCount}
            />

            <StatCard
              label="Not comparable"
              value={notComparableCount}
            />
          </div>

          {/* Filter controls */}
          <div
            aria-label="Filter comparison fields"
            className="mt-5 flex flex-wrap gap-2"
          >
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`
                  rounded-lg border px-3 py-2
                  text-[10px] font-semibold
                  transition-colors
                  focus-visible:outline-2
                  focus-visible:outline-[#142F32]
                  ${
                    filter === item.id
                      ? "border-[#142F32] bg-[#142F32] text-white"
                      : "border-[#DFE3DD] bg-[#F5F4EF] text-[#687674] hover:text-[#142F32]"
                  }
                `}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Comparison groups */}
          {visibleGroups.length > 0 ? (
            <div className="mt-5 space-y-4">
              {visibleGroups.map((group) => (
                <div
                  key={group.id}
                  className="
                    overflow-hidden rounded-2xl
                    border border-[#DFE3DD]
                  "
                >
                  <div
                    className="
                      border-b border-[#DFE3DD]
                      bg-[#E9EDE8] px-3 py-3
                    "
                  >
                    <h3
                      className="
                        text-xs font-bold
                        text-[#142F32]
                      "
                    >
                      {group.label}
                    </h3>
                  </div>

                  <table
                    className="
                      w-full table-fixed
                      border-collapse text-left
                    "
                  >
                    <thead className="bg-[#F5F4EF]">
                      <tr>
                        <th
                          scope="col"
                          className="
                            w-[32%] p-3
                            text-[10px] font-bold
                            text-[#687674]
                          "
                        >
                          Specification
                        </th>

                        <th
                          scope="col"
                          title={selection.left?.title}
                          className="
                            w-[34%] p-3
                            text-[10px] font-bold
                            text-[#142F32]
                          "
                        >
                          Product A
                        </th>

                        <th
                          scope="col"
                          title={selection.right?.title}
                          className="
                            w-[34%] p-3
                            text-[10px] font-bold
                            text-[#142F32]
                          "
                        >
                          Product B
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {group.rows.map((row) => (
                        <tr
                          key={row.id}
                          className="
                            border-t border-[#DFE3DD]
                            align-top
                          "
                        >
                          <th
                            scope="row"
                            className="p-3 text-left"
                          >
                            <p
                              className="
                                break-words text-[11px]
                                font-semibold
                                text-[#142F32]
                              "
                            >
                              {row.label}
                            </p>

                            <p
                              className="
                                mt-1 text-[9px]
                                font-normal
                                text-[#687674]
                              "
                            >
                              {ROW_LABELS[row.status]}
                            </p>
                          </th>

                          <MatrixCell cell={row.left} />

                          <MatrixCell cell={row.right} />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No matching fields"
              description="
                No specification rows satisfy
                the selected filter.
              "
            />
          )}
        </>
      )}

      {/* Comparison transparency */}
      <p
        className="
          mt-5 border-t border-[#DFE3DD]
          pt-4 text-[10px] leading-relaxed
          text-[#687674]
        "
      >
        Fields are aligned using their reported
        group and label. Different units and
        ambiguous duplicate fields are not
        treated as directly comparable.
        Matching values do not prove accuracy,
        and larger numbers do not automatically
        indicate better performance.
      </p>
    </section>
  );
}

function MatrixCell({
  cell,
}: {
  cell: ComparisonCell;
}) {
  return (
    <td className="min-w-0 p-3">
      <p
        className="
          break-words text-xs font-bold
          leading-relaxed text-[#142F32]
        "
      >
        {formatCell(cell)}
      </p>

      {cell.status === "AVAILABLE" ? (
        <span
          className={`
            mt-2 inline-block rounded-md
            px-2 py-1 text-[9px]
            font-semibold
            ${EVIDENCE_STYLES[cell.evidenceTier]}
          `}
        >
          {EVIDENCE_LABELS[cell.evidenceTier]}
        </span>
      ) : (
        <span
          className="
            mt-2 inline-block text-[9px]
            text-[#687674]
          "
        >
          Missing data
        </span>
      )}
    </td>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div
      className="
        min-w-0 rounded-xl
        bg-[#F5F4EF] p-3
      "
    >
      <p
        className="
          text-xl font-bold
          text-[#142F32] tabular-nums
        "
      >
        {value}
      </p>

      <p
        className="
          mt-1 text-[10px]
          text-[#687674]
        "
      >
        {label}
      </p>
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div
      className="
        mt-5 rounded-2xl border
        border-dashed border-[#DFE3DD]
        bg-[#F5F4EF] p-7 text-center
      "
    >
      <div
        className="
          mx-auto flex h-12 w-12
          items-center justify-center
          rounded-xl bg-[#E9EDE8]
          text-[#687674]
        "
      >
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
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="3"
          />

          <path d="M3 9h18M9 9v12M15 9v12" />
        </svg>
      </div>

      <h3
        className="
          mt-3 text-sm font-bold
          text-[#142F32]
        "
      >
        {title}
      </h3>

      <p
        className="
          mx-auto mt-2 max-w-sm
          text-xs leading-relaxed
          text-[#687674]
        "
      >
        {description}
      </p>
    </div>
  );
}