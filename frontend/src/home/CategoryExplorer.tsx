interface CategoryExplorerProps {
  onExplore: (query: string) => void;
}

type CategoryIcon =
  | "PHONE"
  | "LAPTOP"
  | "AUDIO"
  | "WATCH"
  | "DISPLAY"
  | "GAMING";

interface CategoryItem {
  id: string;
  name: string;
  description: string;
  query: string;
  icon: CategoryIcon;
  background: string;
}

const CATEGORIES: CategoryItem[] = [
  {
    id: "smartphones",
    name: "Smartphones",
    description: "Find your next phone",
    query: "Smartphones",
    icon: "PHONE",
    background: "#C8E5D5",
  },
  {
    id: "laptops",
    name: "Laptops",
    description: "Work, study and create",
    query: "Laptops",
    icon: "LAPTOP",
    background: "#DCE5EA",
  },
  {
    id: "audio",
    name: "Audio",
    description: "A better listening experience",
    query: "Wireless headphones and earbuds",
    icon: "AUDIO",
    background: "#EAE1D5",
  },
  {
    id: "wearables",
    name: "Wearables",
    description: "Technology on your wrist",
    query: "Smartwatches",
    icon: "WATCH",
    background: "#E0E7DB",
  },
  {
    id: "displays",
    name: "Displays",
    description: "See every detail",
    query: "Computer monitors",
    icon: "DISPLAY",
    background: "#DFE3ED",
  },
  {
    id: "gaming",
    name: "Gaming",
    description: "Upgrade your experience",
    query: "Gaming consoles",
    icon: "GAMING",
    background: "#E6DFEC",
  },
];

