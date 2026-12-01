import { describe, expect, it } from "vitest";
import { classifyCameraError, detectBrowser } from "./errors";
import { averageLuminance, classifyLight, lightBars } from "./light";

const err = (name: string) => Object.assign(new Error("x"), { name });

describe("classifyCameraError", () => {
  it("maps DOMException names", () => {
    expect(classifyCameraError(err("NotAllowedError"))).toBe("denied");
    expect(classifyCameraError(err("NotFoundError"))).toBe("not-found");
    expect(classifyCameraError(err("NotReadableError"))).toBe("in-use");
    expect(classifyCameraError(err("TypeError"))).toBe("unsupported");
    expect(classifyCameraError("boom")).toBe("unknown");
  });
});

describe("detectBrowser", () => {
  it("tells browsers apart", () => {
    expect(detectBrowser("Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/131 Safari/537.36 Edg/131")).toBe("edge");
    expect(detectBrowser("Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/131 Safari/537.36")).toBe("chrome");
    expect(detectBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit CriOS/131 Safari")).toBe("safari-ios");
    expect(detectBrowser("Mozilla/5.0 (Macintosh) AppleWebKit Version/18 Safari/605")).toBe("safari");
    expect(detectBrowser("Mozilla/5.0 (X11; Linux) Gecko/20100101 Firefox/133")).toBe("firefox");
  });
});

describe("light check", () => {
  it("averages luminance", () => {
    expect(averageLuminance(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]))).toBeCloseTo(0.5);
    expect(averageLuminance(new Uint8ClampedArray())).toBe(0);
  });
  it("classifies light", () => {
    expect(classifyLight(0.05)).toBe("dark");
    expect(classifyLight(0.2)).toBe("dim");
    expect(classifyLight(0.5)).toBe("good");
    expect(classifyLight(0.9)).toBe("bright");
    expect(lightBars(0)).toBe(1);
    expect(lightBars(1)).toBe(5);
  });
});
