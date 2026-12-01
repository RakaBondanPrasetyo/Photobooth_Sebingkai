import { describe, expect, it } from "vitest";
import { applyMatrix, FILTER_IDS, FILTER_MATRICES, filterMatrix, IDENTITY, multiply, saturate, toSvgValues } from "./matrix";

const px = (r: number, g: number, b: number) => new Uint8ClampedArray([r, g, b, 255]);

describe("filter matrices", () => {
  it("has a matrix for all 8 filters", () => {
    expect(FILTER_IDS).toHaveLength(8);
    for (const id of FILTER_IDS) expect(FILTER_MATRICES[id]).toHaveLength(20);
  });

  it("intensity 0 is the original photo, 100 is the full filter", () => {
    expect(filterMatrix("warm", 0)).toEqual(IDENTITY);
    expect(filterMatrix("warm", 100)).toEqual(FILTER_MATRICES.warm);
    expect(filterMatrix("warm", 250)).toEqual(FILTER_MATRICES.warm);
  });

  it("intensity 50 lands halfway", () => {
    const half = filterMatrix("bw", 50);
    expect(half[0]).toBeCloseTo((1 + FILTER_MATRICES.bw[0]) / 2);
  });

  it("multiply by identity changes nothing", () => {
    expect(multiply(IDENTITY, saturate(0.5))).toEqual(saturate(0.5));
  });

  it("black & white makes every channel equal", () => {
    const d = px(200, 40, 90);
    applyMatrix(d, FILTER_MATRICES.bw);
    expect(d[0]).toBe(d[1]);
    expect(d[1]).toBe(d[2]);
  });

  it("warm pushes red up and blue down", () => {
    const d = px(128, 128, 128);
    applyMatrix(d, FILTER_MATRICES.warm);
    expect(d[0]).toBeGreaterThan(128);
    expect(d[2]).toBeLessThan(128);
    expect(d[3]).toBe(255);
  });

  it("formats SVG values", () => {
    expect(toSvgValues(IDENTITY)).toBe("1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0");
  });
});
