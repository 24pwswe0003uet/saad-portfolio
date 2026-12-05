import { useCallback, useEffect, useState } from "react";
import { STATIONS, type StationId, type ViewId } from "./views";
import { Menu, BottomNav } from "../components/Menu";
import { Panel } from "../components/Panel";
import { ControlsGuide } from "../components/ControlsGuide";
import { WorldScene } from "../world/WorldScene";
import { useViewport } from "../ui/ViewportProvider";
import { useContent } from "../content/useContent";
import { useWorldState } from "../state/worldStore";
import { attachKeyboard } from "../input/keyboard";
import { subscribeEvent, subscribeIntent } from "../input/actionBus";
import type { QualityTier } from "../contracts/types";

interface WorldViewProps {
  onNavigate: (view: ViewId) => void;
}

export function WorldView({ onNavigate }: WorldViewProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [announcement, setAnnouncement] = useState("");

  const { isMobile } = useViewport();
  const content = useContent();
  const {
    state,
    goToStation,
    returnToHub,
    setQuality,
    setReady,
    setTransitionEnd,
  } = useWorldState();

  // Mount the shared keyboard adapter once; it emits intents on the action bus.
  useEffect(() => attachKeyboard(), []);

  // Intent wiring: shortcuts drive the same state as the visible controls.
  useEffect(() => {
    return subscribeIntent((intent) => {
      switch (intent.type) {
        case "toggleMenu":
          setIsMenuOpen((open) => !open);
          break;
        case "showControls":
          setShowControls(true);
          break;
        case "back":
          // Exactly one close per Escape: panel takes priority over the menu.
          if (state.activeStation !== null) {
            returnToHub();
          } else {
            setIsMenuOpen(false);
          }
          break;
        default:
          break;
      }
    });
  }, [state.activeStation, returnToHub]);

  // Event wiring: close the transition flag and announce world changes.
  useEffect(() => {
    return subscribeEvent((event) => {
      switch (event.type) {
        case "camera:transitionEnd":
          setTransitionEnd();
          break;
        case "station:arrived": {
          const station = STATIONS.find((entry) => entry.id === event.id);
          setAnnouncement(
            `Arrived at ${station ? station.label : event.id} station`
          );
          break;
        }
        case "quality:changed":
          setAnnouncement(`Rendering quality set to ${event.tier}`);
          break;
        default:
          break;
      }
    });
  }, [setTransitionEnd]);

  const handleStation = useCallback(
    (id: StationId) => {
      goToStation(id);
    },
    [goToStation]
  );

  const handleClosePanel = useCallback(() => {
    returnToHub();
  }, [returnToHub]);

  const handleQualityDetected = useCallback(
    (tier: QualityTier) => {
      setQuality(tier);
      setAnnouncement(`Rendering quality set to ${tier}`);
      // If quality is classic, redirect to classic view
      if (tier === "classic") {
        onNavigate("classic");
      }
    },
    [setQuality, onNavigate]
  );

  return (
    <div className="relative min-h-[100lvh]">
      <a
        href="#world-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-16 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] focus:text-[var(--color-surface)]"
      >
        Skip to main content
      </a>

      {/* Polite live region: station arrival and quality changes */}
      <div
        data-testid="world-announcer"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      {/* Menu */}
      <Menu
        currentView="world"
        currentStation={state.activeStation}
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        onNavigate={onNavigate}
        onStation={handleStation}
      />

      {/* Help button */}
      <button
        onClick={() => setShowControls(true)}
        aria-label="Show controls guide"
        className="fixed top-4 right-4 z-50 w-11 h-11 flex items-center justify-center rounded-sm bg-[var(--color-surface-overlay)] border border-[var(--color-border)] font-mono text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
      >
        ?
      </button>

      {/* Three.js Canvas */}
      <div
        id="world-content"
        className="fixed inset-0 touch-pan-y"
        tabIndex={-1}
        aria-busy={state.isTransitioning}
      >
        <WorldScene
          quality={state.quality}
          activeStation={state.activeStation}
          
          onStationSelect={handleStation}
          onReady={setReady}
          onQualityDetected={handleQualityDetected}
        />
      </div>

      
      <Panel
        stationId="education"
        isOpen={state.activeStation === "education"}
        onClose={handleClosePanel}
      >
        <div className="space-y-4">
          <div className="p-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-sm">
            <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] mb-2">INSTITUTION</p>
            <p className="text-[var(--color-text-primary)]">{content.profile.education.institution}</p>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">{content.profile.education.degree} - {content.profile.education.field}</p>
          </div>
        </div>
      </Panel>

      <Panel
        stationId="experience"
        isOpen={state.activeStation === "experience"}
        onClose={handleClosePanel}
      >
        <div className="space-y-4">
          <p className="text-[var(--color-text-secondary)]">__PLACEHOLDER__</p>
        </div>
      </Panel>
      {/* Mobile bottom nav */}
      {isMobile && (
        <BottomNav
          currentStation={state.activeStation}
          onStation={handleStation}
        />
      )}

      {/* Controls guide overlay */}
      <ControlsGuide
        isVisible={showControls}
        onDismiss={() => setShowControls(false)}
      />

      {/* Station panels - same content as P2 but driven by world state */}
      <Panel
        stationId="about"
        isOpen={state.activeStation === "about"}
        onClose={handleClosePanel}
      >
        <p>{content.profile.bio}</p>
        <div className="mt-4 space-y-2">
          <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)]">
            EDUCATION
          </p>
          <p>{content.profile.education.institution}</p>
          <p className="text-sm text-[var(--color-text-muted)]">
            {content.profile.education.degree} -{" "}
            {content.profile.education.field}
          </p>
        </div>
      </Panel>

      <Panel
        stationId="skills"
        isOpen={state.activeStation === "skills"}
        onClose={handleClosePanel}
      >
        <div className="space-y-6">
          {content.skills.map((group) => (
            <div key={group.name}>
              <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] mb-2">
                {group.name.toUpperCase()}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-sm text-[var(--color-text-secondary)]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        stationId="projects"
        isOpen={state.activeStation === "projects"}
        onClose={handleClosePanel}
      >
        <div className="space-y-6">
          {content.projects.map((project) => (
            <div
              key={project.id}
              className="p-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-sm"
            >
              <h3 className="font-display text-sm text-[var(--color-text-primary)] mb-2">
                {project.title}
              </h3>
              <p className="text-sm mb-3">{project.summary}</p>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-[10px] tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        stationId="contact"
        isOpen={state.activeStation === "contact"}
        onClose={handleClosePanel}
      >
        <div className="space-y-4">
          <a
            href={`mailto:${content.contact.email}`}
            className="inline-flex items-center gap-2 font-mono text-sm tracking-[var(--font-mono-letter-spacing)] text-[var(--color-secondary-accent)] hover:text-[var(--color-text-primary)] transition-colors duration-150"
          >
            {content.contact.email}
          </a>
          <div className="flex gap-4 mt-4">
            {content.links.github && (
              <a
                href={content.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150"
              >
                {"GITHUB >"}
              </a>
            )}
            {content.links.linkedin && (
              <a
                href={content.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150"
              >
                {"LINKEDIN >"}
              </a>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}
