---
name: iOS Evidence Protocol
description: Cloud-device session checklist, diagnostics export, evidence ladder for iOS Safari testing.
---
# iOS Evidence Protocol

## Evidence ladder reminder

- E0: Not tested
- E1: Static inspection
- E2: Automated test or browser emulation (Playwright WebKit = E2 max)
- E3: Real device or cloud-device service (BrowserStack)
- E4: Repeatable, documented E3

**Only E3+ may claim iOS Safari verified.**

## Cloud-device session checklist

### Pre-session
1. [ ] Deploy preview branch to Vercel
2. [ ] Note preview URL and branch name
3. [ ] Select device in BrowserStack (start with mid-range: iPhone 11-class)
4. [ ] Open preview URL on device

### Core checks
1. [ ] Landing screen loads, FluidType plays (or static if reduced motion)
2. [ ] Skip and Enter work
3. [ ] 3D world loads without crashes
4. [ ] Scroll-driven navigation works (smooth, no jank)
5. [ ] Tap opens stations/hotspots
6. [ ] Panels open, scroll internally, close
7. [ ] Bottom navigation works
8. [ ] Classic view accessible and complete
9. [ ] Menu opens and all links work
10. [ ] No horizontal scroll or layout overflow
11. [ ] Safe areas respected (notch, home indicator)
12. [ ] Text readable at all viewport sizes

### Diagnostics
1. [ ] Open `?diag=1` overlay
2. [ ] Record: FPS, context info, memory, viewport, user agent
3. [ ] Export diagnostics JSON
4. [ ] Screenshot the overlay

### Post-session
1. [ ] Save screenshots to `docs/evidence/`
2. [ ] Save diagnostics JSON to `docs/evidence/`
3. [ ] Update evidence manifest
4. [ ] Note any issues found

## Why no Safari Web Inspector

BrowserStack does not provide Safari developer tools access. The diagnostics overlay (`?diag=1`) is the primary debugging tool for iOS. It must report:
- WebGL renderer and version
- Canvas size and pixel ratio
- Frame rate (rolling average)
- Memory estimate (performance.memory if available)
- Viewport dimensions and safe-area values
- User agent string
- Quality tier selected
- Any errors caught
