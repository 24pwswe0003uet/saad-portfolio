---
name: Design Tokens and Visual Language
description: Token naming conventions, palette, typography, motion grammar for the SAAD portfolio design system.
---
# Design Tokens and Visual Language

## Visual direction

The SAAD portfolio combines:
- Futuristic 3D Orbital Hub aesthetic
- Retro-computing editorial typography
- Swiss-inspired minimalist layouts
- Subtle engineering blueprint / graph-paper backgrounds
- Premium, controlled visual details

## Typography hierarchy

### A. Display headings (--font-display)
- Pixel-inspired or block-style display typeface
- Technical, retro-computing character
- Major section headings, important titles, visual anchors
- Must be open-licensed and self-hosted

### B. Monospace labels (--font-mono)
- Clean monospace typeface with letter-spacing
- Section numbers, nav labels, metadata, coordinates, status text
- Format: `01 / ABOUT`, `02 / SKILLS`

### C. Body text (--font-body)
- Clean modern sans-serif
- Comfortable paragraphs with proper line height
- Never use pixel fonts for body text

## Colour tokens

| Token | Value | Usage |
|-------|-------|-------|
| surface-default | #0a0a0a | Primary background |
| surface-raised | #141414 | Cards, panels |
| surface-overlay | #1a1a1a | Modals, overlays |
| accent-yellow | #d4a843 | Primary accent (muted yellow) |
| accent-blue | #0a45ff | Secondary accent |
| accent-cyan | #22d3ee | Tertiary accent, links |
| text-primary | rgba(255,255,255,0.95) | Headings, important text |
| text-secondary | rgba(255,255,255,0.60) | Body text |
| text-muted | rgba(255,255,255,0.40) | Captions, metadata |
| grid-line | rgba(255,255,255,0.06) | Subtle grid pattern |
| border-subtle | rgba(255,255,255,0.10) | Thin technical borders |

Values are starting points. Finalise in P1 with contrast verification.

## Background pattern

Fine grid lines at low contrast. Optional larger divisions. Implemented via CSS (repeating-linear-gradient or SVG pattern), never an image.

## Motion grammar

- Spring pop entrances for labels and panels
- Dashed target ring locking onto hotspots
- Arc beam from hotspot to panel during transitions
- Gentle depth parallax
- Timing tokens: fast (150ms), normal (300ms), slow (500ms)
- Easing: cubic-bezier(0.16, 1, 0.3, 1) for entrances
