import { type Api, ApiError, ERROR_CODES } from "../api";
import type { CreateSessionBody, EmailStatus, Order, PhotoKind, Session, SessionSettings } from "../types";
import { MOCK_FRAMES } from "./frames";
import { readScenario, type Scenario } from "./scenario";

/**
 * In-browser stand-in for the backend, same shapes as docs/API_CONTRACT.md.
 * Data lives in localStorage so a refresh behaves like a real server.
 *
 * Assumptions until the backend answers (API_CONTRACT.md, "Pertanyaan"):
 * - a Free session starts as `draft` and becomes `completed` once its
 *   `strip_png` upload is completed;
 * - the email always carries the latest completed strip;
 * - too many sessions → 429 `RATE_LIMITED`;
 * - a Premium session starts as `awaiting_payment`, may still be PATCHed then,
 *   and becomes `active` once an order is paid;
 * - `GET /orders/{id}` uses the session's bearer token.
 *
 * Payment demo: an order is paid ~8 s after it is created, as if the QR were
 * scanned. `?mock=unpaid | qris-expire | qris-fail` change that.
 */

interface StoredSession {
  session: Session;
  token: string;
  photos: Record<string, { kind: PhotoKind; complete: boolean }>;
  email?: { queuedAt: number; fail: boolean; sentAt?: string };
}

interface StoredOrder {
  order: Order;
  createdAt: number;
  /** When the mock "webhook" settles it, and how. */
  settleAt: number | null;
  outcome: "paid" | "failed";
}

interface Db {
  sessions: Record<string, StoredSession>;
  orders?: Record<string, StoredOrder>;
}

export interface MockOptions {
  storage?: Pick<Storage, "getItem" | "setItem">;
  now?: () => number;
  /** Network latency in ms (0 in tests). */
  latency?: number;
  scenario?: () => Scenario | null;
}

const DB_KEY = "photobooth.mock-api.v1";
/** How long the mock "email worker" takes to deliver (or fail). */
export const EMAIL_DELAY_MS = 1500;
const CAPTION_MAX = 30;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPLOAD_PREFIX = "mock-upload://";
export const PREMIUM_PRICE = 15000;
/** Midtrans-like QRIS lifetime (the pop-up shows ~05:00). */
export const QRIS_TTL_MS = 5 * 60 * 1000;
export const PAY_AFTER_MS = 8000;
export const FAIL_AFTER_MS = 6000;
const EXPIRE_DEMO_MS = 20000;

/** A plausible (not payable) QRIS payload: EMVCo tags, ID, amount, merchant. */
function fakeQris(orderId: string, amount: number) {
  const tag = (id: string, v: string) => `${id}${String(v.length).padStart(2, "0")}${v}`;
  const body =
    tag("00", "01") + tag("01", "12") + tag("26", tag("00", "ID.CO.MOCK.WWW") + tag("01", orderId)) +
    tag("52", "7221") + tag("53", "360") + tag("54", String(amount)) + tag("58", "ID") +
    tag("59", "photo/booth studio") + tag("60", "JAKARTA") + "6304";
  return body + "MOCK";
}

const randomId = (prefix: string) =>
  `${prefix}_${Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join("")}`;

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

