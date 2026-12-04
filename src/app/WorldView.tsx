import { useCallback, useState } from "react";
import { type StationId, type ViewId } from "./views";
import { Menu, BottomNav } from "../components/Menu";
import { Panel } from "../components/Panel";
import { ControlsGuide } from "../components/ControlsGuide";
import { useViewport } from "../ui/ViewportProvider";
import { useContent } from "../content/useContent";

interface WorldViewProps {
  onNavigate: (view: ViewId) => void;
}

export function WorldView({ onNavigate }: WorldViewProps) {
  const [activeStation, setActiveStation] = useState<StationId | null>(null);
  const [showControls, setShowControls] = useState(true);
  const { isMobile } = useViewport();
  const content = useContent();

  const handleStation = useCallback((id: StationId) => {
    setActiveStation(id);
  }, []);

  const handleClosePanel = useCallback(() => {
    setActiveStation(null);
  }, []);

  // Listen for ? key to show controls guide
  // (Full keyboard handling will be in P4 via world-engineer's input adapters)

  return (
    <div className="relative min-h-[100lvh]">
      <a
        href="#world-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-16 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] focus:text-[var(--color-surface)]"
      >
        Skip to main content
      </a>

      {/* Menu */}
      <Menu
        currentView="world"
        currentStation={activeStation}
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

      {/* 3D Canvas placeholder — replaced in P3 with actual Three.js scene */}
      <div
        id="world-content"
        role="img"
        aria-label="Interactive 3D portfolio environment. Use the menu or Classic View for full content access."
        tabIndex={-1}
        className="min-h-[100lvh] flex items-center justify-center"
      >
        <div className="text-center space-y-8">
          <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)]">
            3D WORLD — LOADING IN P3
          </p>

          {/* Station indicators */}
          <div className="flex gap-8 justify-center">
            {(
              [
                { id: "about" as const, label: "PROFILE CORE" },
                { id: "skills" as const, label: "SKILL ARRAY" },
                { id: "projects" as const, label: "PROJECT VAULT" },
                { id: "contact" as const, label: "SIGNAL RELAY" },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                onClick={() => handleStation(id)}
                className="flex flex-col items-center gap-2 group min-h-[44px] px-3 py-2 rounded-sm transition-colors duration-150 hover:bg-[var(--color-surface-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
              >
                <div
                  className={`w-3 h-3 rounded-full border border-[var(--color-border)] transition-colors duration-150 ${
                    activeStation === id
                      ? "bg-[var(--color-primary)]"
                      : "group-hover:bg-[var(--color-surface-raised)]"
                  }`}
                />
                <span className="font-mono text-[10px] tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)] transition-colors duration-150">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile bottom nav */}
      {isMobile && (
        <BottomNav currentStation={activeStation} onStation={handleStation} />
      )}

      {/* Controls guide overlay */}
      <ControlsGuide
        isVisible={showControls}
        onDismiss={() => setShowControls(false)}
      />

      {/* Station panels */}
      <Panel
        stationId="about"
        isOpen={activeStation === "about"}
        onClose={handleClosePanel}
      >
        <p>{content.profile.bio}</p>
        <div className="mt-4 space-y-2">
          <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)]">
            EDUCATION
          </p>
          <p>{content.profile.education.institution}</p>
          <p className="text-sm text-[var(--color-text-muted)]">
            {content.profile.education.degree} — {content.profile.education.field}
          </p>
        </div>
      </Panel>

      <Panel
        stationId="skills"
        isOpen={activeStation === "skills"}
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
        isOpen={activeStation === "projects"}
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
        isOpen={activeStation === "contact"}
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
                GITHUB ↗
              </a>
            )}
            {content.links.linkedin && (
              <a
                href={content.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150"
              >
                LINKEDIN ↗
              </a>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}
