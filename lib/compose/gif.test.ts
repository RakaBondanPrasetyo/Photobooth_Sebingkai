import { describe, expect, it } from "vitest";
import { pingPong } from "@/lib/camera/clip";
import { GIF_LOOP_MS, liveFrameDelay } from "./draw";

describe("live strip timing", () => {
  it("one loop lasts about 5 s: the 900 ms rest plus the clip frames", () => {
    const frames = pingPong(14).length;
    const total = 900 + frames * liveFrameDelay(frames);
    expect(Math.abs(total - GIF_LOOP_MS)).toBeLessThanOrEqual(150);
  });

  it("delays are whole GIF steps (10 ms) and never too fast", () => {
    expect(liveFrameDelay(26) % 10).toBe(0);
    expect(liveFrameDelay(1000)).toBe(20);
  });
});
