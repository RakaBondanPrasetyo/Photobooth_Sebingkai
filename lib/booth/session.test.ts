import { describe, expect, it } from "vitest";
import {
  canRetake,
  clampCaption,
  DEFAULT_SETTINGS,
  isComplete,
  nextPose,
  retakesLeft,
  sanitizeSettings,
  stripDate,
  validateEmail,
} from "./session";

describe("validateEmail", () => {
  it("requires an email", () => expect(validateEmail("  ")).toMatch(/Add an email/));
  it("rejects malformed emails", () => {
    expect(validateEmail("nadia@")).not.toBeNull();
    expect(validateEmail("nadia putri@gmail.com")).not.toBeNull();
    expect(validateEmail("nadia@gmail")).not.toBeNull();
  });
  it("accepts a normal email", () => expect(validateEmail(" nadia.putri@gmail.com ")).toBeNull());
});

describe("caption", () => {
  it("is cut at 30 characters", () => expect(clampCaption("x".repeat(40))).toHaveLength(30));
});

describe("sanitizeSettings", () => {
  it("returns defaults for garbage", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("oops")).toEqual(DEFAULT_SETTINGS);
  });
  it("keeps valid values and drops invalid ones", () => {
    const s = sanitizeSettings({ booth: "free", filter: "sepia", layout: "9x9", countdown: 7, filterIntensity: 140 });
    expect(s.booth).toBe("free");
    expect(s.filter).toBe("sepia");
    expect(s.layout).toBe("1x4");
    expect(s.countdown).toBe(3);
    expect(s.filterIntensity).toBe(100);
  });
});

describe("retakes (max 3 per pose)", () => {
  it("counts down per pose", () => {
    expect(retakesLeft([], 0)).toBe(3);
    expect(retakesLeft([2, 0], 0)).toBe(1);
    expect(canRetake([3, 0], 0)).toBe(false);
    expect(canRetake([3, 0], 1)).toBe(true);
  });
});

describe("nextPose", () => {
  it("finds the first empty slot", () => {
    expect(nextPose([], 4)).toBe(0);
    expect(nextPose(["a", null, "c"], 4)).toBe(1);
    expect(nextPose(["a", "b", "c", "d"], 4)).toBe(-1);
    expect(isComplete(["a", "b", "c"], 3)).toBe(true);
  });
});

it("formats the strip date", () => {
  expect(stripDate(new Date(2026, 10, 26))).toBe("26 · 11 · 2026");
});
