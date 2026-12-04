# SAAD Design System — Accessibility Specifications

**Status:** P1-T6
**Token dependency:** docs/design/tokens.md
**Target:** WCAG 2.2 AA for Classic view and all panels
**Attribution:** Design-lead specification

---

## 1. Colour Contrast Verification

### Text on Surfaces

| Combination | Foreground | Background | Contrast Ratio | WCAG AA (normal) | WCAG AA (large) |
|------------|-----------|-----------|---------------|-----------------|----------------|
| Primary text on surface | `rgba(255,255,255,0.95)` | `#0a0a0a` | ~18.5:1 | PASS | PASS |
| Secondary text on surface | `rgba(255,255,255,0.60)` | `#0a0a0a` | ~11.7:1 | PASS | PASS |
| Muted text on surface | `rgba(255,255,255,0.40)` | `#0a0a0a` | ~7.8:1 | PASS | PASS |
| Primary text on raised | `rgba(255,255,255,0.95)` | `#141414` | ~16.3:1 | PASS | PASS |
| Secondary text on raised | `rgba(255,255,255,0.60)` | `#141414` | ~10.3:1 | PASS | PASS |
| Muted text on raised | `rgba(255,255,255,0.40)` | `#141414` | ~6.9:1 | PASS | PASS |
| Primary accent on surface | `#d4a843` | `#0a0a0a` | ~8.3:1 | PASS | PASS |
| Cyan accent on surface | `#22d3ee` | `#0a0a0a` | ~11.2:1 | PASS | PASS |

**Note:** Contrast ratios are calculated values [A]. Must be verified with a tool (axe, Chrome DevTools) during implementation.

### Non-Text Contrast (UI Components)
- Interactive element boundaries: 3:1 minimum against adjacent colours
- Focus indicators: 3:1 minimum against the focused element's background
- The `var(--color-border)` at `rgba(255,255,255,0.10)` on `#0a0a0a` is ~2.9:1 — borderline. For interactive element borders, use `var(--color-text-muted)` at 0.40 opacity instead (7.8:1)

---

## 2. Target Sizes

| Element | Minimum Size | Specification |
|---------|-------------|---------------|
| Buttons (all types) | 44 × 44px | Includes padding |
| Menu items | 44px height, full width | Touch-friendly |
| Close buttons | 44 × 44px | Even if icon is smaller |
| Bottom nav items | 44 × 48px | With label |
| Links in body text | 24 × 24px minimum | Per WCAG 2.2 (relaxed for inline text) |
| Skip/Enter on landing | 44 × 44px | Prominent targets |

---

## 3. Focus Management

### Focus Indicators
- Style: `2px solid var(--color-secondary-accent)`, `2px` offset
- Visible on all interactive elements when focused via keyboard
- Never removed — `:focus-visible` for keyboard-only display, `:focus` for all if needed
- Contrast: `#22d3ee` on `#0a0a0a` = ~11.2:1 (exceeds 3:1 requirement)

### Focus Trapping
- Panels: focus trapped while open (Tab cycles within, Shift+Tab reverse)
- Menu: focus trapped while open
- Controls guide: not trapped (dismiss on any interaction)
- On close: focus returns to the element that opened the panel/menu

### Focus Order
- Landing: Skip → Enter → Classic View link
- Hub: Menu button → Help button → (canvas is not focusable) → Bottom nav items (mobile)
- Panel: Close button → Panel content → Panel actions
- Classic view: Skip-to-content → Navigation → Section content in order

### Skip Link
- First focusable element on every view
- Text: "Skip to main content"
- Visually hidden until focused: `position: absolute`, visible on `:focus`
- Target: `<main>` element with `tabindex="-1"`

---

## 4. Semantic Structure

### Landmark Regions
```html
<header> — site title, navigation trigger
<nav> — main navigation (menu)
<main> — primary content area
<footer> — links, copyright (Classic view)
```

### Heading Hierarchy
- `<h1>`: SAAD (site name, one per page)
- `<h2>`: Section titles (About, Skills, Projects, Contact)
- `<h3>`: Sub-sections (individual projects, skill groups)
- Never skip levels

### Live Regions
- Station arrival announcements: `aria-live="polite"` region
- Quality tier changes: `aria-live="polite"`
- Error messages: `aria-live="assertive"`
- Copy-to-clipboard confirmation: `aria-live="polite"`

---

## 5. 3D Canvas Accessibility

The canvas itself is not accessible — all content must exist in HTML.

### Canvas Element
- `role="img"`
- `aria-label="Interactive 3D portfolio environment. Use the menu or Classic View for full content access."`
- `tabindex="-1"` — canvas does not receive focus via Tab
- Keyboard shortcuts (WASD, arrows) are captured at the document level, not the canvas

### Content Parity
- Every piece of information visible in the 3D world MUST also exist in:
  - The Classic view (as HTML)
  - The panel content (as HTML)
- The 3D environment is decorative and navigational — never the sole source of content

---

## 6. Reduced Motion

### Detection
```css
@media (prefers-reduced-motion: reduce) { ... }
```

### Behaviour
- FluidType: show static state immediately
- Camera transitions: instant cut
- Panel animations: instant show/hide (opacity preserved)
- Hotspot effects: no rotation, no pulsing
- Parallax: disabled
- Loading progress: bar still fills (functional, not decorative)

### Controls
- Quality tier selector includes "Reduced motion" option
- Setting persists for the session

---

## 7. Screen Reader Considerations

### Content Labeling
- All images: meaningful `alt` text or `alt=""` for decorative
- Icons: `aria-label` or visually hidden text
- Section numbers (`01 / ABOUT`): screen reader sees "About" not "zero one slash about"
  - Use `aria-label="About"` on the section, with the number as decorative `aria-hidden="true"`

### State Communication
- Menu open/closed: `aria-expanded`
- Current section: `aria-current="true"`
- Panel open: announced via `aria-live` region
- Loading progress: `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`

### Navigation
- Classic view is the primary accessible experience
- 3D world keyboard controls are supplementary, not required
- All content reachable via Tab + Enter without entering the 3D canvas

---

## 8. Testing Checklist

Automated (axe-core via Playwright):
- [ ] All views pass axe scan with zero violations
- [ ] Colour contrast verified programmatically
- [ ] All `<img>` have `alt` attributes
- [ ] All form elements have labels
- [ ] No duplicate IDs

Manual:
- [ ] Keyboard-only navigation completes all tasks
- [ ] Screen reader (NVDA on Windows) announces all content correctly
- [ ] Focus order is logical
- [ ] Focus indicators visible on all interactive elements
- [ ] Reduced motion preference honoured
- [ ] Classic view is fully navigable without JavaScript (progressive enhancement)
- [ ] Skip link works
