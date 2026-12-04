# SAAD Design System — Station Art Briefs

**Status:** P1-T4
**Token dependency:** docs/design/tokens.md
**Attribution:** Design-lead specification

---

## General Rules

- All stations share the Orbital Hub aesthetic: black chrome, glass surfaces, luminous accents
- Lighting is baked wherever possible (no real-time shadows on mobile)
- Colour comes from the token palette only: `--color-primary`, `--color-secondary`, `--color-secondary-accent`
- Station geometry is scripted (Blender bpy) — stylised and geometric, not hand-sculpted

---

## 1. Profile Core (About)

### Concept
A rotating glass core that opens into the bio panel. Represents identity and self.

### Geometry Budget
| Metric | Budget |
|--------|--------|
| Triangles | 8,000 |
| GLB file size | 150 KB |
| Texture (KTX2) | 512 KB |

### Materials
- Primary: Glass/chrome with `var(--color-secondary)` emission at 20% intensity
- Core center: Subtle glow, `var(--color-primary)` at 10% intensity
- Surface: Reflective metallic-roughness (roughness: 0.2, metalness: 0.8)

### Interaction
- Idle: Slow rotation (Y-axis, 10 degrees/second)
- Hover: Rotation accelerates slightly, glow intensifies to 40%
- Activate: Core "opens" (segments separate), panel appears
- The "SAAD" name text is NOT on the mesh — it's an HTML overlay using `var(--font-display)`

### Platform
- Circular, `radius: 3 units`, connected to hub by a light bridge
- Light bridge: thin line geometry with `var(--color-secondary-accent)` emission, animated dash pattern

---

## 2. Skill Array (Skills)

### Concept
A constellation of floating nodes grouped by skill area. Selecting a node reveals detail.

### Geometry Budget
| Metric | Budget |
|--------|--------|
| Triangles | 6,000 |
| GLB file size | 120 KB |
| Texture (KTX2) | 256 KB |

### Materials
- Nodes: Small spheres or octahedra, `var(--color-secondary-accent)` emission
- Connections: Thin lines between related nodes, `var(--color-border)` color
- Group clusters: subtle ambient glow defines boundaries

### Interaction
- Idle: Nodes drift slowly (sinusoidal, amplitude 0.1 units)
- Hover on node: Node brightens, label appears (HTML overlay, `var(--font-mono)`, `11px`)
- Activate node: Skill detail shown in panel
- Group labels: `var(--font-mono)`, `var(--color-text-muted)`, positioned above each cluster

### Layout
- 3–5 node clusters based on skill groups from `content/skills.json`
- Node count per cluster matches actual skill count (no decorative extras)

---

## 3. Project Vault (Projects)

### Concept
A rack of cartridges in a level-select layout — a nod to game development.

### Geometry Budget
| Metric | Budget |
|--------|--------|
| Triangles | 10,000 |
| GLB file size | 180 KB |
| Texture (KTX2) | 512 KB |

### Materials
- Rack frame: Dark chrome, `roughness: 0.3`, `metalness: 0.9`
- Cartridges: Each has a subtle `var(--color-primary)` edge glow
- Active cartridge: Brighter emission, slightly elevated

### Interaction
- Idle: Subtle ambient light pulse on cartridge edges
- Hover: Cartridge label appears (project title, `var(--font-mono)`, `12px`)
- Activate: Cartridge pulls forward, project detail panel opens
- Navigation: Mobile swipe between cartridges maps to swipe in panel

### Layout
- Cartridge count matches `content/projects.json` entries
- 2×N grid or single row depending on project count
- Each cartridge is `1.5 × 0.3 × 2.0 units`

---

## 4. Signal Relay (Contact)

### Concept
An antenna structure that emits a beam toward the contact panel.

### Geometry Budget
| Metric | Budget |
|--------|--------|
| Triangles | 4,000 |
| GLB file size | 80 KB |
| Texture (KTX2) | 128 KB |

### Materials
- Antenna mast: Chrome, `roughness: 0.1`, `metalness: 1.0`
- Dish/emitter: `var(--color-primary)` emission at 30%
- Beam: Volumetric line from emitter upward, `var(--color-primary)`, animated opacity

### Interaction
- Idle: Beam pulses slowly (opacity 0.3 → 0.6 → 0.3, cycle 3s)
- Hover: Beam intensifies, dish rotates to face camera
- Activate: Beam traces an arc toward the contact panel position (see motion.md arc beam spec)

### Simplicity
- This is the simplest station — contact information is straightforward
- The antenna metaphor communicates "reach out" without overcomplicating

---

## Hub Platform

### Geometry Budget
| Metric | Budget |
|--------|--------|
| Triangles | 15,000 |
| GLB file size | 300 KB |
| Texture (KTX2) | 1 MB |

### Structure
- Central circular platform, `radius: 5 units`
- Luminous core at center with `var(--color-primary)` glow carrying the SAAD name (HTML overlay)
- Four light bridges extending to compass points (station platforms)
- Surface: near-black glass with subtle grid pattern matching `--bg-grid` token
- Edge: thin `var(--color-border)` line

### Walkable Zone
- Bounded by invisible colliders at platform edges
- Eye height: `1.7 units` above platform surface
- No fall-off — camera stops at boundary with gentle resistance

### Total Scene Budget
| Metric | Budget | Sum of stations + hub |
|--------|--------|-----------------------|
| Triangles | 43,000 of 100,000 max | Leaves 57K for effects, colliders, skybox |
| GLB total | 830 KB of 1.5 MB target | Well within budget |
| Texture total | 2.4 MB of 8 MB max | Comfortable margin |
