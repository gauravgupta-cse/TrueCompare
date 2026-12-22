import { describe, it, expect } from "vitest";

import {
  validateComparisonSelection,
} from "./comparison.validation";

import {
  appReducer,
} from "./app.reducer";

import {
  createInitialAppState,
} from "./app.types";

import type {
  ProductDetails,
} from "../product/product.types";

import type {
  ComparisonSelection,
} from "../comparison/comparison.types";

// ----------------------------------------
// Test product factory
// ----------------------------------------

function createProduct(
  overrides: Partial<ProductDetails> = {}
): ProductDetails {
  return {
    id: "product-a",
    title: "Test Smartphone A",
    brand: "Test Brand",
    category: "SMARTPHONE",
    description: null,

    identity: {
      originalTitle: "Test Smartphone A",
      normalizedTitle: "test smartphone a",
      brand: "Test Brand",
      model: "Model A",
      edition: "Standard",
      ram: "8GB",
      storage: "128GB",
      connectivity: "5G",
      warnings: [],
    },

    images: [],
    specifications: [],
    listings: [],
    evidence: [],

    rating: null,
    reviewCount: null,

    verificationStatus: "VERIFIED",
    origin: "VALIDATED_CATALOG",

    isSample: false,
    retrievedAt: null,
    warnings: [],

    ...overrides,
  };
}

function createSelection(
  left: ProductDetails | null = null,
  right: ProductDetails | null = null
): ComparisonSelection {
  return {
    left,
    right,
  };
}

function createDifferentProduct(
  overrides: Partial<ProductDetails> = {}
): ProductDetails {
  return createProduct({
    id: "product-b",
    title: "Test Smartphone B",
    identity: null,
    ...overrides,
  });
}

// ----------------------------------------
// Comparison validation tests
// ----------------------------------------

describe("Comparison selection validation", () => {
  it("accepts the first product", () => {
    const result = validateComparisonSelection(
      createSelection(),
      "LEFT",
      createProduct()
    );

    expect(result.valid).toBe(true);
    expect(result.code).toBeNull();
    expect(result.warnings).toHaveLength(0);
  });

  it("accepts two different products", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct()
    );

    expect(result.valid).toBe(true);
    expect(result.code).toBeNull();
  });

  it("rejects the same product record", () => {
    const product = createProduct();

    const result = validateComparisonSelection(
      createSelection(product),
      "RIGHT",
      product
    );

    expect(result.valid).toBe(false);
    expect(result.code).toBe(
      "DUPLICATE_PRODUCT"
    );
  });

  it("rejects duplicate validated smartphone identities", () => {
    const first = createProduct();

    const second = createProduct({
      id: "different-record-id",
    });

    const result = validateComparisonSelection(
      createSelection(first),
      "RIGHT",
      second
    );

    expect(result.valid).toBe(false);
    expect(result.code).toBe(
      "DUPLICATE_IDENTITY"
    );
  });

  it("accepts different smartphone storage variants", () => {
    const first = createProduct();

    const second = createProduct({
      id: "product-b",

      identity: {
        ...first.identity!,
        storage: "256GB",
      },
    });

    const result = validateComparisonSelection(
      createSelection(first),
      "RIGHT",
      second
    );

    expect(result.valid).toBe(true);
  });

  it("rejects different product categories", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct({
        category: "LAPTOP",
      })
    );

    expect(result.valid).toBe(false);
    expect(result.code).toBe(
      "CATEGORY_MISMATCH"
    );
  });

  it("normalizes category names", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct({
        category: " smartphone ",
      })
    );

    expect(result.valid).toBe(true);
  });

  it("rejects mixed sample and real products", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct({
        isSample: true,
        origin: "SAMPLE_DATA",
        verificationStatus: "UNVERIFIED",
      })
    );

    expect(result.valid).toBe(false);
    expect(result.code).toBe(
      "MIXED_DATA_ORIGIN"
    );
  });

  it("accepts unknown category with a warning", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct({
        category: null,
      })
    );

    expect(result.valid).toBe(true);

    expect(
      result.warnings.some((warning) =>
        warning.includes("category")
      )
    ).toBe(true);
  });

  it("accepts unverified products with a warning", () => {
    const result = validateComparisonSelection(
      createSelection(createProduct()),
      "RIGHT",
      createDifferentProduct({
        verificationStatus: "UNVERIFIED",
        origin: "LIVE_DISCOVERY",
      })
    );

    expect(result.valid).toBe(true);

    expect(
      result.warnings.some((warning) =>
        warning.includes(
          "not independently verified"
        )
      )
    ).toBe(true);
  });

  it("does not reject matching unverified identities", () => {
    const first = createProduct({
      verificationStatus: "UNVERIFIED",
      origin: "LIVE_DISCOVERY",
    });

    const second = createProduct({
      id: "product-b",
      verificationStatus: "UNVERIFIED",
      origin: "LIVE_DISCOVERY",
    });

    const result = validateComparisonSelection(
      createSelection(first),
      "RIGHT",
      second
    );

    expect(result.valid).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("accepts two sample products with a warning", () => {
    const first = createProduct({
      isSample: true,
      origin: "SAMPLE_DATA",
      verificationStatus: "UNVERIFIED",
    });

    const second = createDifferentProduct({
      isSample: true,
      origin: "SAMPLE_DATA",
      verificationStatus: "UNVERIFIED",
    });

    const result = validateComparisonSelection(
      createSelection(first),
      "RIGHT",
      second
    );

    expect(result.valid).toBe(true);

    expect(
      result.warnings.some((warning) =>
        warning.includes("demonstration data")
      )
    ).toBe(true);
  });
});

// ----------------------------------------
// Application reducer integration tests
// ----------------------------------------

describe("Comparison reducer integration", () => {
  it("stores a valid selected product", () => {
    const initialState =
      createInitialAppState();

    const product = createProduct();

    const state = appReducer(
      initialState,
      {
        type: "SELECT_COMPARISON_PRODUCT",
        slot: "LEFT",
        product,
      }
    );

    expect(
      state.comparison.selection.left
    ).toEqual(product);

    expect(
      state.comparison.selectionError
    ).toBeNull();

    expect(state.activeView).toBe("COMPARE");
  });

  it("preserves existing selection after invalid replacement", () => {
    const first = createProduct();

    const second = createDifferentProduct();

    let state = createInitialAppState();

    state = appReducer(state, {
      type: "SELECT_COMPARISON_PRODUCT",
      slot: "LEFT",
      product: first,
    });

    state = appReducer(state, {
      type: "SELECT_COMPARISON_PRODUCT",
      slot: "RIGHT",
      product: second,
    });

    const previousSelection =
      state.comparison.selection;

    const invalidState = appReducer(
      state,
      {
        type: "SELECT_COMPARISON_PRODUCT",
        slot: "RIGHT",
        product: first,
      }
    );

    expect(
      invalidState.comparison.selection
    ).toEqual(previousSelection);

    expect(
      invalidState.comparison.selectionError
    ).not.toBeNull();
  });

  it("resets both selected products and validation feedback", () => {
    let state = createInitialAppState();

    state = appReducer(state, {
      type: "SELECT_COMPARISON_PRODUCT",
      slot: "LEFT",
      product: createProduct(),
    });

    state = appReducer(state, {
      type: "RESET_COMPARISON",
    });

    expect(
      state.comparison.selection.left
    ).toBeNull();

    expect(
      state.comparison.selection.right
    ).toBeNull();

    expect(
      state.comparison.selectionError
    ).toBeNull();

    expect(
      state.comparison.selectionWarnings
    ).toHaveLength(0);
  });
});