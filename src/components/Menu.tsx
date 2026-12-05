import { STATIONS, type StationId, type ViewId } from "../app/views";
import { useViewport } from "../ui/ViewportProvider";

interface MenuProps {
  currentView: ViewId;
  currentStation: StationId | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (view: ViewId) => void;
  onStation: (station: StationId) => void;
}

export function Menu({
  currentView,
  currentStation,
  isOpen,
  onOpenChange,
  onNavigate,
  onStation,
}: MenuProps) {
  const { isMobile } = useViewport();

  const menuContent = (
    <nav
      className="flex flex-col gap-1 p-4"
      role="navigation"
      aria-label="Main navigation"
    >
      {STATIONS.map((station) => (
        <button
          key={station.id}
          onClick={() => {
            onStation(station.id);
            if (isMobile) onOpenChange(false);
          }}
          aria-current={currentStation === station.id ? "true" : undefined}
          className={`
            font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-left
            px-4 py-3 min-h-[44px] rounded-sm transition-colors duration-150
            ${
              currentStation === station.id
                ? "text-[var(--color-text-primary)] border-l-2 border-[var(--color-primary)] bg-[var(--color-surface-raised)]"
                : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-raised)]"
            }
            focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]
          `}
        >
          {station.number} / {station.label}
        </button>
      ))}

      <div className="border-t border-[var(--color-border)] my-2" />

      <button
        onClick={() => {
          onNavigate(currentView === "classic" ? "world" : "classic");
          if (isMobile) onOpenChange(false);
        }}
        className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] px-4 py-3 min-h-[44px] text-left transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
      >
        {currentView === "classic" ? "3D VIEW" : "CLASSIC VIEW"}
      </button>
    </nav>
  );

  return (
    <>
      {/* Menu trigger */}
      <button
        onClick={() => onOpenChange(!isOpen)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        className="fixed top-4 left-4 z-50 w-11 h-11 flex items-center justify-center rounded-sm bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
      >
        <span className="font-mono text-lg">{isOpen ? "×" : "≡"}</span>
      </button>

      {/* Menu panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />
          {/* Panel */}
          <div
            className={`
              fixed z-50 bg-[var(--color-surface-overlay)] border-r border-[var(--color-border)]
              ${isMobile ? "inset-0" : "top-0 left-0 bottom-0 w-[280px]"}
            `}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="flex justify-end p-4">
              <button
                onClick={() => onOpenChange(false)}
                className="w-11 h-11 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
                aria-label="Close menu"
              >
                <span className="font-mono text-lg">{"×"}</span>
              </button>
            </div>
            {menuContent}
          </div>
        </>
      )}
    </>
  );
}

/** Bottom navigation bar for mobile in world view */
export function BottomNav({
  currentStation,
  onStation,
}: {
  currentStation: StationId | null;
  onStation: (station: StationId) => void;
}) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-surface-overlay)] border-t border-[var(--color-border)] pb-[env(safe-area-inset-bottom)]"
      aria-label="Station navigation"
    >
      <div className="flex justify-around items-center h-14">
        {STATIONS.map((station) => (
          <button
            key={station.id}
            onClick={() => onStation(station.id)}
            aria-current={currentStation === station.id ? "true" : undefined}
            className={`
              flex flex-col items-center gap-0.5 min-w-[44px] min-h-[44px] justify-center
              font-mono tracking-[var(--font-mono-letter-spacing)] transition-colors duration-150
              focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]
              ${
                currentStation === station.id
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              }
            `}
          >
            <span className="text-[10px]">{station.number}</span>
            <span className="text-[10px]">
              {station.label.slice(0, 3)}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
