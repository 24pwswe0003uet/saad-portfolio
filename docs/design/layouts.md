# SAAD Design System — Layout Wireframes

**Status:** P1-T5
**Token dependency:** docs/design/tokens.md, docs/architecture/viewport-layout.md
**Attribution:** Design-lead specification

---

## Breakpoints (from viewport-layout.md)

| Name | Range | Column approach |
|------|-------|----------------|
| Mobile | < 768px | Single column, full-width |
| Tablet | 768px – 1024px | Single column with wider margins |
| Desktop | > 1024px | Centered content, max-width containers |

---

## 1. Landing Screen (FluidType)

### Desktop (> 1024px)
```
┌─────────────────────────────────────────────┐
│                                             │
│                                             │
│           [FluidType Canvas]                │
│           SAAD typography animation         │
│                                             │
│                                             │
│              [ ENTER ]                      │
│                                             │
│                              [ SKIP ]       │
│                                             │
│  CLASSIC VIEW                               │
└─────────────────────────────────────────────┘
```
- FluidType canvas: full viewport (`100lvh`)
- ENTER button: centered, below animation, primary action style
- SKIP button: bottom-right, ghost button style
- CLASSIC VIEW link: bottom-left, `var(--font-mono)`, `12px`
- All three controls visible immediately — no delay

### Mobile (< 768px)
```
┌───────────────────┐
│                   │
│  [FluidType]      │
│                   │
│                   │
│    [ ENTER ]      │
│                   │
│           [SKIP]  │
│                   │
│ CLASSIC VIEW      │
└───────────────────┘
```
- Same layout, touch-optimized targets (`44x44px` minimum)
- Safe area insets applied: `env(safe-area-inset-bottom)`

---

## 2. Hub World (3D)

### Desktop
```
┌─────────────────────────────────────────────┐
│ [≡]                              [?]        │
│                                             │
│                                             │
│               [3D Canvas]                   │
│           Hub with 4 stations               │
│                                             │
│                                             │
│           · · ● ·                           │
│          section indicators                 │
└─────────────────────────────────────────────┘
```
- Menu button `[≡]`: top-left, `44x44px`
- Help button `[?]`: top-right, `44x44px`
- 3D canvas: full viewport
- Section indicators: bottom-center, minimal dots
- All UI elements are HTML overlays, not in the canvas

### Mobile
```
┌───────────────────┐
│ [≡]          [?]  │
│                   │
│   [3D Canvas]     │
│                   │
│                   │
│ ┌───────────────┐ │
│ │ 01  02  03  04│ │
│ │ ABT SKL PRJ CON│ │
│ └───────────────┘ │
└───────────────────┘
```
- Bottom navigation bar: 4 items, `var(--font-mono)`, `10px`, `letter-spacing: var(--font-mono-letter-spacing)`
- Format: number above, abbreviation below
- Active item: `var(--color-primary)` indicator
- Bar background: `var(--color-surface-overlay)` with `env(safe-area-inset-bottom)` padding

---

## 3. Information Panel (Open)

### Desktop
```
┌─────────────────────────────────────────────┐
│                                             │
│               [3D - dimmed]                 │
│                                             │
│        ┌──────────────────────┐             │
│        │ 01 / ABOUT      [×] │             │
│        │                      │             │
│        │ PROFILE CORE         │             │
│        │                      │             │
│        │ Body text content    │             │
│        │ from content/*.json  │             │
│        │ using var(--font-    │             │
│        │ body)                │             │
│        │                      │             │
│        └──────────────────────┘             │
│                                             │
└─────────────────────────────────────────────┘
```
- Panel: `max-width: 640px`, centered or offset toward the active station
- 3D scene dimmed: `rgba(0,0,0,0.5)` overlay behind panel
- Camera frames the active station behind the panel

### Mobile
```
┌───────────────────┐
│ 01 / ABOUT   [×]  │
│                   │
│ PROFILE CORE      │
│                   │
│ Body text content │
│ scrollable        │
│ overscroll:       │
│ contain           │
│                   │
│                   │
│ ┌───────────────┐ │
│ │ 01  02  03  04│ │
│ └───────────────┘ │
└───────────────────┘
```
- Panel: full-width, slides up from bottom or replaces canvas
- Bottom nav stays visible
- Internal scroll with `overscroll-behavior: contain`
- Close returns to 3D hub

---

## 4. Classic View

### Desktop
```
┌─────────────────────────────────────────────┐
│ SAAD                           [≡] [3D VIEW]│
│─────────────────────────────────────────────│
│                                             │
│ 01 / ABOUT                                  │
│ ─────────                                   │
│ [Bio text from content/profile.json]        │
│                                             │
│ 02 / SKILLS                                 │
│ ─────────                                   │
│ [Skill groups from content/skills.json]     │
│                                             │
│ 03 / PROJECTS                               │
│ ─────────                                   │
│ [Project cards from content/projects.json]  │
│                                             │
│ 04 / CONTACT                                │
│ ─────────                                   │
│ [Email + links from content/contact.json]   │
│                                             │
│─────────────────────────────────────────────│
│ © SAAD · GITHUB ↗ · LINKEDIN ↗             │
└─────────────────────────────────────────────┘
```
- Max width: `800px`, centered
- Section numbers: `var(--font-mono)`, `var(--color-text-muted)`, `12px`
- Section headings: `var(--font-display)`, `var(--color-text-primary)`, `24px`
- Body: `var(--font-body)`, `var(--color-text-secondary)`, `16px`
- Dividers: `1px solid var(--color-border)`
- Background: `var(--bg-grid)` on `var(--color-surface)`
- "3D VIEW" link: top-right, returns to the hub
- Same content as 3D panels — single source of truth from `content/*.json`

### Mobile
- Single column, full-width with `16px` padding
- Same structure, same typography, same content
- Section headings: `var(--font-display)`, `16px` (smaller than desktop)
- Background: `var(--bg-grid)` preserved

---

## 5. Loading State (Low-Tier Devices)

```
┌─────────────────────────────────────────────┐
│                                             │
│                                             │
│               SAAD                          │
│        LOADING ENVIRONMENT                  │
│           ████████░░ 80%                    │
│                                             │
│                              [ SKIP ]       │
│                                             │
└─────────────────────────────────────────────┘
```
- `var(--font-display)` for SAAD, `var(--font-mono)` for status
- Progress bar: `var(--color-primary)` fill on `var(--color-border)` track
- Skip always available — goes to Classic view
- Background: `var(--color-surface)` with `var(--bg-grid)`
