import { beforeEach, describe, expect, it } from "vitest";
import { createMockApi } from "@/lib/api/mock";
import { nextStep, readRecord, uploadStrip, waitForEmail, writeRecord } from "./delivery";

describe("nextStep", () => {
  const rec = (uploadedVersion: number | null, emailedVersion: number | null) => ({ sessionId: "s", uploadedVersion, emailedVersion });

  it("uploads a strip that isn't saved yet (first time or after a retake)", () => {
    expect(nextStep(rec(null, null), 4)).toBe("upload");
    expect(nextStep(rec(4, 4), 6)).toBe("upload");
  });
  it("sends the email once the first strip is saved", () => expect(nextStep(rec(4, null), 4)).toBe("send"));
  it("only checks the status after a refresh", () => expect(nextStep(rec(4, 4), 4)).toBe("check"));
  it("offers to resend when the emailed strip is older", () => expect(nextStep(rec(6, 4), 6)).toBe("stale"));
});

describe("delivery record", () => {
  beforeEach(() => sessionStorage.clear());

  it("starts empty and belongs to one session", () => {
    expect(readRecord("a")).toEqual({ sessionId: "a", uploadedVersion: null, emailedVersion: null });
    writeRecord({ sessionId: "a", uploadedVersion: 3, emailedVersion: 3 });
    expect(readRecord("a").uploadedVersion).toBe(3);
    expect(readRecord("b").uploadedVersion).toBeNull();
  });
});

describe("uploadStrip + waitForEmail", () => {
  it("saves the strip, then the email goes from queued to sent", async () => {
    let time = 0;
    const api = createMockApi({ latency: 0, scenario: () => null, now: () => time });
    const { session, sessionToken } = await api.createSession({
      booth: "free",
      tier: "free",
      mode: "single",
      settings: { filter: "warm", filterIntensity: 100, layout: "1x4", countdown: 3, shutterSound: true },
      email: "a@example.com",
      privacyConsent: true,
    });
    const link = { id: session.id, token: sessionToken };
    await uploadStrip(api, link, new Blob(["png"], { type: "image/png" }));
    expect((await api.getSession(link.id, link.token)).session.status).toBe("completed");

    await api.sendEmail(link.id, link.token);
    const status = await waitForEmail(api, link, () => false, async (ms) => void (time += ms));
    expect(status?.status).toBe("sent");
  });
});