export default function CategoryExplorer({
  onExplore,
}: CategoryExplorerProps) {
  return (
    <section
      aria-labelledby="category-heading"
      className="space-y-5"
    >
      {/* Section heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#687674]">
            Explore the collection
          </p>

          <h2
            id="category-heading"
            className="
              mt-2 text-2xl font-bold
              tracking-tight text-[#142F32]
              sm:text-3xl
            "
          >
            Find what matters to you.
          </h2>

          <p className="mt-2 text-sm text-[#687674]">
            Start exploring your favourite electronics.
          </p>
        </div>
      </div>

      {/* Category grid */}
      <div
        className="
          grid grid-cols-2 gap-3
          sm:grid-cols-3 xl:grid-cols-6
        "
      >
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onExplore(category.query)}
            aria-label={`Explore ${category.name}`}
            className="
              group relative isolate
              flex min-h-[190px] flex-col
              overflow-hidden rounded-3xl
              border border-black/5
              p-4 text-left text-[#142F32]
              transition-all duration-300
              hover:-translate-y-1
              hover:shadow-lg
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#142F32]
              motion-reduce:transform-none
              motion-reduce:transition-none
            "
            style={{
              backgroundColor: category.background,
            }}
          >
            {/* Decorative background */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute
                -right-8 -top-8 -z-10
                h-32 w-32 rounded-full
                bg-white/30 blur-xl
              "
            />

            {/* Arrow */}
            <div className="flex justify-end">
              <span
                className="
                  flex h-8 w-8 items-center
                  justify-center rounded-full
                  bg-white/50
                  transition-colors
                  group-hover:bg-[#142F32]
                  group-hover:text-white
                "
              >
                <ArrowIcon />
              </span>
            </div>

            {/* Product illustration */}
            <div
              className="
                flex flex-1 items-center
                justify-center py-3
              "
            >
              <div
                className="
                  transition-transform duration-300
                  group-hover:scale-110
                  group-hover:-rotate-3
                  motion-reduce:transform-none
                  motion-reduce:transition-none
                "
              >
                <CategoryVisual icon={category.icon} />
              </div>
            </div>

            {/* Category information */}
            <div className="mt-3">
              <h3 className="text-sm font-bold tracking-tight sm:text-base">
                {category.name}
              </h3>

              <p className="mt-1 text-[11px] leading-relaxed text-[#142F32]/70">
                {category.description}
              </p>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[#687674]">
        Categories help you start a product search.
        Listing identity and availability may require
        independent verification.
      </p>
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
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  );
}

function CategoryVisual({
  icon,
}: {
  icon: CategoryIcon;
}) {
  return (
    <svg
      width="82"
      height="82"
      viewBox="0 0 100 100"
      fill="none"
      stroke="#142F32"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="drop-shadow-lg"
    >
      {icon === "PHONE" && (
        <>
          <rect
            x="29"
            y="8"
            width="43"
            height="84"
            rx="10"
            fill="#142F32"
          />

          <rect
            x="33"
            y="13"
            width="35"
            height="74"
            rx="7"
            fill="#DCE5EA"
            stroke="none"
          />

          <path
            d="M33 65 68 30v49a8 8 0 0 1-8 8H41a8 8 0 0 1-8-8Z"
            fill="#C8E5D5"
            stroke="none"
          />

          <rect
            x="44"
            y="17"
            width="13"
            height="4"
            rx="2"
            fill="#142F32"
            stroke="none"
          />

          <path d="M44 81h13" />
        </>
      )}

      {icon === "LAPTOP" && (
        <>
          <rect
            x="14"
            y="18"
            width="72"
            height="52"
            rx="5"
            fill="#142F32"
          />

          <rect
            x="19"
            y="23"
            width="62"
            height="42"
            rx="2"
            fill="#DCE5EA"
            stroke="none"
          />

          <path
            d="m19 58 40-35h22v42H19Z"
            fill="#C8E5D5"
            stroke="none"
          />

          <path
            d="M14 70 5 81h90l-9-11Z"
            fill="#A9BDBE"
          />

          <path d="M5 81q2 5 8 5h74q6 0 8-5" />

          <path d="M42 76h16" />
        </>
      )}

      {icon === "AUDIO" && (
        <>
          <path
            d="M19 55V43a31 31 0 0 1 62 0v12"
            strokeWidth="8"
          />

          <path
            d="M25 43a25 25 0 0 1 50 0"
            stroke="#A9BDBE"
            strokeWidth="4"
          />

          <rect
            x="12"
            y="48"
            width="22"
            height="35"
            rx="10"
            fill="#142F32"
          />

          <rect
            x="66"
            y="48"
            width="22"
            height="35"
            rx="10"
            fill="#142F32"
          />

          <rect
            x="26"
            y="51"
            width="10"
            height="29"
            rx="5"
            fill="#DCE5EA"
          />

          <rect
            x="64"
            y="51"
            width="10"
            height="29"
            rx="5"
            fill="#DCE5EA"
          />
        </>
      )}

      {icon === "WATCH" && (
        <>
          <rect
            x="36"
            y="3"
            width="28"
            height="94"
            rx="12"
            fill="#A9BDBE"
          />

          <rect
            x="24"
            y="24"
            width="52"
            height="52"
            rx="15"
            fill="#142F32"
          />

          <rect
            x="29"
            y="29"
            width="42"
            height="42"
            rx="11"
            fill="#23484C"
            stroke="none"
          />

          <circle
            cx="50"
            cy="50"
            r="14"
            stroke="#C8E5D5"
            strokeWidth="4"
          />

          <path
            d="M50 40v10l8 5"
            stroke="#FFFFFF"
          />

          <path d="M78 43v12" />
        </>
      )}

      {icon === "DISPLAY" && (
        <>
          <rect
            x="6"
            y="15"
            width="88"
            height="60"
            rx="5"
            fill="#142F32"
          />

          <rect
            x="11"
            y="20"
            width="78"
            height="48"
            rx="2"
            fill="#DCE5EA"
            stroke="none"
          />

          <path
            d="m11 62 48-42h30v48H11Z"
            fill="#C8E5D5"
            stroke="none"
          />

          <path
            d="M43 75h14v13H43Z"
            fill="#A9BDBE"
          />

          <rect
            x="29"
            y="88"
            width="42"
            height="5"
            rx="2"
            fill="#142F32"
          />
        </>
      )}

      {icon === "GAMING" && (
        <>
          <path
            d="
              M30 27h40
              q15 0 20 20
              l6 22
              q3 15-10 15
              q-6 0-15-12
              l-8-10H37
              l-8 10
              Q20 84 14 84
              Q1 84 4 69
              l6-22
              q5-20 20-20Z
            "
            fill="#142F32"
          />

          <path
            d="M26 39v22M15 50h22"
            stroke="#DCE5EA"
            strokeWidth="6"
          />

          {[
            [73, 39],
            [84, 50],
            [73, 61],
            [62, 50],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r="4"
              fill="#C8E5D5"
              stroke="none"
            />
          ))}

          <path
            d="M44 39h12"
            stroke="#A9BDBE"
            strokeWidth="3"
          />
        </>
      )}
    </svg>
  );
}