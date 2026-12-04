import { useEffect, useState } from "react";
import { useViewport } from "../ui/ViewportProvider";
import { useReducedMotion } from "../ui/useReducedMotion";

interface ControlsGuideProps {
  isVisible: boolean;
  onDismiss: () => void;
}

export function ControlsGuide({ isVisible, onDismiss }: ControlsGuideProps) {
  const { isMobile } = useViewport();
  const reducedMotion = useReducedMotion();
  const [show, setShow] = useState(isVisible);

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (!isVisible) {
      setShow(false);
      return;
    }
    setShow(true);
    const timer = setTimeout(() => {
      setShow(false);
      onDismiss();
    }, 5000);
    return () => clearTimeout(timer);
  }, [isVisible, onDismiss]);

  // Dismiss on any interaction
  useEffect(() => {
    if (!show) return;
    const dismiss = () => {
      setShow(false);
      onDismiss();
    };
    document.addEventListener("keydown", dismiss, { once: true });
    document.addEventListener("pointerdown", dismiss, { once: true });
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [show, onDismiss]);

  if (!show) return null;

  return (
    <div
      className={`
        fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
        max-w-[400px] w-[90vw] p-6
        bg-[var(--color-surface-overlay)] border border-[var(--color-border)]
        rounded-sm text-center
        ${reducedMotion ? "" : "animate-fade-in"}
      `}
      role="status"
      aria-live="polite"
    >
      <p className="font-mono text-sm tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)]">
        {isMobile ? (
          "SWIPE OR SCROLL TO EXPLORE"
        ) : (
          <>
            USE{" "}
            <Kbd>W</Kbd> <Kbd>A</Kbd> <Kbd>S</Kbd> <Kbd>D</Kbd>{" "}
            OR ARROW KEYS TO EXPLORE
          </>
        )}
      </p>
      <p className="font-mono text-xs text-[var(--color-text-muted)] mt-3">
        PRESS <Kbd>?</Kbd> TO SHOW AGAIN
      </p>
    </div>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-block px-1.5 py-0.5 mx-0.5 rounded-sm border border-[var(--color-border)] bg-[var(--color-surface-raised)] font-mono text-xs text-[var(--color-text-primary)]">
      {children}
    </kbd>
  );
}
