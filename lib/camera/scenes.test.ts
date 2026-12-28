import { describe, expect, it } from "vitest";
import { maskAlpha } from "./background";
import { DEFAULT_BACKGROUND, SCENES, SCENE_IDS, sanitizeBackground } from "./scenes";
import { sanitizeSettings } from "@/lib/booth/session";

describe("background settings", () => {
  it("defaults to off and keeps valid choices", () => {
    expect(sanitizeBackground(undefined)).toEqual(DEFAULT_BACKGROUND);
    expect(sanitizeBackground({ mode: "scene", blur: 80, scene: "sunset" })).toEqual({ mode: "scene", blur: 80, scene: "sunset" });
  });

  it("repairs bad values from old storage", () => {
    expect(sanitizeBackground({ mode: "laser", blur: 900, scene: "moon" })).toEqual({ mode: "off", blur: 100, scene: "curtain" });
    expect(sanitizeBackground({ mode: "blur", blur: 0 }).blur).toBe(5);
  });

  it("is part of the booth settings", () => {
    expect(sanitizeSettings({}).background).toEqual(DEFAULT_BACKGROUND);
    expect(sanitizeSettings({ background: { mode: "blur", blur: 40 } }).background).toEqual({ mode: "blur", blur: 40, scene: "curtain" });
  });

  it("has one scene per id", () => {
    expect(SCENES.map((s) => s.id)).toEqual([...SCENE_IDS]);
  });
});

describe("maskAlpha", () => {
  it("drops the background, keeps the person, and softens the edge", () => {
    expect(maskAlpha(0)).toBe(0);
    expect(maskAlpha(0.3)).toBe(0);
    expect(maskAlpha(0.55)).toBe(128);
    expect(maskAlpha(0.8)).toBe(255);
    expect(maskAlpha(1)).toBe(255);
  });
});
