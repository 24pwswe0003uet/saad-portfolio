# SAAD Design System — Motion Specifications

**Status:** P1-T3
**Token dependency:** docs/design/tokens.md
**Attribution:** Design-lead specification

---

## 1. Timing Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--timing-fast` | `150ms` | Hover states, button feedback, tooltip show |
| `--timing-normal` | `300ms` | Panel open/close, menu slide, label fade |
| `--timing-slow` | `500ms` | Camera transitions, crossfade, station approach |
| `--timing-glacial` | `800ms` | FluidType → world handoff |

## 2. Easing Functions

| Token | Value | Usage |
|-------|-------|-------|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances — elements arriving |
| `--ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Exits — elements leaving |
| `--ease-in-out` | `cubic-bezier(0.45, 0, 0.55, 1)` | Symmetric transitions |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Spring pop — labels, badges, indicators |

## 3. Animation Patterns

### Panel Open
- Scale: `0.95 → 1.0`
- Opacity: `0 → 1`
- Duration: `var(--timing-normal)`
- Easing: `var(--ease-out)`
- Background dim: `0 → rgba(0,0,0,0.5)`, same timing

### Panel Close
- Reverse of open
- Duration: `var(--timing-fast)` (exits are faster than entrances)
- Easing: `var(--ease-in)`
- Focus returns to trigger element after animation completes

### Menu Slide
- Transform: `translateX(-100%) → translateX(0)` (desktop sidebar)
- Opacity: `0 → 1` (mobile overlay)
- Duration: `var(--timing-normal)`
- Easing: `var(--ease-out)`

### Floating Label Entrance (Hub)
- Scale: `0.8 → 1.0`
- Opacity: `0 → 1`
- Easing: `var(--ease-spring)` — the pop effect
- Stagger: `50ms` between labels if multiple appear
- Trigger: proximity or hover

### Hotspot Target Ring
- Dashed circle, `var(--color-primary)`, `2px` dash
- Rotate: continuous `360deg` over `8s`, linear
- Scale on lock: `1.0 → 0.9 → 1.0`, `var(--ease-spring)`
- Opacity: `0 → 0.6` on approach, `0.6 → 1.0` on lock

### Station Transition (Camera)
- Duration: `var(--timing-slow)`
- Easing: `var(--ease-in-out)`
- Camera moves along a curved path (bezier in 3D space), not a straight line
- UI elements fade out at start, fade in at arrival

### Arc Beam (Hotspot → Panel)
- A thin line (`1px`, `var(--color-primary)`) traces an arc from the hotspot to the panel position
- Duration: `var(--timing-normal)`
- Draw-on effect: `stroke-dashoffset` animation
- Fades after panel is fully open

### FluidType → World Crossfade
- Duration: `var(--timing-glacial)`
- FluidType opacity: `1 → 0`
- World opacity: `0 → 1`
- Overlap: both visible simultaneously on capable devices
- Low-tier: FluidType removed first, loading state shown, then world fades in

## 4. Depth Parallax
- Background elements move at `0.3x` scroll/camera speed
- Midground elements at `0.7x`
- Foreground (labels, UI) at `1.0x`
- Effect is subtle — enhance spatial feeling without causing motion sickness

## 5. Reduced Motion

When `prefers-reduced-motion: reduce`:
- All durations set to `0ms` or `1ms` (instant)
- No scale transforms
- No parallax
- No continuous rotation (target ring)
- Opacity transitions preserved (they don't cause vestibular issues)
- Camera transitions use instant cut, not smooth move
- FluidType shows static state immediately

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --timing-fast: 1ms;
    --timing-normal: 1ms;
    --timing-slow: 1ms;
    --timing-glacial: 1ms;
  }
}
```
