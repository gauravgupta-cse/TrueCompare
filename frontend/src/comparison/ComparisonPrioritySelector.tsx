import {
  COMPARISON_PRIORITIES,
} from "./comparison.types";

import type {
  ComparisonPriority,
} from "./comparison.types";

interface ComparisonPrioritySelectorProps {
  priority: ComparisonPriority;
  onPriorityChange: (
    priority: ComparisonPriority
  ) => void;
  disabled?: boolean;
}

const SHORT_LABELS: Record<
  ComparisonPriority,
  string
> = {
  EVERYDAY: "Everyday",
  GAMING: "Gaming",
  CAMERA: "Camera",
  BATTERY: "Battery",
  VALUE: "Value",
};

export default function ComparisonPrioritySelector({
  priority,
  onPriorityChange,
  disabled = false,
}: ComparisonPrioritySelectorProps) {
  const selectedPriority =
    COMPARISON_PRIORITIES.find(
      (item) => item.id === priority
    );

  return (
    <section
      aria-label="Comparison priority"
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
          Personalized intelligence
        </p>

        <h2
          className="
            mt-1 text-xl font-bold
            tracking-tight text-[#142F32]
          "
        >
          What matters most to you?
        </h2>

        <p
          className="
            mt-2 text-xs leading-relaxed
            text-[#687674]
          "
        >
          Choose the priority that best
          represents your requirements.
        </p>
      </div>

      {/* Priority options */}
      <fieldset
        disabled={disabled}
        className="mt-5 min-w-0"
      >
        <legend className="sr-only">
          Select comparison priority
        </legend>

        <div
          className="
            grid grid-cols-3 gap-2
            sm:grid-cols-5
          "
        >
          {COMPARISON_PRIORITIES.map((item) => {
            const active = priority === item.id;

            return (
              <label
                key={item.id}
                className={`
                  relative flex min-h-24
                  min-w-0 flex-col items-center
                  justify-center gap-2
                  rounded-2xl border p-3
                  text-center
                  transition-[background-color,color,border-color,transform]
                  duration-200
                  focus-within:outline-2
                  focus-within:outline-offset-2
                  focus-within:outline-[#142F32]
                  motion-reduce:transform-none
                  motion-reduce:transition-none
                  ${
                    disabled
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer hover:-translate-y-0.5"
                  }
                  ${
                    active
                      ? `
                        border-[#142F32]
                        bg-[#142F32] text-white
                      `
                      : `
                        border-[#DFE3DD]
                        bg-[#F5F4EF] text-[#142F32]
                        hover:border-[#A8C5B7]
                      `
                  }
                `}
              >
                {/* Accessible native radio input */}
                <input
                  type="radio"
                  name="comparison-priority"
                  value={item.id}
                  checked={active}
                  onChange={() =>
                    onPriorityChange(item.id)
                  }
                  aria-label={item.label}
                  className="sr-only"
                />

                {/* Selected indicator */}
                {active && (
                  <span
                    aria-hidden="true"
                    className="
                      absolute right-2 top-2
                      flex h-4 w-4 items-center
                      justify-center rounded-full
                      bg-[#C8E5D5] text-[#142F32]
                    "
                  >
                    <CheckIcon />
                  </span>
                )}

                {/* Priority icon */}
                <div
                  className={
                    active
                      ? "text-[#C8E5D5]"
                      : "text-[#142F32]"
                  }
                >
                  <PriorityIcon priority={item.id} />
                </div>

                {/* Priority label */}
                <span
                  className="
                    text-[10px] font-bold
                    leading-tight sm:text-xs
                  "
                >
                  {SHORT_LABELS[item.id]}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Selected priority explanation */}
      {selectedPriority && (
        <div
          aria-live="polite"
          className="
            mt-4 flex items-start gap-3
            rounded-2xl bg-[#E9EDE8] p-4
          "
        >
          <div
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-xl bg-white
              text-[#142F32]
            "
          >
            <PriorityIcon priority={priority} />
          </div>

          <div className="min-w-0">
            <p
              className="
                text-xs font-bold
                text-[#142F32]
              "
            >
              {selectedPriority.label} selected
            </p>

            <p
              className="
                mt-1 text-[11px]
                leading-relaxed text-[#687674]
              "
            >
              {selectedPriority.description}
            </p>
          </div>
        </div>
      )}

      {/* Priority transparency */}
      <div
        className="
          mt-4 flex items-start gap-2
          border-t border-[#DFE3DD] pt-4
        "
      >
        <InfoIcon />

        <p
          className="
            text-[10px] leading-relaxed
            text-[#687674]
          "
        >
          Your priority guides comparison
          preferences. It does not change
          source evidence or verification
          status. Recommendations require
          sufficient verified and comparable
          product information.
        </p>
      </div>
    </section>
  );
}

function PriorityIcon({
  priority,
}: {
  priority: ComparisonPriority;
}) {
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
      {/* Everyday use */}
      {priority === "EVERYDAY" && (
        <>
          <rect
            x="3"
            y="3"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="13"
            y="3"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="3"
            y="13"
            width="8"
            height="8"
            rx="2"
          />

          <rect
            x="13"
            y="13"
            width="8"
            height="8"
            rx="2"
          />
        </>
      )}

      {/* Gaming */}
      {priority === "GAMING" && (
        <>
          <path
            d="
              M6 7h12
              c2 0 3 2 3.5 4
              l1 5
              c.5 3-2.5 4-4 2
              l-3-3H8l-3 3
              c-1.5 2-4.5 1-4-2
              l1-5C2.5 9 4 7 6 7Z
            "
          />

          <path d="M7 10v5M4.5 12.5h5" />

          <circle cx="16" cy="11" r=".8" />

          <circle cx="19" cy="14" r=".8" />
        </>
      )}

      {/* Camera */}
      {priority === "CAMERA" && (
        <>
          <path
            d="
              M3 7h4l2-3h6
              l2 3h4v13H3Z
            "
          />

          <circle cx="12" cy="13" r="4" />

          <path d="M18 10h.01" />
        </>
      )}

      {/* Battery */}
      {priority === "BATTERY" && (
        <>
          <rect
            x="2"
            y="6"
            width="18"
            height="12"
            rx="2"
          />

          <path d="M22 10v4" />

          <path d="m11 9-3 4h5l-2 3" />
        </>
      )}

      {/* Value for money */}
      {priority === "VALUE" && (
        <>
          <path
            d="
              M20 8V5
              a2 2 0 0 0-2-2H5
              a3 3 0 0 0 0 6h15
              a2 2 0 0 1 2 2v8
              a2 2 0 0 1-2 2H5
              a3 3 0 0 1-3-3V6
            "
          />

          <path d="M22 12h-5a2 2 0 0 0 0 4h5" />

          <path d="M17 14h.01" />
        </>
      )}
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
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
      className="mt-0.5 shrink-0 text-[#687674]"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />

      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}