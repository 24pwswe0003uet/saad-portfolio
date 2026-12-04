import { useEffect, useRef, type ReactNode } from "react";
import type { StationId } from "../app/views";
import { STATIONS } from "../app/views";

interface PanelProps {
  stationId: StationId;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Panel({ stationId, isOpen, onClose, children }: PanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const station = STATIONS.find((s) => s.id === stationId);

  // Focus trap and escape handling
  useEffect(() => {
    if (!isOpen) return;

    // Store the element that opened the panel
    triggerRef.current = document.activeElement as HTMLElement;

    // Focus the panel
    panelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      // Return focus to trigger
      triggerRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen || !station) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`panel-title-${stationId}`}
        tabIndex={-1}
        className="
          fixed z-50 bg-[var(--color-surface-raised)] border border-[var(--color-border)]
          rounded-sm overflow-y-auto
          transition-all duration-300
          
          /* Mobile: near full screen */
          inset-4
          
          /* Desktop: centered constrained */
          sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2
          sm:max-w-[640px] sm:w-[90vw] sm:max-h-[80vh]
        "
        style={{ overscrollBehavior: "contain" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 sm:p-8 border-b border-[var(--color-border)]">
          <div>
            <span
              className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] block mb-2"
              aria-hidden="true"
            >
              {station.number} / {station.label}
            </span>
            <h2
              id={`panel-title-${stationId}`}
              className="font-display text-xl sm:text-2xl text-[var(--color-text-primary)]"
            >
              {station.label === "ABOUT"
                ? "PROFILE CORE"
                : station.label === "SKILLS"
                  ? "SKILL ARRAY"
                  : station.label === "PROJECTS"
                    ? "PROJECT VAULT"
                    : "SIGNAL RELAY"}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="w-11 h-11 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)] -mt-1 -mr-1"
          >
            <span className="font-mono text-xl">{"×"}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 font-body text-[var(--color-text-secondary)] leading-[var(--font-body-line-height)]">
          {children}
        </div>
      </div>
    </>
  );
}
