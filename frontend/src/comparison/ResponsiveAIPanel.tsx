import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";

interface ResponsiveAIPanelProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function ResponsiveAIPanel({
  open,
  onClose,
  children,
}: ResponsiveAIPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || !open) return;

    const media = window.matchMedia(
      "(min-width: 1280px)"
    );

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement;

    function syncLayout() {
      if (!dialog) return;

      if (media.matches) {
        if (dialog.open) dialog.close();

        dialog.show();

        document.body.style.overflow =
          previousOverflow;
      } else {
        if (dialog.open) dialog.close();

        dialog.showModal();

        document.body.style.overflow =
          "hidden";
      }
    }

    function handleCancel(event: Event) {
      event.preventDefault();
      closeRef.current();
    }

    syncLayout();

    media.addEventListener("change", syncLayout);

    dialog.addEventListener(
      "cancel",
      handleCancel
    );

    return () => {
      media.removeEventListener(
        "change",
        syncLayout
      );

      dialog.removeEventListener(
        "cancel",
        handleCancel
      );

      if (dialog.open) dialog.close();

      document.body.style.overflow =
        previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus({
          preventScroll: true,
        });
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="min-w-0 xl:sticky xl:top-24">
      <dialog
        ref={dialogRef}
        aria-label="TrueCompare AI panel"
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            !window.matchMedia(
              "(min-width: 1280px)"
            ).matches
          ) {
            onClose();
          }
        }}
        className="
          fixed inset-x-0 bottom-0 top-auto
          m-0 w-full max-w-none
          h-[85dvh] max-h-[85dvh]
          overflow-hidden
          rounded-t-[28px]
          border-0 bg-white p-0
          text-[#142F32]
          shadow-2xl

          backdrop:bg-[#142F32]/40
          backdrop:backdrop-blur-sm

          xl:static xl:m-0
          xl:h-[calc(100dvh-120px)]
          xl:max-h-[760px]
          xl:min-h-[440px]
          xl:rounded-[24px]
          xl:bg-transparent
          xl:shadow-none
        "
      >
        <div
          className="
            flex h-full min-h-0 min-w-0
            flex-col
            pb-[env(safe-area-inset-bottom)]
            xl:pb-0
          "
        >
          {/* Mobile sheet handle */}
          <div
            className="
              flex shrink-0 items-center
              justify-center py-3
              xl:hidden
            "
            aria-hidden="true"
          >
            <div
              className="
                h-1 w-10 rounded-full
                bg-[#DFE3DD]
              "
            />
          </div>

          {/* Existing AI assistant */}
          <div className="min-h-0 min-w-0 flex-1">
            {children}
          </div>
        </div>
      </dialog>
    </div>
  );
}