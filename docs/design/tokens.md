# SAAD Design System ? Token Foundations

**Status:** Owner-approved 2026-12-04
**Attribution:** Design-lead research; orchestrator documentation

## Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| `--color-primary` | `#d4a843` | Muted yellow ? primary accent |
| `--color-secondary` | `#0a45ff` | Blue ? secondary accent |
| `--color-secondary-accent` | `#22d3ee` | Cyan ? tertiary accent, links |
| `--color-surface` | `#0a0a0a` | Deep charcoal ? primary background |
| `--color-surface-raised` | `#141414` | Cards, panels |
| `--color-surface-overlay` | `#1a1a1a` | Modals, overlays |
| `--color-text-primary` | `rgba(255,255,255,0.95)` | Headings, important text |
| `--color-text-secondary` | `rgba(255,255,255,0.60)` | Body text |
| `--color-text-muted` | `rgba(255,255,255,0.40)` | Captions, metadata |
| `--color-grid` | `rgba(255,255,255,0.06)` | Subtle grid-paper lines |
| `--color-border` | `rgba(255,255,255,0.10)` | Thin technical borders |

## Typography

### Display ? Press Start 2P
- License: SIL OFL 1.1
- Usage: Page headings, section titles, visual anchors
- CSS: `font-family: var(--font-display)`
- Self-hosted WOFF2 in `public/fonts/`

### Labels ? JetBrains Mono
- License: Apache 2.0
- Usage: Section numbers, nav labels, metadata (`01 / ABOUT`)
- CSS: `font-family: var(--font-mono); letter-spacing: var(--font-mono-letter-spacing)`
- Self-hosted WOFF2 in `public/fonts/`

### Body ? Inter
- License: Apache 2.0 (Inter) with system-ui fallback
- Usage: Body copy, descriptions, longer text
- CSS: `font-family: var(--font-body)`
- Self-hosted WOFF2 in `public/fonts/`

## Typography Scale

| Token | Value | Description |
|-------|-------|-------------|
| `--font-display` | `"Press Start 2P", "Courier New", monospace` | Pixel-inspired display |
| `--font-mono` | `"JetBrains Mono", "Fira Mono", monospace` | Technical labels |
| `--font-body` | `"Inter", system-ui, -apple-system, sans-serif` | Body text |
| `--font-mono-letter-spacing` | `0.1em` | Wide spacing for editorial feel |
| `--font-body-line-height` | `1.6` | Comfortable paragraph reading |

## Breakpoints

| Token | Value | Range |
|-------|-------|-------|
| `--breakpoint-mobile` | `768px` | < 768px |
| `--breakpoint-tablet` | `1024px` | 768px - 1024px |
| Desktop | ? | > 1024px |

Source: `docs/architecture/viewport-layout.md`

## Background Pattern

Grid-paper effect via CSS `repeating-linear-gradient`:

```css
--bg-grid: repeating-linear-gradient(
    0deg, var(--color-grid) 0 1px, transparent 1px 40px
  ), repeating-linear-gradient(
    90deg, var(--color-grid) 0 1px, transparent 1px 40px
  );
```

Applied to `html` with `background-size: 40px 40px`.

## Rules

- All styling uses these tokens ? no hardcoded values
- No inline styles
- No Google Fonts CDN ? all fonts self-hosted
- Never use pixel fonts for body text
- Token changes require a contract-change task from the orchestrator
