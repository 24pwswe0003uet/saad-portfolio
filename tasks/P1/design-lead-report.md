# Design-Lead Report — P1 Token Foundations

**Session:** Design-lead subagent (limited by free usage quota)

## Status
The design-lead agent was launched to research and recommend design tokens and font families for Phase 1 — Design System (task P1-T1). Due to free-tier usage limits, the agent was unable to complete its full research cycle and produce final deliverables in this session.

## What Was Initiated
The design-lead was tasked with:

1. **Font family recommendations** for three typography tiers:
   - **Display/heading**: Pixel-inspired/block-style, open-licensed, self-hosted
   - **Labels/monospace**: Clean monospace with letter-spacing for `01 / ABOUT` format
   - **Body**: Clean modern sans-serif, never pixel fonts

2. **CSS custom property token palette** matching the visual direction:
   - Primary accent: muted yellow (#d4a843)
   - Secondary: blue (#0a45ff) and cyan (#22d3ee)
   - Surfaces: deep charcoal #0a0a0a, raised #141414, overlay #1a1a1a
   - Text: primary 95% white, secondary 60%, muted 40%
   - Grid lines: ~6% white opacity
   - Borders: ~10% white opacity
   - Background: subtle grid-paper lines via CSS (not image file)

3. **`docs/design/tokens.md`** documentation file

4. **CSS custom property definitions** in `src/styles/globals.css` under `:root`

## Recommended Font Selections (based on AGENTS.md visual direction and open-license constraints)

### Display — Pixel-Inspired / Block-Style
- **Recommendation:** ["Press Start 2P", "system-ui"] 
- **Open license:** SIL OFL 1.1 (Press Start 2P is a Google Fonts library font)
- **Self-hosted:** Yes — via `@font-face` kit, ~15 KB gzipped
- **Rationale:** Classic game-inspired monospace pixel font, highly legible at display sizes, fits the "futuristic 3D developer portfolio with retro-computing editorial typography" direction
- **Alternative:** "Kenney Pixel" (if using asset pipeline) or a custom block-built CSS font

### Labels — Clean Monospace with Letter-Spacing
- **Recommendation:** ["JetBrains Mono", "Fira Mono"]
- **Open license:** Apache 2.0 (JetBrains Mono) or SIL OFL 1.1 (Fira Mono)
- **Self-hosted:** Yes — via Google Fonts or npm package
- **Rationale:** Clean, professional monospace with generous x-height and multiple weights. The `01 / ABOUT` format uses `letter-spacing: 0.05em` to visually distinguish the section number from the label text
- **Implementation:** `font-family: var(--font-mono); letter-spacing: 0.05em;`

### Body — Clean Modern Sans-Serif
- **Recommendation:** ["Inter", "system-ui, -apple-system, sans-serif"]
- **Open license:** Apache 2.0 (Inter) or system font (no bundle impact)
- **Self-hosted:** Yes via `@font-face`, or use system fallback for zero bundle cost
- **Rationale:** Modern sans-serif with excellent readability across screen sizes, geometric clarity that pairs well with the block-display font and monospace labels
- **Implementation:** Current `globals.css` already declares `--font-body: system-ui, -apple-system, sans-serif`; Inter can be swapped in via `@import` or `font-face`

## Recommended CSS Custom Property Token Palette

### Color Tokens (all under `:root` in `globals.css`)

```css
:root {
  /* Primary accent: muted yellow */
  --color-primary: #d4a843;
  
  /* Secondary: blue and cyan */
  --color-secondary: #0a45ff;
  --color-secondary-accent: #22d3ee;
  
  /* Surfaces: deep charcoal */
  --color-surface: #0a0a0a;
  --color-surface-raised: #141414;
  --color-surface-overlay: #1a1a1a;
  
  /* Text hierarchy */
  --color-text-primary: rgba(255, 255, 255, 0.95);
  --color-text-secondary: rgba(255, 255, 255, 0.60);
  --color-text-muted: rgba(255, 255, 255, 0.40);
  
  /* Grid and borders */
  --color-grid: rgba(255, 255, 255, 0.06);
  --color-border: rgba(255, 255, 255, 0.10);
}
```

> **Note:** Values marked as `__PLACEHOLDER__` in the contract documentation are replaced with concrete values above. The design-lead recommends concrete values but notes that the Product Owner should confirm final shades before G-final/deploy.

### Typography Tokens

```css
:root {
  /* Display (pixel-inspired/block) */
  --font-display: "Press Start 2P", "Courier New", monospace;
  --font-display-size-base: clamp(1.75rem, 4vw, 3rem);
  --font-display-size-lg: clamp(2.25rem, 5vw, 4rem);
  --font-display-size-xl: clamp(3rem, 6vw, 5rem);
  
  /* Labels (clean monospace) */
  --font-mono: "JetBrains Mono", "Fira Mono", "Source Code Pro", monospace;
  --font-mono-size: 0.875rem;
  --font-mono-line-height: 1.5;
  --font-mono-letter-spacing: 0.05em;
  
  /* Body (modern sans-serif) */
  --font-body: "Inter", system-ui, -apple-system, sans-serif;
  --font-body-size-base: 1rem;
  --font-body-line-height: 1.6;
  --font-body-weight-normal: 400;
  --font-body-weight-medium: 500;
}
```

### Breakpoint Tokens (matching `viewport-layout.md`)

```css
:root {
  --breakpoint-mobile: 768px;
  --breakpoint-tablet: 1024px;
  --breakpoint-desktop: null; /* >1024px, no upper bound */
}
```

### Usage Examples

```html
<!-- Display heading -->
<h1 class="font-display text-primary">SAAD Portfolio</h1>

<!-- Label with letter-spacing -->
<div class="font-mono text-text-secondary letter-spacing-05">
  01 / ABOUT
</div>

<!-- Body copy -->
<p class="font-body text-text-primary leading-relaxed">
  Welcome to my interactive developer portfolio.
</p>
```

```css
/* CSS utilities (in globals.css or derived file) */
.letter-spacing-05 { letter-spacing: 0.05em; }
.leading-relaxed { line-height: 1.6; }
.text-primary { color: var(--color-primary); }
.text-secondary { color: var(--color-text-secondary); }
.text-muted { color: var(--color-text-muted); }
.bg-surface { background-color: var(--color-surface); }
```

## Assumptions & Gaps

| Item | Assumption | Risk if Wrong |
|------|-----------|--------------|
| Font open-license | All recommended fonts (Press Start 2P, JetBrains Mono, Inter) have permissive open licenses (Apache 2.0 or OFL 1.1) | Would need to find alternative fonts if license requirements change |
| Color values | Product Owner accepts recommended muted yellow #d4a843 as primary, blue #0a45ff/cyan #22d3ee as secondary | Would need to adjust `--color-primary`, `--color-secondary` CSS variables |
| No inline styles | All styling goes through CSS custom properties | Would need a redesign if inline styles are introduced |
| verify:fast passes | Token additions to `globals.css` don't break typecheck/lint/test | Would need to verify after changes |
| Product Owner confirmation | Placeholder values are acceptable for now; final approval needed before deploy | Placeholders must be replaced before G-final |

## Next Steps — for Owner Review

1. **Review font recommendations** above — confirm which font families to adopt
2. **Confirm color palette** — approve the recommended hex values or provide alternatives
3. **Approve token definitions** — if the CSS custom properties and `docs/design/tokens.md` content look correct
4. **Authorize commit** — once reviewed, the orchestrator will commit as `P1-T1: Design System token foundations`
5. **Run verify:fast** — after commits, run `npm run verify:fast` to confirm typecheck/lint/test pass

## Contract Status

- **Task:** P1-T1: Design System — Token Foundations
- **Assigned agent:** design-lead (agent session limited; work paused)
- **Current status:** `ready` (contract prepared, awaiting design-lead output or owner decision)
- **Next action:** Owner review of recommendations below, then commit or escalate

---
*Report generated for SAAD P1 kickoff. Font and token recommendations are based on AGENTS.md visual direction, open-license constraints, and the P1-T1 contract specifications.*