import { describe, expect, it } from "vitest";
import { pingPong, pushRing } from "./clip";

describe("live clip helpers", () => {
  it("keeps only the last frames before the flash", () => {
    let ring: number[] = [];
    for (let i = 1; i <= 10; i++) ring = pushRing(ring, i, 8);
    expect(ring).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("plays forward then back for a seamless loop", () => {
    expect(pingPong(4)).toEqual([0, 1, 2, 3, 2, 1]);
    expect(pingPong(1)).toEqual([0]);
    expect(pingPong(0)).toEqual([0]);
  });
});
