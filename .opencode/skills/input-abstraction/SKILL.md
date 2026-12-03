---
name: Input Abstraction
description: Intent and event contracts, gesture state machine for desktop and mobile input adapters.
---
# Input Abstraction

## Architecture

```
Desktop Adapter ──→ Intent Bus ──→ Navigation Layer ──→ Camera / UI
Mobile Adapter  ──→ Intent Bus ──→ Navigation Layer ──→ Camera / UI
```

Adapters emit intents only. They never reference Three.js objects or camera state.

## Intents

| Intent | Source | Payload |
|--------|--------|---------|
| moveIntent | Keyboard | vec2 (direction relative to heading) |
| lookIntent | Mouse / touch drag | dx, dy |
| scrollProgress | Mobile scroll | 0..1 |
| goToStation | Nav button / keyboard | station id |
| focusTarget | Hover / proximity | id or null |
| activate | Click / tap / Enter | id |
| openPanel | Activation result | panel id |
| closePanel | Esc / back / close button | — |
| back | Esc / gesture | — |
| toggleMenu | M key / button | — |
| showControls | ? key / button | — |
| setView | Menu selection | 'world' or 'classic' |

## Desktop keyboard rules

- Read by `event.code` (layout-independent).
- Track pressed keys in a Set.
- Clear all keys on `blur` and `visibilitychange`.
- Suspend movement while panel open or input focused.
- Check `event.target` — never capture keys from inputs/textareas/contenteditable.

## Mobile touch rules

- Canvas: `touch-action: pan-y` (browser owns vertical scroll).
- No `preventDefault` on scroll paths.
- Touch listeners are `{ passive: true }`.
- Tap: movement < 10px, release < 300ms (tune on devices).
- Panels: `overscroll-behavior: contain` for internal scroll.
- Reset gesture state on: `pointerup`, `pointercancel`, `blur`, `visibilitychange`, watchdog timer.
- iOS does not always fire `pointercancel` — the watchdog timer is essential.