export function createMockApi(opts: MockOptions = {}): Api {
  // Browser only: on the server (prerender) the mock is never called, and Node's
  // own experimental localStorage must not be touched.
  const storage = opts.storage ?? (typeof window === "undefined" ? memoryStorage() : window.localStorage);
  const now = opts.now ?? Date.now;
  const scenario = opts.scenario ?? readScenario;

  const load = (): Db => {
    try {
      const raw = storage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw) as Db;
    } catch {
      // Corrupt mock data: start over.
    }
    return { sessions: {} };
  };
  const save = (db: Db) => {
    try {
      storage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Storage full: the mock keeps working for this call only.
    }
  };

  /** Simulated network: latency plus the offline scenario. */
  async function net() {
    const s = scenario();
    const ms = s === "slow" ? 2500 : (opts.latency ?? 350);
    if (ms) await new Promise((r) => setTimeout(r, ms));
    if (s === "offline") throw new ApiError(0, ERROR_CODES.network, "Can't reach the booth server. Check your connection and try again.");
  }

  function authorized(db: Db, id: string, token: string): StoredSession {
    if (scenario() === "expired") throw new ApiError(410, ERROR_CODES.expired, "This booth session has expired. Let's start a new one.");
    const s = db.sessions[id];
    if (!s) throw new ApiError(404, ERROR_CODES.notFound, "We couldn't find this booth session. Let's start a new one.");
    if (s.token !== token) throw new ApiError(401, ERROR_CODES.unauthorized, "This booth session belongs to another device.");
    return s;
  }

  function validate(settings: SessionSettings, email: string | undefined) {
    if (email !== undefined && !EMAIL_RE.test(email.trim()))
      throw new ApiError(400, ERROR_CODES.validation, "That email doesn't look right.");
    if ((settings.caption ?? "").length > CAPTION_MAX)
      throw new ApiError(400, ERROR_CODES.validation, `Captions can be up to ${CAPTION_MAX} characters.`);
  }

  function emailStatus(s: StoredSession): EmailStatus | null {
    if (!s.email) return null;
    if (now() - s.email.queuedAt < EMAIL_DELAY_MS) return { status: "queued" };
    if (s.email.fail) return { status: "failed" };
    return { status: "sent", sentAt: s.email.sentAt ?? new Date(s.email.queuedAt + EMAIL_DELAY_MS).toISOString() };
  }

  /** Settles the order by time (the stand-in for Midtrans + webhook). */
  function settle(db: Db, o: StoredOrder): Order {
    const t = now();
    if (o.order.status === "pending") {
      if (o.settleAt !== null && t >= o.settleAt) {
        o.order = { ...o.order, status: o.outcome };
        if (o.outcome === "paid") {
          const s = db.sessions[o.order.sessionId];
          if (s && s.session.status === "awaiting_payment") s.session = { ...s.session, status: "active" };
        }
      } else if (t >= Date.parse(o.order.expiresAt)) {
        o.order = { ...o.order, status: "expired" };
      }
    }
    return o.order;
  }

  return {
    async getFrames(query) {
      await net();
      return { frames: MOCK_FRAMES.filter((f) => !query?.tier || f.tier === query.tier) };
    },

    async createOrder(id, token) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      if (s.session.tier !== "premium") throw new ApiError(409, "NOT_PREMIUM", "Only Premium sessions need a payment.");
      if (s.session.status !== "awaiting_payment")
        throw new ApiError(409, "ALREADY_PAID", "This session is already paid.");
      const sc = scenario();
      const t = now();
      const frame = MOCK_FRAMES.find((f) => f.id === s.session.settings.frameId);
      const orderId = randomId("ord");
      const order: Order = {
        orderId,
        sessionId: id,
        amount: PREMIUM_PRICE,
        status: "pending",
        qrisString: fakeQris(orderId, PREMIUM_PRICE),
        merchantName: "photo/booth studio",
        nmid: "ID1026331870492",
        itemLabel: `Premium session · ${frame?.name ?? "Premium frame"}`,
        expiresAt: new Date(t + (sc === "qris-expire" ? EXPIRE_DEMO_MS : QRIS_TTL_MS)).toISOString(),
      };
      db.orders ??= {};
      db.orders[orderId] = {
        order,
        createdAt: t,
        settleAt: sc === "unpaid" || sc === "qris-expire" ? null : t + (sc === "qris-fail" ? FAIL_AFTER_MS : PAY_AFTER_MS),
        outcome: sc === "qris-fail" ? "failed" : "paid",
      };
      save(db);
      return { order };
    },

    async getOrder(orderId, token) {
      await net();
      const db = load();
      const o = db.orders?.[orderId];
      if (!o) throw new ApiError(404, "ORDER_NOT_FOUND", "We couldn't find this payment. Let's make a new QR.");
      authorized(db, o.order.sessionId, token);
      const order = settle(db, o);
      save(db);
      return { order };
    },

    async createSession(body: CreateSessionBody) {
      await net();
      if (scenario() === "rate-limit")
        throw new ApiError(429, ERROR_CODES.rateLimited, "Too many strips from this network. Please wait a minute and try again.");
      if (body.privacyConsent !== true) throw new ApiError(400, ERROR_CODES.validation, "Please agree to the Privacy Policy.");
      if (!body.email) throw new ApiError(400, ERROR_CODES.validation, "Add an email so we can send your strip.");
      validate(body.settings, body.email);
      const db = load();
      const session: Session = {
        id: randomId("ses"),
        tier: body.tier,
        mode: body.mode,
        booth: body.booth,
        status: body.tier === "premium" ? "awaiting_payment" : "draft",
        settings: body.settings,
        email: body.email.trim(),
        createdAt: new Date(now()).toISOString(),
      };
      const sessionToken = randomId("tok");
      db.sessions[session.id] = { session, token: sessionToken, photos: {} };
      save(db);
      return { session, sessionToken };
    },

    async getSession(id, token) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      // A payment may have landed since the last poll.
      Object.values(db.orders ?? {})
        .filter((o) => o.order.sessionId === id)
        .forEach((o) => settle(db, o));
      save(db);
      return { session: s.session };
    },

    async updateSession(id, token, body) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      // Premium may still change frame/filter/caption after paying, before the strip exists (Q9).
      if (s.session.status !== "draft" && s.session.status !== "awaiting_payment" && s.session.status !== "active")
        throw new ApiError(409, ERROR_CODES.notDraft, "This strip is already developed, so its settings can't change.");
      validate(body.settings ?? s.session.settings, body.email);
      s.session = {
        ...s.session,
        settings: body.settings ?? s.session.settings,
        email: body.email?.trim() ?? s.session.email,
      };
      save(db);
      return { session: s.session };
    },

    async createUploadUrl(id, token, body) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      if (s.session.status === "awaiting_payment")
        throw new ApiError(402, ERROR_CODES.paymentRequired, "This Premium session isn't paid yet.");
      if (!body.size || body.size > 20 * 1024 * 1024)
        throw new ApiError(400, ERROR_CODES.validation, "That file is too large to save.");
      const photoId = randomId("pho");
      s.photos[photoId] = { kind: body.kind, complete: false };
      save(db);
      return { uploadUrl: `${UPLOAD_PREFIX}${id}/${photoId}`, photoId };
    },

    async uploadFile(uploadUrl, file) {
      await net();
      if (!uploadUrl.startsWith(UPLOAD_PREFIX) || !file.size || scenario() === "upload-fail")
        throw new ApiError(500, ERROR_CODES.uploadFailed, "We couldn't save your strip. Please try again.");
    },

    async completeUpload(id, token, photoId) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      const photo = s.photos[photoId];
      if (!photo) throw new ApiError(404, "PHOTO_NOT_FOUND", "We couldn't find that upload. Please try again.");
      photo.complete = true;
      if (photo.kind === "strip_png" && (s.session.status === "draft" || s.session.status === "active"))
        s.session = { ...s.session, status: "completed" };
      save(db);
    },

    async sendEmail(id, token) {
      await net();
      const db = load();
      const s = authorized(db, id, token);
      if (!Object.values(s.photos).some((p) => p.kind === "strip_png" && p.complete))
        throw new ApiError(409, "NO_STRIP", "Your strip isn't saved yet, so there's nothing to send.");
      s.email = { queuedAt: now(), fail: scenario() === "email-fail" };
      save(db);
      return { status: "queued" as const };
    },

    async getEmailStatus(id, token) {
      await net();
      const s = authorized(load(), id, token);
      const status = emailStatus(s);
      if (!status) throw new ApiError(404, "EMAIL_NOT_FOUND", "No email has been sent for this strip yet.");
      return status;
    },
  };
}

export const mockApi = createMockApi();
