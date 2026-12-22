import type {
  ProductDetails,
} from "../product/product.types";

import type {
  ComparisonSelection,
  ComparisonSlot,
} from "../comparison/comparison.types";

// ----------------------------------------
// Validation result types
// ----------------------------------------

export type SelectionErrorCode =
  | "DUPLICATE_PRODUCT"
  | "DUPLICATE_IDENTITY"
  | "MIXED_DATA_ORIGIN"
  | "CATEGORY_MISMATCH";

export interface SelectionValidationResult {
  valid: boolean;
  code: SelectionErrorCode | null;
  message: string | null;
  warnings: string[];
}

// ----------------------------------------
// Normalize identity values
// ----------------------------------------

function normalize(
  value: string | null | undefined
): string | null {
  if (!value) return null;

  const normalized = value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  return normalized || null;
}

// ----------------------------------------
// Check duplicate product identity
// ----------------------------------------

function hasMatchingIdentity(
  first: ProductDetails,
  second: ProductDetails
): boolean {
  // Unverified shopping listings are not
  // sufficient to confirm duplicate identity.

  if (
    first.origin !== "VALIDATED_CATALOG" ||
    second.origin !== "VALIDATED_CATALOG" ||
    first.verificationStatus !== "VERIFIED" ||
    second.verificationStatus !== "VERIFIED"
  ) {
    return false;
  }

  const firstIdentity = first.identity;
  const secondIdentity = second.identity;

  if (!firstIdentity || !secondIdentity) {
    return false;
  }

  const firstCategory = normalize(first.category);
  const secondCategory = normalize(second.category);

  if (
    firstCategory !== "smartphone" ||
    secondCategory !== "smartphone"
  ) {
    return false;
  }

  const fields = [
    "brand",
    "model",
    "edition",
    "ram",
    "storage",
    "connectivity",
  ] as const;

  // Every identity field must be present
  // and match before rejecting a duplicate.

  return fields.every((field) => {
    const firstValue = normalize(
      firstIdentity[field]
    );

    const secondValue = normalize(
      secondIdentity[field]
    );

    return (
      firstValue !== null &&
      secondValue !== null &&
      firstValue === secondValue
    );
  });
}

// ----------------------------------------
// Invalid selection result
// ----------------------------------------

function invalidSelection(
  code: SelectionErrorCode,
  message: string
): SelectionValidationResult {
  return {
    valid: false,
    code,
    message,
    warnings: [],
  };
}

// ----------------------------------------
// Validate comparison product selection
// ----------------------------------------

export function validateComparisonSelection(
  selection: ComparisonSelection,
  slot: ComparisonSlot,
  product: ProductDetails
): SelectionValidationResult {
  const oppositeProduct =
    slot === "LEFT"
      ? selection.right
      : selection.left;

  const warnings: string[] = [];

  // First product can be selected.

  if (!oppositeProduct) {
    return {
      valid: true,
      code: null,
      message: null,
      warnings,
    };
  }

  // Rule 1: Same product record.

  if (oppositeProduct.id === product.id) {
    return invalidSelection(
      "DUPLICATE_PRODUCT",
      "This product is already selected in the other comparison slot."
    );
  }

  // Rule 2: Sample and live data separation.

  if (
    oppositeProduct.isSample !==
    product.isSample
  ) {
    return invalidSelection(
      "MIXED_DATA_ORIGIN",
      "Sample products and real products cannot be compared together."
    );
  }

  // Rule 3: Product category compatibility.

  const oppositeCategory = normalize(
    oppositeProduct.category
  );

  const selectedCategory = normalize(
    product.category
  );

  if (
    oppositeCategory &&
    selectedCategory &&
    oppositeCategory !== selectedCategory
  ) {
    return invalidSelection(
      "CATEGORY_MISMATCH",
      "Choose products from the same category for a meaningful comparison."
    );
  }

  // Rule 4: Matching validated identity.

  if (
    hasMatchingIdentity(
      oppositeProduct,
      product
    )
  ) {
    return invalidSelection(
      "DUPLICATE_IDENTITY",
      "Both products have the same validated smartphone identity and variant."
    );
  }

  // Rule 5: Unknown category warning.

  if (
    !oppositeCategory ||
    !selectedCategory
  ) {
    warnings.push(
      "Product category compatibility has not been confirmed."
    );
  }

  // Rule 6: Unverified identity warning.

  if (
    oppositeProduct.verificationStatus !==
      "VERIFIED" ||
    product.verificationStatus !== "VERIFIED"
  ) {
    warnings.push(
      "Product identities are not independently verified. Different listings may represent the same product."
    );
  }

  // Rule 7: Sample comparison warning.

  if (
    oppositeProduct.isSample &&
    product.isSample
  ) {
    warnings.push(
      "This comparison uses demonstration data."
    );
  }

  return {
    valid: true,
    code: null,
    message: null,
    warnings,
  };
}