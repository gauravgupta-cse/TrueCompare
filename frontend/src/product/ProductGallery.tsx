import { useState } from "react";

import type { PointerEvent } from "react";
import type { ProductImage } from "./product.types";

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

function isSafeImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export default function ProductGallery({
  images,
  title,
}: ProductGalleryProps) {
  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [failedImages, setFailedImages] =
    useState<string[]>([]);

  const [zoomed, setZoomed] = useState(false);

  const [tilt, setTilt] = useState({
    x: 0,
    y: 0,
  });

  const validImages = images.filter(
    (image) =>
      isSafeImageUrl(image.url) &&
      !failedImages.includes(image.url)
  );

  const activeImage =
    validImages.find(
      (image) => image.id === selectedId
    ) ?? validImages[0];

  function resetTilt() {
    setTilt({ x: 0, y: 0 });
  }

  function handlePointerMove(
    event: PointerEvent<HTMLDivElement>
  ) {
    if (
      event.pointerType !== "mouse" ||
      zoomed ||
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const bounds =
      event.currentTarget.getBoundingClientRect();

    if (!bounds.width || !bounds.height) {
      return;
    }

    const relativeX =
      (event.clientX - bounds.left) / bounds.width;

    const relativeY =
      (event.clientY - bounds.top) / bounds.height;

    setTilt({
      x: (0.5 - relativeY) * 12,
      y: (relativeX - 0.5) * 12,
    });
  }

  function handleImageError(url: string) {
    setFailedImages((previous) =>
      previous.includes(url)
        ? previous
        : [...previous, url]
    );

    setZoomed(false);
    resetTilt();
  }

  function selectImage(id: string) {
    setSelectedId(id);
    setZoomed(false);
    resetTilt();
  }

  return (
    <section
      aria-label="Product image gallery"
      className="min-w-0 space-y-3"
    >
      {/* Main gallery */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        className="
          relative isolate flex
          min-h-[300px] items-center
          justify-center overflow-hidden
          rounded-[28px]
          border border-[#DFE3DD]
          bg-[#E9EDE8]
          p-8 sm:min-h-[400px]
          lg:min-h-[440px]
        "
      >
        {/* Background lighting */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-0 -z-10
            bg-[radial-gradient(ellipse_at_center,white_0%,transparent_75%)]
          "
        />

        {/* Gallery label */}
        <div className="absolute left-5 top-5 z-10">
          <p
            className="
              text-[10px] font-bold uppercase
              tracking-[0.18em] text-[#687674]
            "
          >
            Product gallery
          </p>
        </div>

        {/* Zoom control */}
        {activeImage && (
          <button
            type="button"
            aria-label={
              zoomed
                ? "Zoom out product image"
                : "Zoom in product image"
            }
            aria-pressed={zoomed}
            onClick={() => {
              resetTilt();
              setZoomed((previous) => !previous);
            }}
            className="
              absolute right-4 top-4 z-20
              flex h-10 w-10 items-center
              justify-center rounded-xl
              border border-[#DFE3DD]
              bg-white/90 text-[#142F32]
              shadow-sm transition-colors
              hover:bg-[#C8E5D5]
              focus-visible:outline-2
              focus-visible:outline-[#142F32]
            "
          >
            <ZoomIcon zoomed={zoomed} />
          </button>
        )}

        {/* Product visual */}
        {activeImage ? (
          <div
            className="
              flex w-full items-center
              justify-center
              [perspective:1000px]
            "
          >
            <div
              style={{
                transform: `
                  rotateX(${tilt.x}deg)
                  rotateY(${tilt.y}deg)
                  scale(${zoomed ? 1.4 : 1})
                `,
              }}
              className="
                flex w-full items-center
                justify-center
                transition-transform duration-200
                ease-out
                motion-reduce:transition-none
              "
            >
              <img
                key={activeImage.url}
                src={activeImage.url}
                alt={activeImage.alt || title}
                draggable={false}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() =>
                  handleImageError(activeImage.url)
                }
                className="
                  max-h-[260px] w-full
                  select-none object-contain
                  drop-shadow-[0_20px_25px_rgba(20,47,50,0.12)]
                  sm:max-h-[320px]
                  lg:max-h-[350px]
                "
              />
            </div>
          </div>
        ) : (
          <div
            className="
              flex max-w-xs flex-col
              items-center gap-4 text-center
            "
          >
            <div
              className="
                flex h-20 w-20 items-center
                justify-center rounded-3xl
                border border-[#DFE3DD]
                bg-white/80 text-[#687674]
              "
            >
              <ImagePlaceholderIcon />
            </div>

            <div>
              <p className="text-sm font-bold text-[#142F32]">
                Product image unavailable
              </p>

              <p className="mt-1 text-xs text-[#687674]">
                No usable product image was provided
                by the listing source.
              </p>
            </div>
          </div>
        )}

        {/* Image counter */}
        {activeImage && (
          <div
            className="
              absolute bottom-4 left-1/2
              -translate-x-1/2 rounded-full
              border border-[#DFE3DD]
              bg-white/90 px-3 py-1.5
              text-[10px] font-semibold
              text-[#687674]
            "
          >
            {validImages.findIndex(
              (image) => image.id === activeImage.id
            ) + 1}
            {" / "}
            {validImages.length}
          </div>
        )}
      </div>

      {/* Image thumbnails */}
      {validImages.length > 1 && (
        <div
          aria-label="Select product image"
          className="
            flex gap-2 overflow-x-auto
            px-1 py-1
          "
        >
          {validImages.map((image) => {
            const active =
              activeImage?.id === image.id;

            return (
              <button
                key={image.id}
                type="button"
                aria-label={`View ${image.type.toLowerCase()} image`}
                aria-pressed={active}
                onClick={() => selectImage(image.id)}
                className={`
                  flex h-20 w-20 shrink-0
                  items-center justify-center
                  overflow-hidden rounded-2xl
                  border-2 bg-white p-2
                  transition-colors
                  focus-visible:outline-2
                  focus-visible:outline-[#142F32]
                  ${
                    active
                      ? "border-[#142F32]"
                      : "border-[#DFE3DD] hover:border-[#687674]"
                  }
                `}
              >
                <img
                  src={image.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    handleImageError(image.url)
                  }
                  className="
                    h-full w-full object-contain
                  "
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Transparency note */}
      <div
        className="
          flex items-start gap-2 px-1
          text-[11px] leading-relaxed
          text-[#687674]
        "
      >
        <InfoIcon />

        <p>
          Images are provided by the available data
          source and may not represent the exact
          product variant. Visual tilt is a
          presentation effect, not a 360° product scan.
        </p>
      </div>
    </section>
  );
}

function ZoomIcon({
  zoomed,
}: {
  zoomed: boolean;
}) {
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
      <circle cx="10.5" cy="10.5" r="6.5" />

      <path d="m16 16 5 5" />

      <path d="M7.5 10.5h6" />

      {!zoomed && <path d="M10.5 7.5v6" />}
    </svg>
  );
}

function ImagePlaceholderIcon() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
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

      <circle cx="8.5" cy="8.5" r="1.5" />

      <path d="m3 17 5-5 4 4 4-6 5 7" />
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
      className="mt-0.5 shrink-0"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />

      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}