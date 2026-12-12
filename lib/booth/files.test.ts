import { describe, expect, it } from "vitest";
import { stripFileName } from "./files";

describe("strip file names", () => {
  it("carry the session number, padded to four digits", () => {
    expect(stripFileName("strip", 42)).toBe("photobooth-0042-strip.png");
    expect(stripFileName("live", 42)).toBe("photobooth-0042-live.gif");
    expect(stripFileName("print", 12345)).toBe("photobooth-12345-print.pdf");
    expect(stripFileName("photo-3", 7)).toBe("photobooth-0007-photo-3.jpg");
  });

  it("fall back to the day for sessions without a number", () => {
    expect(stripFileName("strip", undefined, new Date(2026, 11, 12))).toBe("photobooth-20261212-strip.png");
  });
});
