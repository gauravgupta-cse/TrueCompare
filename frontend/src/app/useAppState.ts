import { useReducer, useCallback } from "react";

import {
  createInitialAppState,
} from "./app.types";

import type {
  AppView,
} from "./app.types";

import {
  appReducer,
} from "./app.reducer";

import type {
  ProductDetails,
} from "../product/product.types";

import type {
  ComparisonSlot,
  ComparisonPriority,
} from "../comparison/comparison.types";

export function useAppState() {
  const [state, dispatch] = useReducer(
    appReducer,
    undefined,
    createInitialAppState
  );

  // --------------------------------------
  // Navigation
  // --------------------------------------

  const navigate = useCallback(
    (view: Exclude<AppView, "PRODUCT_DETAILS">) => {
      dispatch({
        type: "NAVIGATE",
        view,
      });
    },
    []
  );

  // --------------------------------------
  // Discovery
  // --------------------------------------

  const exploreCategory = useCallback(
    (query: string) => {
      dispatch({
        type: "EXPLORE_CATEGORY",
        query,
      });
    },
    []
  );

  const setDiscoveryQuery = useCallback(
    (query: string) => {
      dispatch({
        type: "SET_DISCOVERY_QUERY",
        query,
      });
    },
    []
  );

  // --------------------------------------
  // Product details
  // --------------------------------------

  const openProductDetails = useCallback(
    (
      product: ProductDetails,
      returnView: "DISCOVER" | "COMPARE" | "AI" =
        "DISCOVER"
    ) => {
      dispatch({
        type: "OPEN_PRODUCT_DETAILS",
        product,
        returnView,
      });
    },
    []
  );

  const closeProductDetails = useCallback(() => {
    dispatch({
      type: "CLOSE_PRODUCT_DETAILS",
    });
  }, []);

  // --------------------------------------
  // Comparison selection
  // --------------------------------------

  const startProductSelection = useCallback(
    (slot: ComparisonSlot) => {
      dispatch({
        type: "START_PRODUCT_SELECTION",
        slot,
      });
    },
    []
  );

  const cancelProductSelection = useCallback(() => {
    dispatch({
      type: "CANCEL_PRODUCT_SELECTION",
    });
  }, []);

  const selectComparisonProduct = useCallback(
    (
      slot: ComparisonSlot,
      product: ProductDetails
    ) => {
      dispatch({
        type: "SELECT_COMPARISON_PRODUCT",
        slot,
        product,
      });
    },
    []
  );

  const clearSelectionError = useCallback(() => {
    dispatch({
      type: "CLEAR_SELECTION_ERROR",
    });
  }, []);

  const removeComparisonProduct = useCallback(
    (slot: ComparisonSlot) => {
      dispatch({
        type: "REMOVE_COMPARISON_PRODUCT",
        slot,
      });
    },
    []
  );

  const swapComparisonProducts = useCallback(() => {
    dispatch({
      type: "SWAP_COMPARISON_PRODUCTS",
    });
  }, []);

  // --------------------------------------
  // Comparison preferences
  // --------------------------------------

  const setComparisonPriority = useCallback(
    (priority: ComparisonPriority) => {
      dispatch({
        type: "SET_COMPARISON_PRIORITY",
        priority,
      });
    },
    []
  );

  const setAIPanelOpen = useCallback(
    (open: boolean) => {
      dispatch({
        type: "SET_AI_PANEL_OPEN",
        open,
      });
    },
    []
  );

  const resetComparison = useCallback(() => {
    dispatch({
      type: "RESET_COMPARISON",
    });
  }, []);

  // --------------------------------------
  // Derived application state
  // --------------------------------------

  const selectedProductCount =
    Number(
      state.comparison.selection.left !== null
    ) +
    Number(
      state.comparison.selection.right !== null
    );

  const isSelectingProduct =
    state.discovery.selectionTarget !== null;

  const hasBothProducts =
    selectedProductCount === 2;

  const selectionError =
    state.comparison.selectionError;

  const selectionWarnings =
    state.comparison.selectionWarnings;

  const hasSelectionError =
    selectionError !== null;

  const hasSelectionWarnings =
    selectionWarnings.length > 0;

  // --------------------------------------
  // Public application controller
  // --------------------------------------

  return {
    state,

    selectedProductCount,
    isSelectingProduct,
    hasBothProducts,

    selectionError,
    selectionWarnings,
    hasSelectionError,
    hasSelectionWarnings,

    navigate,

    exploreCategory,
    setDiscoveryQuery,

    openProductDetails,
    closeProductDetails,

    startProductSelection,
    cancelProductSelection,
    selectComparisonProduct,
    clearSelectionError,
    removeComparisonProduct,
    swapComparisonProducts,

    setComparisonPriority,
    setAIPanelOpen,
    resetComparison,
  };
}

export type AppController =
  ReturnType<typeof useAppState>;