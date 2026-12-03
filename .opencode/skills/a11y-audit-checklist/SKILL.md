---
name: Accessibility Audit Checklist
description: WCAG 2.2 AA checks per component type for the SAAD portfolio.
---
# Accessibility Audit Checklist

Target: WCAG 2.2 AA for Classic view and all panels.

## Per-component checks

### All interactive elements
- [ ] Minimum target size: 44x44px (24x24px minimum with spacing)
- [ ] Visible focus indicator (3:1 contrast, 2px minimum)
- [ ] Keyboard operable (Tab, Enter, Escape)
- [ ] Meaningful accessible name (aria-label or visible text)
- [ ] State communicated (aria-expanded, aria-selected, etc.)

### Text content
- [ ] Normal text contrast: 4.5:1 minimum
- [ ] Large text contrast: 3:1 minimum (18px+ or 14px+ bold)
- [ ] No text in images (except decorative 3D elements)
- [ ] Content readable at 200% zoom

### Panels and modals
- [ ] Focus trapped while open
- [ ] Escape closes
- [ ] Focus returns to trigger on close
- [ ] aria-modal="true" and role="dialog"
- [ ] Scroll contained (overscroll-behavior: contain)

### Navigation
- [ ] Skip-to-content link
- [ ] Landmark regions (nav, main, footer)
- [ ] Current section indicated (aria-current)
- [ ] Menu toggle: aria-expanded

### Classic view
- [ ] All 3D content available as HTML
- [ ] Semantic headings (h1-h3 hierarchy)
- [ ] Meaningful link text
- [ ] No content dependent on colour alone
- [ ] Reduced-motion: prefers-reduced-motion honoured

### 3D canvas
- [ ] Canvas has role="img" and aria-label
- [ ] All interactive content also in HTML panels
- [ ] Controls guide accessible
- [ ] Tab does not enter canvas (focus stays in HTML layer)
