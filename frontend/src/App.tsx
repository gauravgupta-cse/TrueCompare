import { lazy, Suspense, useState } from "react";
import { MotionConfig } from "motion/react";

import AppLayout from "./app/AppLayout";
import { useAppState } from "./app/useAppState";

import HomePage from "./home/HomePage";
import DiscoveryWorkspace from "./discovery/DiscoveryWorkspace";
import ProductDetailsPage from "./product/ProductDetailsPage";
import ComparisonWorkspace from "./comparison/ComparisonWorkspace";

import { createProductDetails } from "./product/product.types";

import type {
  ProductCandidate,
} from "./discovery/discovery.types";

import type {
  ComparisonSlot,
} from "./comparison/comparison.types";

import "./components/PhoneVisual.css";
import "./styles/responsive.css";

// Preserve the original V1 intelligence studio.
// Load only when the user opens demonstration mode.

const LegacyComparisonStudio = lazy(
  () => import("./LegacyComparisonStudio")
);

function App() {
  const controller = useAppState();

  const { state } = controller;

  const [demoMode, setDemoMode] =
    useState(false);

  const {
    activeView,
    discovery,
    productDetails,
    comparison,
  } = state;

  // ----------------------------------------
  // Navigation
  // ----------------------------------------

  function navigate(
    view: "HOME" | "DISCOVER" | "COMPARE" | "AI"
  ) {
    controller.navigate(view);

    controller.setAIPanelOpen(
      view === "AI"
    );
  }

  function handleExploreCategory(query: string) {
    controller.exploreCategory(query);
  }

  // ----------------------------------------
  // Product discovery
  // ----------------------------------------

  function handleViewProduct(
    candidate: ProductCandidate
  ) {
    const product =
      createProductDetails(candidate);

    controller.openProductDetails(
      product,
      "DISCOVER"
    );
  }

  function handleAddCandidate(
    candidate: ProductCandidate,
    slot: ComparisonSlot
  ) {
    const product =
      createProductDetails(candidate);

    controller.selectComparisonProduct(
      slot,
      product
    );
  }

  // ----------------------------------------
  // Comparison navigation
  // ----------------------------------------

  function handleSelectProduct(
    slot: ComparisonSlot
  ) {
    controller.setAIPanelOpen(false);

    controller.startProductSelection(slot);
  }

  function handleResetComparison() {
    controller.resetComparison();

    controller.setAIPanelOpen(false);
  }

  // ----------------------------------------
  // Legacy demonstration mode
  // ----------------------------------------

  function openDemoMode() {
    controller.setAIPanelOpen(false);

    setDemoMode(true);

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }

  function closeDemoMode() {
    setDemoMode(false);

    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }

  if (demoMode) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-dvh bg-[#F5F4EF]">
          <div
            className="
              flex flex-wrap items-center
              justify-between gap-3
              border-b border-[#DFE3DD]
              bg-[#142F32]
              px-4 py-3 text-white
            "
          >
            <div>
              <p className="text-xs font-bold">
                TrueCompare V1 Demonstration
              </p>

              <p className="mt-1 text-[11px] text-[#C8E5D5]">
                Original sample comparison
                and evidence intelligence.
              </p>
            </div>

            <button
              type="button"
              onClick={closeDemoMode}
              className="
                min-h-11 rounded-xl
                bg-[#C8E5D5]
                px-4 py-2 text-xs
                font-bold text-[#142F32]
                focus-visible:outline-2
                focus-visible:outline-white
              "
            >
              Back to TrueCompare V2
            </button>
          </div>

          <Suspense
            fallback={
              <div
                role="status"
                className="p-10 text-center text-sm"
              >
                Loading demonstration studio...
              </div>
            }
          >
            <LegacyComparisonStudio />
          </Suspense>
        </div>
      </MotionConfig>
    );
  }

  // ----------------------------------------
  // Primary V2 application
  // ----------------------------------------

  return (
    <MotionConfig reducedMotion="user">
      <AppLayout
        controller={{
          ...controller,
          navigate,
        }}
      >
        {/* Home page */}

        {activeView === "HOME" && (
          <>
            <HomePage
              onNavigate={navigate}
              onExplore={handleExploreCategory}
            />

            <DemoModeCard
              onOpen={openDemoMode}
            />
          </>
        )}

        {/* Keep discovery mounted to preserve
            search results and cooldown state. */}

        <div hidden={activeView !== "DISCOVER"}>
          <DiscoveryWorkspace
            query={discovery.query}
            onQueryChange={
              controller.setDiscoveryQuery
            }
            selectionTarget={
              discovery.selectionTarget
            }
            onCancelSelection={
              controller.cancelProductSelection
            }
            onViewDetails={handleViewProduct}
            onAddToCompare={handleAddCandidate}
            selectionError={
              comparison.selectionError
            }
          />
        </div>

        {/* Product details */}

        {activeView === "PRODUCT_DETAILS" &&
          productDetails.product && (
            <ProductDetailsPage
              product={productDetails.product}
              onBack={
                controller.closeProductDetails
              }
              onAddToCompare={(product, slot) =>
                controller.selectComparisonProduct(
                  slot,
                  product
                )
              }
              selectionTarget={
                discovery.selectionTarget
              }
              comparisonSelection={
                comparison.selection
              }
              selectionError={
                comparison.selectionError
              }
              onClearSelectionError={
                controller.clearSelectionError
              }
            />
          )}

        {/* Comparison and AI Studio */}

        {(activeView === "COMPARE" ||
          activeView === "AI") && (
          <>
            <ComparisonWorkspace
              selection={comparison.selection}
              priority={comparison.priority}
              onPriorityChange={
                controller.setComparisonPriority
              }
              onSelectProduct={
                handleSelectProduct
              }
              onRemoveProduct={
                controller.removeComparisonProduct
              }
              onSwapProducts={
                controller.swapComparisonProducts
              }
              onBack={() => navigate("DISCOVER")}
              aiPanelOpen={
                comparison.aiPanelOpen
              }
              onAIPanelOpenChange={
                controller.setAIPanelOpen
              }
              selectionWarnings={
                comparison.selectionWarnings
              }
              onResetComparison={
                handleResetComparison
              }
              supportedSamplePhoneIds={[]}
            />

            <DemoModeCard
              onOpen={openDemoMode}
            />
          </>
        )}
      </AppLayout>
    </MotionConfig>
  );
}

// ----------------------------------------
// Demonstration entry card
// ----------------------------------------

function DemoModeCard({
  onOpen,
}: {
  onOpen: () => void;
}) {
  return (
    <section
      className="
        mx-auto w-full max-w-7xl
        px-4 pb-10 sm:px-6 lg:px-8
      "
    >
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-5
          rounded-3xl border
          border-[#DFE3DD]
          bg-white p-5 sm:p-7
        "
      >
        <div className="min-w-0 max-w-xl">
          <span
            className="
              inline-flex rounded-full
              bg-[#F5E8CE]
              px-3 py-1
              text-[10px] font-bold
              uppercase tracking-wider
              text-[#85632B]
            "
          >
            Demonstration mode
          </span>

          <h2
            className="
              mt-3 text-xl font-bold
              tracking-tight text-[#142F32]
            "
          >
            Explore the Intelligence Engine
          </h2>

          <p
            className="
              mt-2 text-xs leading-relaxed
              text-[#687674] sm:text-sm
            "
          >
            Experience the original smartphone
            comparison studio, evidence explorer,
            scoring priorities and sample analysis.
            Demonstration information is separate
            from live product discovery.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="
            inline-flex min-h-12
            items-center justify-center
            gap-3 rounded-xl
            bg-[#142F32] px-5 py-3
            text-xs font-bold text-white
            transition-colors
            hover:bg-[#23484C]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#142F32]
          "
        >
          Launch Demo Studio

          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}

export default App;