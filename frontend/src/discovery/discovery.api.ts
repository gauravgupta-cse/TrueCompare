
import type {
  DiscoveryRequest,
  DiscoveryApiSuccess,
} from "./discovery.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 30_000;

export class DiscoveryApiException extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    code: string,
    status: number,
    retryAfterSeconds?: number
  ) {
    super(message);

    this.name = "DiscoveryApiException";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isSafeHttpsUrl(
  value: unknown
): boolean {
  if (typeof value !== "string") {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function isNullableHttpsUrl(
  value: unknown
): boolean {
  return value === null || isSafeHttpsUrl(value);
}

function isBoundedText(
  value: unknown,
  maxLength: number
): boolean {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

function isStringArray(
  value: unknown
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown) => typeof item === "string"
    )
  );
}

function isNonNegativeNumber(
  value: unknown
): boolean {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function isNullableText(
  value: unknown
): boolean {
  return value === null || typeof value === "string";
}

function hasValidAdditionalData(
  candidate: Record<string, unknown>
): boolean {
  const {
    imageUrls,
    description,
    additionalInformation,
    hasMultipleSources,
  } = candidate;

  const validImages =
    imageUrls === undefined ||
    (
      Array.isArray(imageUrls) &&
      imageUrls.length <= 20 &&
      imageUrls.every(isSafeHttpsUrl)
    );

  const validDescription =
    description === undefined ||
    description === null ||
    isBoundedText(description, 5000);

  const validInformation =
    additionalInformation === undefined ||
    (
      Array.isArray(additionalInformation) &&
      additionalInformation.length <= 50 &&
      additionalInformation.every(
        (item: unknown) =>
          isBoundedText(item, 1000)
      )
    );

  const validMultipleSources =
    hasMultipleSources === undefined ||
    hasMultipleSources === null ||
    typeof hasMultipleSources === "boolean";

  return (
    validImages &&
    validDescription &&
    validInformation &&
    validMultipleSources
  );
}

function isValidCandidate(
  candidate: unknown
): boolean {
  if (!isRecord(candidate)) {
    return false;
  }

  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    typeof candidate.title === "string" &&
    candidate.title.trim().length > 0 &&

    candidate.provider === "SERPAPI" &&

    isNullableText(candidate.providerProductId) &&

    candidate.verificationStatus === "UNVERIFIED" &&
    candidate.eligibleForPriceComparison === false &&
    candidate.isSample === false &&

    isRecord(candidate.retailer) &&
    isRecord(candidate.pricing) &&
    isRecord(candidate.condition) &&
    isRecord(candidate.identity) &&
    isRecord(candidate.match) &&

    isNullableHttpsUrl(candidate.productUrl) &&
    isNullableHttpsUrl(candidate.imageUrl) &&

    (
      candidate.rating === null ||
      (
        typeof candidate.rating === "number" &&
        Number.isFinite(candidate.rating) &&
        candidate.rating >= 0 &&
        candidate.rating <= 5
      )
    ) &&

    (
      candidate.reviewCount === null ||
      (
        typeof candidate.reviewCount === "number" &&
        Number.isInteger(candidate.reviewCount) &&
        candidate.reviewCount >= 0
      )
    ) &&

    isNullableText(candidate.deliveryInformation) &&

    typeof candidate.retrievedAt === "string" &&

    isStringArray(candidate.warnings) &&

    hasValidAdditionalData(candidate)
  );
}

function isSuccessResponse(
  value: unknown
): value is DiscoveryApiSuccess {
  if (!isRecord(value) || value.success !== true) {
    return false;
  }

  const { data, meta } = value;

  if (!isRecord(data) || !isRecord(meta)) {
    return false;
  }

  return (
    typeof data.query === "string" &&
    typeof data.normalizedQuery === "string" &&

    [
      "SUCCESS",
      "PARTIAL_SUCCESS",
      "NO_RESULTS",
      "UNAVAILABLE",
    ].includes(String(data.status)) &&

    Array.isArray(data.products) &&
    Array.isArray(data.candidates) &&
    Array.isArray(data.providers) &&

    isStringArray(data.warnings) &&

    typeof data.totalResults === "number" &&
    typeof data.totalCandidates === "number" &&

    data.totalResults === data.products.length &&
    data.totalCandidates === data.candidates.length &&

    typeof data.searchedAt === "string" &&

    isNonNegativeNumber(data.durationMs) &&

    ["HIT", "MISS", "COALESCED"]
      .includes(String(meta.cacheStatus)) &&

    isNonNegativeNumber(meta.responseTimeMs) &&

    data.candidates.every(isValidCandidate)
  );
}

export async function searchProducts(
  request: DiscoveryRequest,
  signal?: AbortSignal
): Promise<DiscoveryApiSuccess> {
  const query = request.query.trim();

  if (query.length < 2 || query.length > 500) {
    throw new DiscoveryApiException(
      "Enter a product name between 2 and 500 characters.",
      "INVALID_QUERY",
      400
    );
  }

  const timeoutController = new AbortController();

  const timeoutId = setTimeout(() => {
    timeoutController.abort();
  }, REQUEST_TIMEOUT_MS);

  const combinedSignal = signal
    ? AbortSignal.any([
        signal,
        timeoutController.signal,
      ])
    : timeoutController.signal;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/discovery/search`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...request,
          query,
          searchMode:
            request.searchMode ?? "PRODUCT_NAME",
          currency: "INR",
          country: "IN",
          limit: request.limit ?? 10,
        }),
        signal: combinedSignal,
        cache: "no-store",
      }
    );

    const payload: unknown = await response
      .json()
      .catch(() => null);

    if (!response.ok) {
      const error =
        isRecord(payload) && isRecord(payload.error)
          ? payload.error
          : {};

      const retryHeader =
        response.headers.get("Retry-After");

      const retryAfterSeconds =
        typeof error.retryAfterSeconds === "number"
          ? error.retryAfterSeconds
          : retryHeader && /^\d+$/.test(retryHeader)
            ? Number(retryHeader)
            : undefined;

      throw new DiscoveryApiException(
        typeof error.message === "string"
          ? error.message
          : "Product search failed. Please try again.",
        typeof error.code === "string"
          ? error.code
          : "DISCOVERY_REQUEST_FAILED",
        response.status,
        retryAfterSeconds
      );
    }

    if (!isSuccessResponse(payload)) {
      throw new DiscoveryApiException(
        "The server returned an invalid search response.",
        "INVALID_RESPONSE",
        502
      );
    }

    return payload;

  } catch (error: unknown) {
    if (signal?.aborted) {
      throw new DiscoveryApiException(
        "Search cancelled.",
        "SEARCH_CANCELLED",
        0
      );
    }

    if (timeoutController.signal.aborted) {
      throw new DiscoveryApiException(
        "Search took too long. Please try again.",
        "SEARCH_TIMEOUT",
        408
      );
    }

    if (error instanceof DiscoveryApiException) {
      throw error;
    }

    throw new DiscoveryApiException(
      "Unable to connect to the TrueCompare server.",
      "NETWORK_ERROR",
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
