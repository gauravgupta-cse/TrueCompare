
import type {
  ProductCandidate,
  CandidatePrice,
  CandidateIdentity,
  CandidateMatch,
  CandidateCondition,
  CandidateRetailer,
} from "../discovery/discovery.types";

// Product details tabs
export type ProductDetailsTab =
  | "OVERVIEW"
  | "SPECIFICATIONS"
  | "PRICES"
  | "EVIDENCE";

// Evidence classification
export type ProductEvidenceTier =
  | "VERIFIED"
  | "SINGLE_SOURCE"
  | "CONFLICTING"
  | "UNVERIFIED";

// Product image
export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  type:
    | "FRONT"
    | "BACK"
    | "SIDE"
    | "ANGLE"
    | "OTHER";
}

// Product specification
export interface ProductSpecification {
  id: string;
  label: string;
  value: string | number | boolean | string[];
  unit: string | null;
  group: string;
  evidenceTier: ProductEvidenceTier;
}

// Retailer listing
export interface ProductListing {
  id: string;
  title: string;
  retailer: CandidateRetailer;
  pricing: CandidatePrice;
  condition: CandidateCondition;
  match: CandidateMatch;
  productUrl: string | null;

  deliveryInformation?: string | null;
  hasMultipleSources?: boolean | null;

  retrievedAt: string;
  verificationStatus: "UNVERIFIED";
  eligibleForPriceComparison: false;
}

// Evidence record
export interface ProductEvidence {
  id: string;
  specificationId: string;
  sourceName: string;
  sourceUrl: string | null;
  exactQuote: string;
  retrievedAt: string | null;
  tier: ProductEvidenceTier;
  isSample: boolean;
}

// Data origin
export type ProductDataOrigin =
  | "LIVE_DISCOVERY"
  | "SAMPLE_DATA"
  | "VALIDATED_CATALOG";

// Product details model
export interface ProductDetails {
  id: string;
  title: string;
  brand: string | null;
  category: string | null;
  description: string | null;

  additionalInformation?: string[];

  identity: CandidateIdentity | null;

  images: ProductImage[];
  specifications: ProductSpecification[];
  listings: ProductListing[];
  evidence: ProductEvidence[];

  rating: number | null;
  reviewCount: number | null;

  verificationStatus: ProductEvidenceTier;
  origin: ProductDataOrigin;

  isSample: boolean;
  retrievedAt: string | null;
  warnings: string[];
}

// Product details component state
export type ProductDetailsStatus =
  | "IDLE"
  | "LOADING"
  | "READY"
  | "ERROR";

const MAX_IMAGES = 20;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_INFORMATION_ITEMS = 50;
const MAX_INFORMATION_LENGTH = 1000;

function validateImageUrl(
  value: unknown
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function normalizeText(
  value: unknown,
  maxLength: number
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return null;
  }

  return normalized.slice(0, maxLength);
}

function createProductImages(
  candidate: ProductCandidate
): ProductImage[] {
  const rawImages = [
    candidate.imageUrl,
    ...(
      Array.isArray(candidate.imageUrls)
        ? candidate.imageUrls
        : []
    ),
  ];

  const uniqueImages = new Set<string>();

  for (const rawImage of rawImages) {
    const validUrl = validateImageUrl(rawImage);

    if (!validUrl) {
      continue;
    }

    uniqueImages.add(validUrl);

    if (uniqueImages.size >= MAX_IMAGES) {
      break;
    }
  }

  return [...uniqueImages].map((url, index) => ({
    id:
      index === 0
        ? `${candidate.id}-image`
        : `${candidate.id}-image-${index + 1}`,

    url,

    alt: `${candidate.title} - Image ${index + 1}`,

    // Image angle is not independently known.
    type: "OTHER",
  }));
}

function createAdditionalInformation(
  candidate: ProductCandidate
): string[] {
  if (!Array.isArray(candidate.additionalInformation)) {
    return [];
  }

  const uniqueInformation = new Map<string, string>();

  for (const item of candidate.additionalInformation) {
    const information = normalizeText(
      item,
      MAX_INFORMATION_LENGTH
    );

    if (!information) {
      continue;
    }

    const key = information.toLowerCase();

    if (!uniqueInformation.has(key)) {
      uniqueInformation.set(key, information);
    }

    if (
      uniqueInformation.size >= MAX_INFORMATION_ITEMS
    ) {
      break;
    }
  }

  return [...uniqueInformation.values()];
}

// Convert discovery candidate into product details
export function createProductDetails(
  candidate: ProductCandidate
): ProductDetails {

  const images = createProductImages(candidate);

  const description = normalizeText(
    candidate.description,
    MAX_DESCRIPTION_LENGTH
  );

  const additionalInformation =
    createAdditionalInformation(candidate);

  const specifications: ProductSpecification[] = [];

  const identityFields = [
    {
      id: "model",
      label: "Model",
      value: candidate.identity.model,
    },
    {
      id: "edition",
      label: "Edition",
      value: candidate.identity.edition,
    },
    {
      id: "ram",
      label: "RAM",
      value: candidate.identity.ram,
    },
    {
      id: "storage",
      label: "Storage",
      value: candidate.identity.storage,
    },
    {
      id: "connectivity",
      label: "Connectivity",
      value: candidate.identity.connectivity,
    },
  ];

  for (const field of identityFields) {
    const value = normalizeText(field.value, 500);

    if (value !== null) {
      specifications.push({
        id: field.id,
        label: field.label,
        value,
        unit: null,
        group: "Reported product identity",
        evidenceTier: "UNVERIFIED",
      });
    }
  }

  const warnings = [
    ...candidate.warnings,

    "Product identity is based on reported shopping listing information.",

    "Independent product evidence is not yet available.",

    "Reported prices are not independently verified.",
  ];

  if (
    description !== null ||
    additionalInformation.length > 0
  ) {
    warnings.push(
      "Product descriptions and additional listing information are provider-reported and unverified."
    );
  }

  if (candidate.hasMultipleSources === true) {
    warnings.push(
      "The provider reports multiple sources, but individual retailer offers have not yet been retrieved or verified."
    );
  }

  return {
    id: candidate.id,
    title: candidate.title,
    brand: candidate.identity.brand,

    category: null,

    description,

    additionalInformation,

    identity: candidate.identity,

    images,
    specifications,

    listings: [
      {
        id: candidate.id,
        title: candidate.title,
        retailer: candidate.retailer,
        pricing: candidate.pricing,
        condition: candidate.condition,
        match: candidate.match,
        productUrl: candidate.productUrl,

        deliveryInformation: normalizeText(
          candidate.deliveryInformation,
          1000
        ),

        hasMultipleSources:
          typeof candidate.hasMultipleSources === "boolean"
            ? candidate.hasMultipleSources
            : null,

        retrievedAt: candidate.retrievedAt,
        verificationStatus: "UNVERIFIED",
        eligibleForPriceComparison: false,
      },
    ],

    evidence: [],

    rating: candidate.rating,
    reviewCount: candidate.reviewCount,

    verificationStatus: "UNVERIFIED",
    origin: "LIVE_DISCOVERY",

    isSample: false,
    retrievedAt: candidate.retrievedAt,

    warnings: [...new Set(warnings)],
  };
}
