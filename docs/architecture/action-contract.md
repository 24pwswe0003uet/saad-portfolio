# Action Contract

Reference: Blueprint Part 3.2

## Intents (input → navigation)

- `moveIntent(vec2)` — camera movement direction
- `lookIntent(dx, dy)` — camera look delta
- `scrollProgress(0..1)` — mobile scroll position along guided path
- `goToStation(id)` — jump to named station
- `focusTarget(id | null)` — highlight a hotspot
- `activate(id)` — trigger a hotspot interaction
- `openPanel(id)` — open an information panel
- `closePanel()` — close the current panel
- `back()` — return to previous state
- `toggleMenu()` — toggle the navigation menu
- `showControls()` — display controls guide
- `setView('world' | 'classic')` — switch between 3D and Classic

## Events (world → UI)

- `hotspot:hover` — cursor/proximity on a hotspot
- `hotspot:select` — hotspot activated
- `station:arrived` — camera reached a station
- `camera:transitionEnd` — camera animation complete
- `quality:changed` — tier switched
- `world:ready` — 3D world loaded and interactive
- `world:error` — 3D world failed to load

## Rules

- Adapters emit intents only. They never reference Three.js objects.
- Hotspots are registered by string ID. UI uses IDs, never scene objects.
- Intents and events are the only bridge between input, world, and UI layers.
