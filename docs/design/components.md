# SAAD Design System — Component Specifications

**Status:** P1-T2
**Token dependency:** docs/design/tokens.md
**Attribution:** Design-lead specification

---

## 1. Information Panel

The panel displays station content (About, Skills, Projects, Contact).

### Structure
- **Container:** Fixed-position overlay, `max-width: 640px`, `max-height: 80vh`
- **Background:** `var(--color-surface-raised)` with `1px solid var(--color-border)`
- **Border radius:** `2px` (sharp, technical aesthetic)
- **Padding:** `32px` desktop, `24px` mobile

### Header
- Station label: `var(--font-mono)`, `letter-spacing: var(--font-mono-letter-spacing)`, `var(--color-text-muted)`, `12px`
  - Format: `01 / ABOUT`
- Station title: `var(--font-display)`, `var(--color-text-primary)`, `20px` desktop / `16px` mobile
- Close button: `24x24px` minimum target, top-right, `var(--color-text-muted)` → `var(--color-text-primary)` on hover

### Body
- Font: `var(--font-body)`, `var(--color-text-secondary)`, `16px`, `line-height: var(--font-body-line-height)`
- Internal scroll: `overflow-y: auto`, `overscroll-behavior: contain`
- Links: `var(--color-secondary-accent)`, underline on hover

### States
- **Opening:** Scale from 0.95 → 1.0, opacity 0 → 1, spring timing (see motion.md)
- **Open:** Focus trapped, Escape closes, background dimmed to `rgba(0,0,0,0.5)`
- **Closing:** Reverse of opening, focus returns to trigger element

### Accessibility
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` referencing the title
- Focus trap: Tab cycles within panel, Shift+Tab reverse
- Escape closes
- Screen reader: announce panel content on open

---

## 2. Navigation Menu

### Structure
- **Trigger:** Hamburger icon or `M` key, `44x44px` minimum target
- **Container:** Full-height sidebar on desktop (`280px` wide), full-screen overlay on mobile
- **Background:** `var(--color-surface-overlay)`
- **Border:** `1px solid var(--color-border)` on the closing edge

### Menu Items
- Section label: `var(--font-mono)`, `var(--color-text-secondary)`, `14px`, `letter-spacing: var(--font-mono-letter-spacing)`
  - Format: `01 / ABOUT`, `02 / SKILLS`, `03 / PROJECTS`, `04 / CONTACT`
- Active indicator: `var(--color-primary)` left border or dot, `aria-current="true"`
- Hover: `var(--color-text-primary)`, subtle background `var(--color-surface-raised)`

### Classic View Toggle
- Position: bottom of menu, visually separated by `var(--color-border)` divider
- Label: `var(--font-mono)`, `CLASSIC VIEW`, `12px`
- Always visible, always accessible

### States
- `aria-expanded` on trigger
- Focus management: first item focused on open, trigger re-focused on close

---

## 3. Controls Guide

Displays device-appropriate movement instructions.

### Structure
- **Container:** Centered overlay, `max-width: 400px`, `var(--color-surface-overlay)`, `1px solid var(--color-border)`
- **Padding:** `24px`

### Content — Desktop
```
USE WASD OR ARROW KEYS TO EXPLORE
```
- `var(--font-mono)`, `14px`, `letter-spacing: var(--font-mono-letter-spacing)`, `var(--color-text-secondary)`
- Key indicators: inline `<kbd>` elements with `var(--color-border)` border, `var(--color-surface-raised)` background, `var(--font-mono)`, `12px`

### Content — Mobile
```
SWIPE OR SCROLL TO EXPLORE
```
- Same typography as desktop
- Touch gesture icons if appropriate (simple SVG, `var(--color-text-muted)`)

### Behaviour
- Shows on first visit (or after `?` key / help button)
- Dismisses on any interaction or after 5 seconds (use `prefers-reduced-motion` to skip animation)
- Revisitable via `?` key or help button in menu

---

## 4. Buttons

### Primary Action
- Background: `var(--color-primary)`
- Text: `var(--color-surface)` (dark on yellow), `var(--font-mono)`, `14px`, `letter-spacing: var(--font-mono-letter-spacing)`
- Padding: `12px 24px`
- Border: none
- Border radius: `2px`
- Hover: brightness 1.1
- Active: brightness 0.9
- Focus: `2px solid var(--color-secondary-accent)`, `2px` offset
- Minimum target: `44x44px` (padding ensures this)

### Ghost Button
- Background: transparent
- Border: `1px solid var(--color-border)`
- Text: `var(--color-text-secondary)`, `var(--font-mono)`, `14px`
- Hover: `var(--color-surface-raised)` background, `var(--color-text-primary)` text

### Skip / Enter (Landing)
- Skip: Ghost button style, position bottom-right of landing
- Enter: Primary action style, centered below FluidType
- Both always visible, never delayed

---

## 5. Links

### Inline Text Link
- Color: `var(--color-secondary-accent)`
- Decoration: underline on hover only
- Font: inherits from parent
- External links: append `↗` indicator, `rel="noopener noreferrer"`, `target="_blank"`

### Professional Link (GitHub, LinkedIn)
- `var(--font-mono)`, `14px`, `letter-spacing: var(--font-mono-letter-spacing)`
- Icon + label layout, `var(--color-text-secondary)` → `var(--color-text-primary)` on hover
- Format: `GITHUB ↗`, `LINKEDIN ↗`

### Contact Actions
- `mailto:` link styled as primary button
- Copy-to-clipboard: ghost button with confirmation feedback ("COPIED" replaces label for 2s)

---

## 6. Section Indicators

### Hub Floating Labels
- `var(--font-mono)`, `12px`, `letter-spacing: var(--font-mono-letter-spacing)`
- `var(--color-text-muted)` default → `var(--color-text-primary)` on hover/proximity
- Format: `PROFILE CORE`, `SKILL ARRAY`, `PROJECT VAULT`, `SIGNAL RELAY`
- Rendered as HTML overlay positioned via CSS transform, not inside the canvas

### Progress / Location Indicator
- Minimal dots or dashes showing current station
- `var(--color-primary)` for active, `var(--color-border)` for inactive
- Position: bottom-center or side rail, `var(--font-mono)`, `10px`

---

## 7. Diagnostics Overlay

Activated via `?diag=1` query parameter, test builds only.

### Structure
- Fixed position, top-right, `320px` wide
- `var(--color-surface-overlay)` with `var(--color-border)` border
- `var(--font-mono)`, `11px`, `var(--color-text-muted)`
- Semi-transparent: `opacity: 0.9`

### Content
- FPS counter (rolling average)
- WebGL renderer info
- Canvas size and pixel ratio
- Memory estimate
- Viewport dimensions and safe-area values
- Quality tier
- User agent
- Error log (last 10)

### Export
- "EXPORT JSON" button (ghost style), downloads diagnostics as timestamped JSON file
