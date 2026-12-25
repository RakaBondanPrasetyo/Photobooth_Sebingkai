import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { liveApi } from "./client";

function mockFetch(status: number, body?: unknown) {
  const fn = vi.fn(async () =>
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("live API client", () => {
  it("sends JSON to /api with the session token", async () => {
    const fetch = mockFetch(200, { session: { id: "ses_1" } });
    await liveApi.updateSession("ses_1", "tok_1", { email: "a@b.co" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/sessions/ses_1");
    expect(init.method).toBe("PATCH");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok_1");
    expect(JSON.parse(init.body as string)).toEqual({ email: "a@b.co" });
  });

  it("asks for TURN servers with the room token", async () => {
    const fetch = mockFetch(200, { iceServers: [] });
    await liveApi.getIceServers("ab12", "guest_tok");
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/rooms/AB12/turn");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer guest_tok");
  });

  it("creates a session without a token", async () => {
    const fetch = mockFetch(201, { session: { id: "ses_1" }, sessionToken: "tok" });
    const res = await liveApi.createSession({
      booth: "free",
      tier: "free",
      mode: "single",
      settings: { filter: "warm", filterIntensity: 100, layout: "1x4", countdown: 3, shutterSound: true },
      email: "a@b.co",
      privacyConsent: true,
    });
    expect(res.sessionToken).toBe("tok");
    const init = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect((init[1].headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("turns the contract's error body into an ApiError", async () => {
    mockFetch(410, { error: { code: "SESSION_EXPIRED", message: "Expired." } });
    const err = (await liveApi.getSession("ses_1", "tok").catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 410, code: "SESSION_EXPIRED", message: "Expired." });
    expect(err.sessionGone).toBe(true);
  });

  it("handles 202 for email and non-JSON errors", async () => {
    mockFetch(202, { status: "queued" });
    expect(await liveApi.sendEmail("ses_1", "tok")).toEqual({ status: "queued" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Bad gateway", { status: 502 })));
    const err = (await liveApi.getEmailStatus("ses_1", "tok").catch((e) => e)) as ApiError;
    expect(err).toMatchObject({ status: 502, code: "HTTP_502" });
  });

  it("reports network failures with code NETWORK_ERROR", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    const err = (await liveApi.getSession("ses_1", "tok").catch((e) => e)) as ApiError;
    expect(err.code).toBe("NETWORK_ERROR");
  });

  it("PUTs the upload with its content type", async () => {
    const fetch = mockFetch(200);
    await liveApi.uploadFile("https://storage.example/signed", new Blob(["x"], { type: "image/png" }));
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://storage.example/signed");
    expect(init.method).toBe("PUT");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("image/png");
  });
});
