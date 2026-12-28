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

  it("invites guests to the address the host is on, not the server's APP_URL", async () => {
    vi.stubGlobal("window", { location: { origin: "https://booth.example" } });
    mockFetch(201, { code: "AB12", joinUrl: "http://localhost:3000/t/AB12", expiresAt: "2026-12-25T10:00:00.000Z" });
    const room = await liveApi.createRoom("ses_1", "tok", { hostName: "A" });
    expect(room.joinUrl).toBe("https://booth.example/t/AB12");
  });

  it("reads every page of the backend's transactions, without itemLabel or email", async () => {
    const row = (orderId: string, mode: string) => ({
      id: orderId, orderId, sessionId: null, booth: "premium", tier: "premium", mode, amount: 15000, status: "paid",
      paidAt: null, qrisExpiredAt: null, createdAt: "2026-12-25T10:00:00.000Z",
    });
    const fetch = vi.fn(async (url: string) => {
      const page = new URL(url, "http://x").searchParams.get("page");
      return Response.json({ transactions: [page === "1" ? row("o1", "single") : row("o2", "together")], pagination: { totalPages: 2 } });
    });
    vi.stubGlobal("fetch", fetch);
    const { transactions } = await liveApi.adminListTransactions({ from: "2026-12-01", to: "2026-12-25" });
    expect(transactions.map((t) => t.itemLabel)).toEqual(["Premium session", "Premium · Together"]);
    const q = new URL(fetch.mock.calls[0][0], "http://x").searchParams;
    expect(q.get("from")).toBe(new Date("2026-12-01T00:00:00").toISOString());
    expect(q.get("to")).toBe(new Date("2026-12-25T23:59:59.999").toISOString());
  });

  it("reads the backend's wallStatus, so an approved strip can be taken down", async () => {
    mockFetch(200, { items: [{ id: "w1", slug: "s", imageUrl: "", caption: "", displayName: null, mode: "single", wallStatus: "approved", approvedAt: "2026-12-25T10:00:00.000Z", createdAt: "2026-12-24T10:00:00.000Z" }] });
    const { items } = await liveApi.adminListWall("approved");
    expect(items[0]).toMatchObject({ status: "approved", requestedAt: "2026-12-24T10:00:00.000Z", decidedAt: "2026-12-25T10:00:00.000Z" });
  });

  it("sends a cleared tag and description as null, so the backend drops the old ones", async () => {
    const fetch = mockFetch(200, { frame: {} });
    const body = { id: "f", name: "F", category: "classic", tier: "premium", layout: "1x1", slots: [{ x: 0, y: 0, w: 100, h: 100 }], caption: null, published: true } as const;
    await liveApi.adminUpdateFrame("f", { ...body, slots: [...body.slots], tag: undefined, description: undefined });
    await liveApi.adminUpdateFrame("f", { ...body, slots: [...body.slots], tag: "new", description: "Hi" });
    const sent = (fetch.mock.calls as unknown as [string, RequestInit][]).map(([, init]) => JSON.parse(init.body as string));
    expect(sent[0]).toMatchObject({ tag: null, description: null, published: true });
    expect(sent[1]).toMatchObject({ tag: "new", description: "Hi" });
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
