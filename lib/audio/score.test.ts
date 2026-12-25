import { describe, expect, it } from "vitest";
import { BEATS_PER_BAR, LOOP_SECONDS, SCORE } from "./score";

describe("background music score", () => {
  it("is 32 bars, about a minute", () => {
    expect(SCORE).toHaveLength(32);
    expect(LOOP_SECONDS).toBeGreaterThan(55);
    expect(LOOP_SECONDS).toBeLessThan(70);
  });

  it("keeps the melody inside each bar, one note at a time", () => {
    for (const { melody } of SCORE) {
      let end = 0;
      for (const [beat, midi, beats] of melody) {
        expect(beat).toBeGreaterThanOrEqual(end);
        end = beat + beats;
        expect(midi).toBeGreaterThanOrEqual(72);
        expect(midi).toBeLessThanOrEqual(89);
      }
      expect(end).toBeLessThanOrEqual(BEATS_PER_BAR);
    }
  });
});
