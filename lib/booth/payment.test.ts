import { beforeEach, describe, expect, it } from "vitest";
import { createMockApi, FAIL_AFTER_MS, PAY_AFTER_MS, QRIS_TTL_MS } from "@/lib/api/mock";
import type { Scenario } from "@/lib/api/mock/scenario";
import { getLink } from "./link";
import { currentOrder, mmss, refreshOrder, rupiah, savedOrder, secondsLeft } from "./payment";
import { checkSession, saveSession } from "./remote";
import { DEFAULT_SETTINGS } from "./session";

let time: number;
let scenario: Scenario | null;
let api: ReturnType<typeof createMockApi>;
const settings = { ...DEFAULT_SETTINGS, booth: "premium" as const, email: "nadia@example.com" };

async function premiumSession() {
  const { frames } = await api.getFrames({ tier: "premium" });
  const frame = frames[0];
  const { link } = await saveSession(api, { ...settings, frameId: frame.id }, frame);
  return { link, frame };
}

beforeEach(() => {
  sessionStorage.clear();
  time = Date.UTC(2026, 11, 3, 10);
  scenario = null;
  const store = new Map<string, string>();
  api = createMockApi({
    latency: 0,
    now: () => time,
    scenario: () => scenario,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
  });
});

describe("formatting", () => {
  it("timer and price", () => {
    expect(mmss(292)).toBe("04:52");
    expect(mmss(0)).toBe("00:00");
    expect(rupiah(15000)).toBe("Rp15.000");
    expect(secondsLeft({ expiresAt: new Date(1000 + 61_500).toISOString() }, 1000)).toBe(61);
  });
});

describe("Premium session + QRIS (mock)", () => {
  it("a Premium session waits for payment and blocks the booth", async () => {
    const { link, frame } = await premiumSession();
    expect(getLink()?.tier).toBe("premium");
    const { session } = await api.getSession(link.id, link.token);
    expect(session).toMatchObject({ tier: "premium", status: "awaiting_payment" });
    expect(session.settings).toMatchObject({ frameId: frame.id, layout: "1x4" });
    expect(await checkSession(api)).toBe("unpaid");
  });

  it("shows Rp15.000 for the picked frame and becomes paid after the mock delay", async () => {
    const { link } = await premiumSession();
    const order = await currentOrder(api, link);
    expect(order).toMatchObject({ amount: 15000, status: "pending", itemLabel: "Premium session · Retro Film", merchantName: "photo/booth studio" });
    expect(secondsLeft(order, time)).toBe(QRIS_TTL_MS / 1000);
    expect(order.qrisString).toContain("5802ID");

    time += PAY_AFTER_MS;
    expect((await refreshOrder(api, link, order)).status).toBe("paid");
    expect(await checkSession(api)).toBe("ok");
  });

  it("reopening the pop-up reuses the same QR; a fresh one is a new order", async () => {
    const { link } = await premiumSession();
    const first = await currentOrder(api, link);
    expect(savedOrder(link.id)?.orderId).toBe(first.orderId);
    expect((await currentOrder(api, link)).orderId).toBe(first.orderId);
    expect((await currentOrder(api, link, true)).orderId).not.toBe(first.orderId);
  });

  it("qris-expire: expires, then a new QR is made automatically on reopen", async () => {
    scenario = "qris-expire";
    const { link } = await premiumSession();
    const order = await currentOrder(api, link);
    time += 21_000;
    expect((await refreshOrder(api, link, order)).status).toBe("expired");
    const next = await currentOrder(api, link);
    expect(next.orderId).not.toBe(order.orderId);
    expect(next.status).toBe("pending");
  });

  it("qris-fail and unpaid", async () => {
    scenario = "qris-fail";
    const { link } = await premiumSession();
    const failing = await currentOrder(api, link);
    time += FAIL_AFTER_MS;
    expect((await refreshOrder(api, link, failing)).status).toBe("failed");

    scenario = "unpaid";
    const waiting = await currentOrder(api, link, true);
    time += 4 * 60 * 1000;
    expect((await refreshOrder(api, link, waiting)).status).toBe("pending");
  });

  it("settings can still change before paying; uploads need payment", async () => {
    const { link, frame } = await premiumSession();
    await expect(
      api.createUploadUrl(link.id, link.token, { kind: "strip_png", contentType: "image/png", size: 10 }),
    ).rejects.toMatchObject({ status: 402 });
    const again = await saveSession(api, { ...settings, frameId: "prom-night", caption: "prom" }, { ...frame, id: "prom-night" });
    expect(again.created).toBe(false);
  });

  it("switching Free → Premium starts a new session", async () => {
    const free = await saveSession(api, { ...settings, booth: "free" });
    const { link } = await premiumSession();
    expect(link.id).not.toBe(free.link.id);
  });
});
