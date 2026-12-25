import { describe, expect, it } from "vitest";
import { BEATS_PER_BAR, LOOP_SECONDS, SCORE } from "./score";

describe("background music score", () => {
  it("is 24 bars, a bit over a minute", () => {
    expect(SCORE).toHaveLength(24);
    expect(LOOP_SECONDS).toBeGreaterThan(60);
    expect(LOOP_SECONDS).toBeLessThan(90);
  });

  it("keeps the melody inside each bar, one note at a time", () => {
    for (const { melody } of SCORE) {
      let end = 0;
      for (const [beat, midi, beats] of melody) {
        expect(beat).toBeGreaterThanOrEqual(end);
        end = beat + beats;
        expect(midi).toBeGreaterThanOrEqual(67);
        expect(midi).toBeLessThanOrEqual(86);
      }
      expect(end).toBeLessThanOrEqual(BEATS_PER_BAR);
    }
  });

  it("never holds a melody note a semitone above a chord note", () => {
    for (const { melody, chord } of SCORE)
      for (const [, midi, beats] of melody) if (beats >= 1.5) expect(chord.map((c) => (midi - c) % 12)).not.toContain(1);
  });
});
