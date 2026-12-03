import { beforeEach, describe, expect, it } from "vitest";
import { ApiError } from "../api";
import type { CreateSessionBody } from "../types";
import { createMockApi, EMAIL_DELAY_MS } from ".";
import type { Scenario } from "./scenario";

const body: CreateSessionBody = {
  booth: "free",
  tier: "free",
  mode: "single",
  settings: { frameColor: "curtain-red", filter: "warm", filterIntensity: 100, layout: "1x4", caption: "dua kota", countdown: 3, shutterSound: true },
  email: "nadia@example.com",
  privacyConsent: true,
};

function setup() {
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  let time = Date.UTC(2026, 11, 2);
  let scenario: Scenario | null = null;
  const make = () => createMockApi({ storage, latency: 0, now: () => time, scenario: () => scenario });
  return {
    api: make(),
    /** A second instance on the same storage = the page after a refresh. */
    reload: make,
    tick: (ms: number) => (time += ms),
    setScenario: (s: Scenario | null) => (scenario = s),
  };
}

const strip = new Blob([new Uint8Array(10)], { type: "image/png" });

async function uploadStrip(api: ReturnType<typeof createMockApi>, id: string, token: string) {
  const { uploadUrl, photoId } = await api.createUploadUrl(id, token, { kind: "strip_png", contentType: "image/png", size: strip.size });
  await api.uploadFile(uploadUrl, strip);
  await api.completeUpload(id, token, photoId);
}

const code = (p: Promise<unknown>) => p.then(() => null, (e: ApiError) => e.code);

describe("mock API · sessions", () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => (t = setup()));

  it("creates a draft session and returns a token", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    expect(session).toMatchObject({ status: "draft", booth: "free", tier: "free", email: "nadia@example.com" });
    expect(sessionToken).toMatch(/^tok_/);
  });

  it("validates email, consent and caption like the contract", async () => {
    expect(await code(t.api.createSession({ ...body, email: "nadia@" }))).toBe("VALIDATION_ERROR");
    expect(await code(t.api.createSession({ ...body, privacyConsent: false as true }))).toBe("VALIDATION_ERROR");
    expect(await code(t.api.createSession({ ...body, settings: { ...body.settings, caption: "x".repeat(31) } }))).toBe("VALIDATION_ERROR");
  });

  it("keeps the session across a refresh", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    const { session: again } = await t.reload().getSession(session.id, sessionToken);
    expect(again).toEqual(session);
  });

  it("rejects an unknown session or the wrong token", async () => {
    const { session } = await t.api.createSession(body);
    expect(await code(t.api.getSession("ses_nope", "tok"))).toBe("SESSION_NOT_FOUND");
    expect(await code(t.api.getSession(session.id, "tok_wrong"))).toBe("UNAUTHORIZED");
  });

  it("updates settings while draft, refuses once the strip is saved", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    const { session: updated } = await t.api.updateSession(session.id, sessionToken, {
      settings: { ...body.settings, layout: "2x2" },
      email: "dio@example.com",
    });
    expect(updated.settings.layout).toBe("2x2");
    expect(updated.email).toBe("dio@example.com");

    await uploadStrip(t.api, session.id, sessionToken);
    expect((await t.api.getSession(session.id, sessionToken)).session.status).toBe("completed");
    expect(await code(t.api.updateSession(session.id, sessionToken, { email: "x@example.com" }))).toBe("SESSION_NOT_DRAFT");
  });
});

describe("mock API · upload and email", () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => (t = setup()));

  it("refuses to email before a strip is saved", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    expect(await code(t.api.sendEmail(session.id, sessionToken))).toBe("NO_STRIP");
  });

  it("queues the email, then reports it sent", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    await uploadStrip(t.api, session.id, sessionToken);
    expect(await t.api.sendEmail(session.id, sessionToken)).toEqual({ status: "queued" });
    expect((await t.api.getEmailStatus(session.id, sessionToken)).status).toBe("queued");
    t.tick(EMAIL_DELAY_MS);
    const sent = await t.api.getEmailStatus(session.id, sessionToken);
    expect(sent.status).toBe("sent");
    expect(sent.sentAt).toBeTruthy();
  });

  it("email-fail: queued, then failed; a resend can succeed", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    await uploadStrip(t.api, session.id, sessionToken);
    t.setScenario("email-fail");
    await t.api.sendEmail(session.id, sessionToken);
    t.tick(EMAIL_DELAY_MS);
    expect((await t.api.getEmailStatus(session.id, sessionToken)).status).toBe("failed");

    t.setScenario(null);
    await t.api.sendEmail(session.id, sessionToken);
    t.tick(EMAIL_DELAY_MS);
    expect((await t.api.getEmailStatus(session.id, sessionToken)).status).toBe("sent");
  });

  it("upload-fail: the PUT fails", async () => {
    const { session, sessionToken } = await t.api.createSession(body);
    const { uploadUrl } = await t.api.createUploadUrl(session.id, sessionToken, { kind: "strip_png", contentType: "image/png", size: 10 });
    t.setScenario("upload-fail");
    expect(await code(t.api.uploadFile(uploadUrl, strip))).toBe("UPLOAD_FAILED");
  });
});

describe("mock API · scenarios", () => {
  it("rate-limit, expired and offline", async () => {
    const t = setup();
    const { session, sessionToken } = await t.api.createSession(body);
    t.setScenario("rate-limit");
    const err = await t.api.createSession(body).catch((e: ApiError) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(429);
    t.setScenario("expired");
    const gone = await t.api.getSession(session.id, sessionToken).catch((e: ApiError) => e);
    expect((gone as ApiError).sessionGone).toBe(true);
    t.setScenario("offline");
    expect(await code(t.api.getSession(session.id, sessionToken))).toBe("NETWORK_ERROR");
  });
});
