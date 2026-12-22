import {
  createInitialAppState,
} from "./app.types";

import type {
  AppState,
  AppAction,
} from "./app.types";

import {
  validateComparisonSelection,
} from "./comparison.validation";

// ----------------------------------------
// Global application reducer
// ----------------------------------------

export function appReducer(
  state: AppState,
  action: AppAction
): AppState {
  switch (action.type) {
    // ------------------------------------
    // Navigate between main pages
    // ------------------------------------

    case "NAVIGATE":
      return {
        ...state,

        activeView: action.view,

        discovery: {
          ...state.discovery,
          selectionTarget: null,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Explore homepage category
    // ------------------------------------

    case "EXPLORE_CATEGORY":
      return {
        ...state,

        activeView: "DISCOVER",

        discovery: {
          query: action.query.trim(),
          selectionTarget: null,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Update discovery query
    // ------------------------------------

    case "SET_DISCOVERY_QUERY":
      return {
        ...state,

        discovery: {
          ...state.discovery,
          query: action.query,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Open product details
    // ------------------------------------

    case "OPEN_PRODUCT_DETAILS":
      return {
        ...state,

        activeView: "PRODUCT_DETAILS",

        productDetails: {
          product: action.product,
          returnView: action.returnView,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Close product details
    // ------------------------------------

    case "CLOSE_PRODUCT_DETAILS":
      if (
        state.activeView !== "PRODUCT_DETAILS"
      ) {
        return state;
      }

      return {
        ...state,

        activeView:
          state.productDetails.returnView,

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Start selecting a comparison product
    // ------------------------------------

    case "START_PRODUCT_SELECTION":
      return {
        ...state,

        activeView: "DISCOVER",

        discovery: {
          ...state.discovery,
          selectionTarget: action.slot,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Cancel product selection
    // ------------------------------------

    case "CANCEL_PRODUCT_SELECTION":
      return {
        ...state,

        activeView: "COMPARE",

        discovery: {
          ...state.discovery,
          selectionTarget: null,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Add or replace comparison product
    // ------------------------------------

    case "SELECT_COMPARISON_PRODUCT": {
      const { slot, product } = action;

      const currentSelection =
        state.comparison.selection;

      const validation =
        validateComparisonSelection(
          currentSelection,
          slot,
          product
        );

      // Reject invalid selection without
      // changing the current products or page.

      if (!validation.valid) {
        return {
          ...state,

          comparison: {
            ...state.comparison,

            selectionError:
              validation.message ??
              "Unable to select this product.",
          },
        };
      }

      // Accept valid selection.

      const updatedSelection =
        slot === "LEFT"
          ? {
              ...currentSelection,
              left: product,
            }
          : {
              ...currentSelection,
              right: product,
            };

      return {
        ...state,

        activeView: "COMPARE",

        discovery: {
          ...state.discovery,
          selectionTarget: null,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },

        comparison: {
          ...state.comparison,

          selection: updatedSelection,

          selectionError: null,

          selectionWarnings: [
            ...validation.warnings,
          ],
        },
      };
    }

    // ------------------------------------
    // Clear selection error
    // ------------------------------------

    case "CLEAR_SELECTION_ERROR":
      if (
        state.comparison.selectionError === null
      ) {
        return state;
      }

      return {
        ...state,

        comparison: {
          ...state.comparison,
          selectionError: null,
        },
      };

    // ------------------------------------
    // Remove selected product
    // ------------------------------------

    case "REMOVE_COMPARISON_PRODUCT":
      return {
        ...state,

        comparison: {
          ...state.comparison,

          selection:
            action.slot === "LEFT"
              ? {
                  ...state.comparison.selection,
                  left: null,
                }
              : {
                  ...state.comparison.selection,
                  right: null,
                },

          selectionError: null,

          selectionWarnings: [],
        },
      };

    // ------------------------------------
    // Swap comparison products
    // ------------------------------------

    case "SWAP_COMPARISON_PRODUCTS":
      return {
        ...state,

        comparison: {
          ...state.comparison,

          selection: {
            left:
              state.comparison.selection.right,

            right:
              state.comparison.selection.left,
          },

          selectionError: null,
        },
      };

    // ------------------------------------
    // Update comparison priority
    // ------------------------------------

    case "SET_COMPARISON_PRIORITY":
      return {
        ...state,

        comparison: {
          ...state.comparison,
          priority: action.priority,
        },
      };

    // ------------------------------------
    // Toggle AI workspace
    // ------------------------------------

    case "SET_AI_PANEL_OPEN":
      return {
        ...state,

        comparison: {
          ...state.comparison,
          aiPanelOpen: action.open,
        },
      };

    // ------------------------------------
    // Reset comparison workspace
    // ------------------------------------

    case "RESET_COMPARISON":
      return {
        ...state,

        activeView: "COMPARE",

        comparison:
          createInitialAppState().comparison,

        discovery: {
          ...state.discovery,
          selectionTarget: null,
        },

        productDetails: {
          ...state.productDetails,
          product: null,
        },
      };

    // ------------------------------------
    // Default state
    // ------------------------------------

    default:
      return state;
  }
}