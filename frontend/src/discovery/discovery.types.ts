
export type Retailer =
  | "AMAZON"
  | "FLIPKART"
  | "MYNTRA"
  | "CROMA"
  | "RELIANCE_DIGITAL"
  | "VIJAY_SALES"
  | "OFFICIAL_STORE"
  | "OTHER";

export type SearchMode =
  | "PRODUCT_NAME"
  | "PRODUCT_URL"
  | "AI_QUERY";

export type DiscoveryStatus =
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "NO_RESULTS"
  | "UNAVAILABLE";

export type ProviderStatus =
  | "SUCCESS"
  | "NO_RESULTS"
  | "UNAVAILABLE"
  | "NOT_CONFIGURED"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "ERROR";

export type MatchStatus =
  | "POSSIBLE"
  | "UNVERIFIED"
  | "MISMATCH";

export type PriceStatus =
  | "AVAILABLE"
  | "MISSING"
  | "INVALID"
  | "UNSUPPORTED_CURRENCY"
  | "INSTALLMENT"
  | "INCONSISTENT"
  | "AMBIGUOUS";

export type ProductCondition =
  | "NEW"
  | "REFURBISHED"
  | "USED"
  | "UNKNOWN";

export type CacheStatus =
  | "HIT"
  | "MISS"
  | "COALESCED";

export interface DiscoveryRequest {
  query: string;
  searchMode?: SearchMode;
  category?: string;
  retailers?: Retailer[];
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  currency?: "INR";
  country?: "IN";
}

export interface CandidateRetailer {
  retailer: Retailer;
  retailerName: string;
  isRecognized: boolean;
}

export interface CandidatePrice {
  price: number | null;
  originalPrice: number | null;
  currency: "INR" | null;
  discountPercentage: number | null;
  status: PriceStatus;
  rawPrice: string | null;
  warnings: string[];
}

export interface CandidateCondition {
  condition: ProductCondition;
  evidence: string[];
  warnings: string[];
}

export interface CandidateIdentity {
  originalTitle: string;
  normalizedTitle: string;
  brand: string | null;
  model: string | null;
  edition: string | null;
  ram: string | null;
  storage: string | null;
  connectivity: string | null;
  warnings: string[];
}

export interface MatchFactor {
  field: string;
  expected: string | null;
  actual: string | null;
  status: "MATCH" | "MISMATCH" | "UNKNOWN";
}

export interface CandidateMatch {
  status: MatchStatus;
  score: number;
  factors: MatchFactor[];
  reasons: string[];
  missingFields: string[];
}

export interface ProductCandidate {
  id: string;
  provider: "SERPAPI";
  providerProductId: string | null;

  title: string;

  retailer: CandidateRetailer;
  pricing: CandidatePrice;
  condition: CandidateCondition;
  identity: CandidateIdentity;
  match: CandidateMatch;

  productUrl: string | null;
  imageUrl: string | null;

  // Additional product images
  imageUrls?: string[];

  // Unverified provider-reported description
  description?: string | null;

  // Additional listing information
  additionalInformation?: string[];

  // Provider-reported multiple sources indicator
  hasMultipleSources?: boolean | null;

  rating: number | null;
  reviewCount: number | null;
  deliveryInformation: string | null;

  retrievedAt: string;

  verificationStatus: "UNVERIFIED";
  eligibleForPriceComparison: false;
  isSample: false;

  warnings: string[];
}

export interface DiscoveryProviderResult {
  providerId: string;
  providerName: string;
  retailer: Retailer | null;
  status: ProviderStatus;
  resultCount: number;
  candidateCount: number;
  durationMs: number;
  message: string | null;
}

export interface DiscoveryResponse {
  query: string;
  normalizedQuery: string;
  status: DiscoveryStatus;

  products: unknown[];
  candidates: ProductCandidate[];
  providers: DiscoveryProviderResult[];

  totalResults: number;
  totalCandidates: number;

  searchedAt: string;
  durationMs: number;
  warnings: string[];
}

export interface DiscoveryMeta {
  cacheStatus: CacheStatus;
  responseTimeMs: number;
}

export interface DiscoveryApiSuccess {
  success: true;
  data: DiscoveryResponse;
  meta: DiscoveryMeta;
}

export interface DiscoveryApiError {
  success: false;
  error: {
    code: string;
    message: string;
    retryAfterSeconds?: number;
    details?: {
      field: string;
      message: string;
    }[];
  };
}

export type DiscoveryApiResponse =
  | DiscoveryApiSuccess
  | DiscoveryApiError;

export type DiscoverySearchState =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "EMPTY"
  | "ERROR"
  | "RATE_LIMITED";
