import { useEffect } from "react";
import type { ReactNode } from "react";

import Navbar from "../home/Navbar";
import Footer from "../home/Footer";
import MobileNavigation from "../home/MobileNavigation";

import type { AppController } from "./useAppState";

import {
  getActiveNavigationView,
  getPageTitle,
  shouldShowFooter,
  shouldShowMobileNavigation,
} from "./app.navigation";

interface AppLayoutProps {
  controller: AppController;
  children: ReactNode;
}

export default function AppLayout({
  controller,
  children,
}: AppLayoutProps) {
  const { state, navigate } = controller;

  const activeNavigationView =
    getActiveNavigationView(state);

  const pageTitle = getPageTitle(state);

  const showFooter =
    shouldShowFooter(state.activeView);

  const showMobileNavigation =
    shouldShowMobileNavigation(state.activeView);

  const activeProductId =
    state.productDetails.product?.id;

  // Update browser tab title

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  // Reset scroll when changing pages

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [state.activeView, activeProductId]);

  return (
    <div
      className={`
        min-h-dvh
        flex flex-col
        bg-[#F5F4EF]
        text-[#202A2B]
        ${
          showMobileNavigation
            ? "pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0"
            : ""
        }
      `}
    >
      {/* Accessibility shortcut */}

      <a
        href="#main-content"
        className="
          sr-only
          focus:not-sr-only
          focus:fixed
          focus:top-3
          focus:left-3
          focus:z-[100]
          focus:rounded-xl
          focus:bg-[#142F32]
          focus:px-4
          focus:py-3
          focus:text-white
        "
      >
        Skip to main content
      </a>

      {/* Global navbar */}

      <Navbar
        activeView={activeNavigationView}
        onNavigate={navigate}
      />

      {/* Active page */}

      <main
        id="main-content"
        tabIndex={-1}
        className="min-w-0 flex-1"
      >
        {children}
      </main>

      {/* Conditional footer */}

      {showFooter && (
        <Footer onNavigate={navigate} />
      )}

      {/* Mobile bottom navigation */}

      {showMobileNavigation && (
        <MobileNavigation
          activeView={activeNavigationView}
          onNavigate={navigate}
        />
      )}
    </div>
  );
}