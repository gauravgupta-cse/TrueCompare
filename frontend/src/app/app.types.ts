import type {
  ProductDetails,
} from "../product/product.types";

import type {
  ComparisonSelection,
  ComparisonPriority,
  ComparisonSlot,
} from "../comparison/comparison.types";

// ----------------------------------------
// Application navigation
// ----------------------------------------

export type AppView =
  | "HOME"
  | "DISCOVER"
  | "PRODUCT_DETAILS"
  | "COMPARE"
  | "AI";

// ----------------------------------------
// Discovery context
// ----------------------------------------

export interface DiscoveryContext {
  query: string;

  selectionTarget: ComparisonSlot | null;
}

// ----------------------------------------
// Product details context
// ----------------------------------------

export interface ProductDetailsContext {
  product: ProductDetails | null;

  returnView: "DISCOVER" | "COMPARE" | "AI";
}

// ----------------------------------------
// Comparison context
// ----------------------------------------

export interface ComparisonContext {
  selection: ComparisonSelection;

  priority: ComparisonPriority;

  aiPanelOpen: boolean;

  selectionError: string | null;

  selectionWarnings: string[];
}

// ----------------------------------------
// Global application state
// ----------------------------------------

export interface AppState {
  activeView: AppView;

  discovery: DiscoveryContext;

  productDetails: ProductDetailsContext;

  comparison: ComparisonContext;
}

// ----------------------------------------
// Application actions
// ----------------------------------------

export type AppAction =
  | {
      type: "NAVIGATE";
      view: Exclude<AppView, "PRODUCT_DETAILS">;
    }
  | {
      type: "EXPLORE_CATEGORY";
      query: string;
    }
  | {
      type: "SET_DISCOVERY_QUERY";
      query: string;
    }
  | {
      type: "OPEN_PRODUCT_DETAILS";
      product: ProductDetails;
      returnView: "DISCOVER" | "COMPARE" | "AI";
    }
  | {
      type: "CLOSE_PRODUCT_DETAILS";
    }
  | {
      type: "START_PRODUCT_SELECTION";
      slot: ComparisonSlot;
    }
  | {
      type: "CANCEL_PRODUCT_SELECTION";
    }
  | {
      type: "SELECT_COMPARISON_PRODUCT";
      slot: ComparisonSlot;
      product: ProductDetails;
    }
  | {
      type: "CLEAR_SELECTION_ERROR";
    }
  | {
      type: "REMOVE_COMPARISON_PRODUCT";
      slot: ComparisonSlot;
    }
  | {
      type: "SWAP_COMPARISON_PRODUCTS";
    }
  | {
      type: "SET_COMPARISON_PRIORITY";
      priority: ComparisonPriority;
    }
  | {
      type: "SET_AI_PANEL_OPEN";
      open: boolean;
    }
  | {
      type: "RESET_COMPARISON";
    };

// ----------------------------------------
// Initial application state
// ----------------------------------------

export function createInitialAppState(): AppState {
  return {
    activeView: "HOME",

    discovery: {
      query: "",
      selectionTarget: null,
    },

    productDetails: {
      product: null,
      returnView: "DISCOVER",
    },

    comparison: {
      selection: {
        left: null,
        right: null,
      },

      priority: "EVERYDAY",

      aiPanelOpen: true,

      selectionError: null,

      selectionWarnings: [],
    },
  };
}