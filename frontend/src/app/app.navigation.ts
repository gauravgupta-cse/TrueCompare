import type { AppState, AppView } from "./app.types";

import type {
  NavigationView,
} from "../home/Navbar";

// ----------------------------------------
// Resolve active navigation item
// ----------------------------------------

export function getActiveNavigationView(
  state: AppState
): NavigationView {
  if (state.activeView === "PRODUCT_DETAILS") {
    return state.productDetails.returnView;
  }

  return state.activeView;
}

// ----------------------------------------
// Page titles
// ----------------------------------------

const PAGE_TITLES: Record<AppView, string> = {
  HOME: "TrueCompare | Less Noise. More Clarity.",
  DISCOVER: "Discover Products | TrueCompare",
  PRODUCT_DETAILS: "Product Details | TrueCompare",
  COMPARE: "Comparison Studio | TrueCompare",
  AI: "AI Intelligence Studio | TrueCompare",
};

export function getPageTitle(
  state: AppState
): string {
  if (
    state.activeView === "PRODUCT_DETAILS" &&
    state.productDetails.product
  ) {
    return `${state.productDetails.product.title} | TrueCompare`;
  }

  return PAGE_TITLES[state.activeView];
}

// ----------------------------------------
// Navigation visibility
// ----------------------------------------

export function shouldShowFooter(
  view: AppView
): boolean {
  return (
    view === "HOME" ||
    view === "DISCOVER" ||
    view === "PRODUCT_DETAILS"
  );
}

export function shouldShowMobileNavigation(
  view: AppView
): boolean {
  return view !== "PRODUCT_DETAILS";
}