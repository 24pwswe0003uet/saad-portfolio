import type { ViewId } from "./views";

import { useContent } from "../content/useContent";

interface ClassicViewProps {
  onNavigate: (view: ViewId) => void;
}

export function ClassicView({ onNavigate }: ClassicViewProps) {
  const content = useContent();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-[var(--color-border)] px-6 py-4">
        <div className="max-w-[800px] mx-auto flex items-center justify-between">
          <h1 className="font-display text-lg text-[var(--color-text-primary)]">
            SAAD
          </h1>
          <button
            onClick={() => onNavigate("world")}
            className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors duration-150 min-h-[44px] flex items-center focus:outline-none focus:ring-2 focus:ring-[var(--color-secondary-accent)]"
          >
            3D VIEW
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-[800px] mx-auto px-6 py-12 space-y-16">
        <a
          href="#classic-content"
          className="sr-only focus:not-sr-only focus:block focus:px-4 focus:py-2 focus:bg-[var(--color-primary)] focus:text-[var(--color-surface)]"
        >
          Skip to main content
        </a>

        <div id="classic-content">
          {/* About */}
          <section className="space-y-4" aria-labelledby="about-heading">
            <SectionHeader number="01" label="ABOUT" id="about-heading" />
            <div className="font-body text-[var(--color-text-secondary)] leading-[var(--font-body-line-height)] space-y-4">
              <p className="text-lg text-[var(--color-text-primary)]">
                {content.profile.tagline}
              </p>
              <p>{content.profile.bio}</p>
              <div className="mt-6 p-4 border border-[var(--color-border)] rounded-sm">
                <p className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] mb-2">
                  EDUCATION
                </p>
                <p className="text-[var(--color-text-primary)]">
                  {content.profile.education.institution}
                </p>
                <p className="text-sm text-[var(--color-text-muted)]">
                  {content.profile.education.degree} -{" "}
                  {content.profile.education.field} ({content.profile.education.status})
                </p>
              </div>
            </div>
          </section>

          {/* Skills */}
          <section className="space-y-4 mt-16" aria-labelledby="skills-heading">
            <SectionHeader number="02" label="SKILLS" id="skills-heading" />
            <div className="space-y-6">
              {content.skills.map((group) => (
                <div key={group.name}>
                  <h3 className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] mb-3">
                    {group.name.toUpperCase()}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {group.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1.5 text-sm bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-sm text-[var(--color-text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Projects */}
          <section className="space-y-4 mt-16" aria-labelledby="projects-heading">
            <SectionHeader number="03" label="PROJECTS" id="projects-heading" />
            <div className="space-y-6">
              {content.projects.map((project) => (
                <article
                  key={project.id}
                  className="p-6 border border-[var(--color-border)] rounded-sm space-y-3"
                >
                  <h3 className="font-display text-sm text-[var(--color-text-primary)]">
                    {project.title}
                  </h3>
                  <p className="font-body text-sm text-[var(--color-text-secondary)] leading-[var(--font-body-line-height)]">
                    {project.summary}
                  </p>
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
                  <div className="flex gap-4 pt-2">
                    {project.links.repo && project.links.repo !== "__PLACEHOLDER__" && (
                      <a
                        href={project.links.repo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-secondary-accent)] hover:text-[var(--color-text-primary)]"
                      >
                        {"REPO >"}
                      </a>
                    )}
                    {project.links.demo && project.links.demo !== "__PLACEHOLDER__" && (
                      <a
                        href={project.links.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-secondary-accent)] hover:text-[var(--color-text-primary)]"
                      >
                        {"DEMO >"}
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Contact */}
          <section className="space-y-4 mt-16" aria-labelledby="contact-heading">
            <SectionHeader number="04" label="CONTACT" id="contact-heading" />
            <div className="space-y-4">
              <a
                href={`mailto:${content.contact.email}`}
                className="inline-flex items-center gap-2 font-mono text-sm tracking-[var(--font-mono-letter-spacing)] text-[var(--color-secondary-accent)] hover:text-[var(--color-text-primary)] transition-colors duration-150 min-h-[44px]"
              >
                {content.contact.email}
              </a>
              <div className="flex gap-6">
                {content.links.github && content.links.github !== "__PLACEHOLDER__" && (
                  <a
                    href={content.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150 min-h-[44px] flex items-center"
                  >
                    {"GITHUB >"}
                  </a>
                )}
                {content.links.linkedin && content.links.linkedin !== "__PLACEHOLDER__" && (
                  <a
                    href={content.links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150 min-h-[44px] flex items-center"
                  >
                    {"LINKEDIN >"}
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] px-6 py-6">
        <div className="max-w-[800px] mx-auto flex flex-wrap items-center gap-4 font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)]">
          <span>&copy; {content.profile.displayName}</span>
          {content.links.github && content.links.github !== "__PLACEHOLDER__" && (
            <a href={content.links.github} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-text-primary)]">
              {"GITHUB >"}
            </a>
          )}
          {content.links.linkedin && content.links.linkedin !== "__PLACEHOLDER__" && (
            <a href={content.links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-text-primary)]">
              {"LINKEDIN >"}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}

function SectionHeader({ number, label, id }: { number: string; label: string; id: string }) {
  return (
    <div className="border-b border-[var(--color-border)] pb-4">
      <span
        className="font-mono text-xs tracking-[var(--font-mono-letter-spacing)] text-[var(--color-text-muted)] block mb-2"
        aria-hidden="true"
      >
        {number} / {label}
      </span>
      <h2
        id={id}
        className="font-display text-xl sm:text-2xl text-[var(--color-text-primary)]"
      >
        {label}
      </h2>
    </div>
  );
}
