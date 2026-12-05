import { describe, expect, expectTypeOf, it } from "vitest";
import type { StationId } from "../app/views";
import type { QualityTier, Vec2, WorldEvent, WorldIntent } from "./types";
import { STATION_LABELS, STATION_POSITIONS } from "./types";

describe("contracts/types", () => {
  it("represents the full WorldIntent vocabulary (type-level)", () => {
    const moveIntent: WorldIntent = { type: "moveIntent", direction: [1, 0] };
    const lookIntent: WorldIntent = { type: "lookIntent", dx: 0.5, dy: -0.25 };
    const scrollProgress: WorldIntent = { type: "scrollProgress", progress: 0.5 };
    const goToStation: WorldIntent = { type: "goToStation", stationId: "about" };
    const focusTarget: WorldIntent = { type: "focusTarget", id: "skills" };
    const focusTargetClear: WorldIntent = { type: "focusTarget", id: null };
    const activate: WorldIntent = { type: "activate", id: "projects" };
    const openPanel: WorldIntent = { type: "openPanel", id: "contact" };
    const closePanel: WorldIntent = { type: "closePanel" };
    const back: WorldIntent = { type: "back" };
    const toggleMenu: WorldIntent = { type: "toggleMenu" };
    const showControls: WorldIntent = { type: "showControls" };
    const setWorld: WorldIntent = { type: "setView", view: "world" };
    const setClassic: WorldIntent = { type: "setView", view: "classic" };

    // Compile-time assertions: each literal is assignable to WorldIntent.
    expectTypeOf(moveIntent).toMatchTypeOf<WorldIntent>();
    expectTypeOf(lookIntent).toMatchTypeOf<WorldIntent>();
    expectTypeOf(scrollProgress).toMatchTypeOf<WorldIntent>();
    expectTypeOf(goToStation).toMatchTypeOf<WorldIntent>();
    expectTypeOf(focusTarget).toMatchTypeOf<WorldIntent>();
    expectTypeOf(focusTargetClear).toMatchTypeOf<WorldIntent>();
    expectTypeOf(activate).toMatchTypeOf<WorldIntent>();
    expectTypeOf(openPanel).toMatchTypeOf<WorldIntent>();
    expectTypeOf(closePanel).toMatchTypeOf<WorldIntent>();
    expectTypeOf(back).toMatchTypeOf<WorldIntent>();
    expectTypeOf(toggleMenu).toMatchTypeOf<WorldIntent>();
    expectTypeOf(showControls).toMatchTypeOf<WorldIntent>();
    expectTypeOf(setWorld).toMatchTypeOf<WorldIntent>();
    expectTypeOf(setClassic).toMatchTypeOf<WorldIntent>();

    // Key payload shapes.
    expectTypeOf(moveIntent).toMatchTypeOf<{ type: "moveIntent"; direction: Vec2 }>();
    expectTypeOf(lookIntent).toMatchTypeOf<{ type: "lookIntent"; dx: number; dy: number }>();
    expectTypeOf(scrollProgress).toMatchTypeOf<{ type: "scrollProgress"; progress: number }>();
    expectTypeOf(openPanel).toMatchTypeOf<{ type: "openPanel"; id: StationId }>();
    expectTypeOf(setWorld).toMatchTypeOf<{ type: "setView"; view: "world" | "classic" }>();
  });

  it("represents the full WorldEvent vocabulary (type-level)", () => {
    const hover: WorldEvent = { type: "hotspot:hover", id: "about" };
    const select: WorldEvent = { type: "hotspot:select", id: "skills" };
    const arrived: WorldEvent = { type: "station:arrived", id: "projects" };
    const transitionEnd: WorldEvent = { type: "camera:transitionEnd" };
    const qualityChanged: WorldEvent = { type: "quality:changed", tier: "full" };
    const ready: WorldEvent = { type: "world:ready" };
    const error: WorldEvent = { type: "world:error", error: "boom" };

    expectTypeOf(hover).toMatchTypeOf<WorldEvent>();
    expectTypeOf(select).toMatchTypeOf<WorldEvent>();
    expectTypeOf(arrived).toMatchTypeOf<WorldEvent>();
    expectTypeOf(transitionEnd).toMatchTypeOf<WorldEvent>();
    expectTypeOf(qualityChanged).toMatchTypeOf<WorldEvent>();
    expectTypeOf(ready).toMatchTypeOf<WorldEvent>();
    expectTypeOf(error).toMatchTypeOf<WorldEvent>();

    expectTypeOf(qualityChanged).toMatchTypeOf<{ type: "quality:changed"; tier: QualityTier }>();
    expectTypeOf(error).toMatchTypeOf<{ type: "world:error"; error: string }>();
  });

  it("keeps STATION_POSITIONS unchanged", () => {
    expect(STATION_POSITIONS).toEqual({
      about: [0, 0.5, -5],
      skills: [5, 0.5, 0],
      projects: [0, 0.5, 5],
      contact: [-5, 0.5, 0],
    });
  });

  it("keeps STATION_LABELS unchanged", () => {
    expect(STATION_LABELS).toEqual({
      about: "PROFILE CORE",
      skills: "SKILL ARRAY",
      projects: "PROJECT VAULT",
      contact: "SIGNAL RELAY",
    });
  });

  it("keeps QualityTier as full|reduced|classic", () => {
    const tiers: QualityTier[] = ["full", "reduced", "classic"];
    expect(tiers).toHaveLength(3);
    expectTypeOf<QualityTier>().toEqualTypeOf<"full" | "reduced" | "classic">();
  });
});
