import { Button } from "../components/Button";


interface LandingViewProps {
  onEnter: () => void;
  onSkip: () => void;
  onClassic: () => void;
}

export function LandingView({ onEnter, onSkip, onClassic }: LandingViewProps) {
  return (
    <main className="relative min-h-[100lvh] flex flex-col items-center justify-center px-6">
      {/* Skip to content */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] focus:text-[var(--color-surface)]"
      >
        Skip to main content
      </a>

      {/* FluidType area ??? will be replaced with WebGL canvas in P3 */}
      <div className="text-center space-y-6 max-w-2xl" id="main-content">
        {/* Display heading */}
        <h1
          className="font-display text-[var(--color-text-primary)]"
          style={{ fontSize: "clamp(1.5rem, 5vw + 0.5rem, 3.5rem)" }}
        >
          SAAD
        </h1>

        {/* Subtitle */}
        <p
          className="font-mono tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] uppercase"
          style={{ fontSize: "clamp(0.625rem, 1vw + 0.25rem, 0.875rem)" }}
        >
          Interactive Digital Portfolio
        </p>

        {/* Tagline placeholder */}
        <p
          className="font-body text-[var(--color-text-muted)] max-w-md mx-auto"
          style={{
            fontSize: "clamp(0.875rem, 1.5vw + 0.25rem, 1.125rem)",
            lineHeight: "var(--font-body-line-height)",
          }}
        >
          A premium, game-inspired 3D developer portfolio
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Button variant="primary" onClick={onEnter}>
            ENTER
          </Button>
          <Button variant="ghost" onClick={onSkip}>
            SKIP
          </Button>
        </div>
      </div>

      {/* Classic view link */}
      <button
        onClick={onClassic}
        className="absolute bottom-8 left-8 font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)] min-h-[44px] flex items-center"
      >
        CLASSIC VIEW
      </button>
    </main>
  );
}
