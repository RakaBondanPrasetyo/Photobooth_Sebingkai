import { type Api, ApiError, ERROR_CODES } from "./api";
import type { ApiErrorBody, RoomCreated, ShareState } from "./types";
import { type LiveTransaction, type LiveWallItem, toTransaction, toWallItem } from "./live-admin";

/** Live client for the backend's Route Handlers under `/api` (same origin, API_CONTRACT.md). */

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

async function request<T>(method: Method, path: string, opts: { token?: string; body?: unknown } = {}): Promise<T> {
  const raw = opts.body instanceof Blob;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = raw ? (opts.body as Blob).type : "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: opts.body === undefined ? undefined : raw ? (opts.body as Blob) : JSON.stringify(opts.body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, ERROR_CODES.network, "Can't reach the booth server. Check your connection and try again.");
  }

  if (res.status === 202 || res.status === 204) {
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, err?.code ?? `HTTP_${res.status}`, err?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

const enc = encodeURIComponent;

const rangeQuery = (r: { from?: string; to?: string }, extra: Record<string, string> = {}) => {
  const q = new URLSearchParams(extra);
  // The admin's own calendar days; a bare date would be read as a UTC day.
  if (r.from) q.set("from", new Date(`${r.from}T00:00:00`).toISOString());
  if (r.to) q.set("to", new Date(`${r.to}T23:59:59.999`).toISOString());
  const s = q.toString();
  return s ? `?${s}` : "";
};

/**
 * Links people open on another device use the address this page is on, so a wrong
 * NEXT_PUBLIC_APP_URL on the server can't send a guest to localhost.
 */
const onThisSite = (path: string, fallback: string) =>
  typeof window === "undefined" ? fallback : `${window.location.origin}${path}`;
const shareHere = (s: ShareState): ShareState => ({ ...s, url: onThisSite(`/s/${enc(s.slug)}`, s.url) });

const TRANSACTIONS_PAGE = 100;

export const liveApi: Api = {
  getFrames: (query) => request("GET", `/frames${query?.tier ? `?tier=${enc(query.tier)}` : ""}`),
  createOrder: (id, token) => request("POST", `/sessions/${enc(id)}/orders`, { token, body: {} }),
  getOrder: (orderId, token) => request("GET", `/orders/${enc(orderId)}`, { token }),

  createSession: (body) => request("POST", "/sessions", { body }),
  getSession: (id, token) => request("GET", `/sessions/${enc(id)}`, { token }),
  updateSession: (id, token, body) => request("PATCH", `/sessions/${enc(id)}`, { token, body }),

  createUploadUrl: (id, token, body) => request("POST", `/sessions/${enc(id)}/photos/upload-url`, { token, body }),
  async uploadFile(uploadUrl, file) {
    let res: Response;
    try {
      res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    } catch {
      throw new ApiError(0, ERROR_CODES.network, "Upload interrupted. Check your connection and try again.");
    }
    if (!res.ok) throw new ApiError(res.status, ERROR_CODES.uploadFailed, "We couldn't save your strip. Please try again.");
  },
  completeUpload: (id, token, photoId) =>
    request("POST", `/sessions/${enc(id)}/photos/${enc(photoId)}/complete`, { token, body: {} }),

  sendEmail: (id, token) => request("POST", `/sessions/${enc(id)}/email`, { token, body: {} }),
  getEmailStatus: (id, token) => request("GET", `/sessions/${enc(id)}/email`, { token }),

  createShare: (id, token) => request<ShareState>("POST", `/sessions/${enc(id)}/share`, { token, body: {} }).then(shareHere),
  getShareState: (id, token) => request<ShareState>("GET", `/sessions/${enc(id)}/share`, { token }).then(shareHere),
  updateShare: (id, token, body) => request<ShareState>("PATCH", `/sessions/${enc(id)}/share`, { token, body }).then(shareHere),
  getShare: (slug) => request("GET", `/shares/${enc(slug)}`),
  getWall: (limit) => request("GET", `/wall?limit=${limit}`),
  getFrameOverlay: (id, token, frameId) => request("GET", `/sessions/${enc(id)}/frames/${enc(frameId)}/overlay`, { token }),

  // Admin: the httpOnly cookie rides along (same origin), no token.
  adminLogin: (email, password) => request("POST", "/admin/login", { body: { email, password } }),
  adminLogout: () => request("POST", "/admin/logout", { body: {} }),
  adminMe: () => request("GET", "/admin/me"),
  adminListFrames: () => request("GET", "/admin/frames"),
  adminCreateFrame: (body) => request("POST", "/admin/frames", { body }),
  // PATCH leaves out-of-body fields as they are, and JSON drops `undefined`: a cleared tag or
  // description has to go as null, or the old one stays.
  adminUpdateFrame: (id, body) =>
    request("PATCH", `/admin/frames/${enc(id)}`, { body: { ...body, tag: body.tag ?? null, description: body.description ?? null } }),
  adminDeleteFrame: (id) => request("DELETE", `/admin/frames/${enc(id)}`),
  adminUploadOverlay: (id, png) => request("PUT", `/admin/frames/${enc(id)}/overlay`, { body: png }),
  async adminListWall(status) {
    const { items } = await request<{ items: LiveWallItem[] }>("GET", `/admin/wall?limit=100${status ? `&status=${enc(status)}` : ""}`);
    return { items: items.map(toWallItem) };
  },
  async adminSetWallStatus(id, status) {
    const { item } = await request<{ item: LiveWallItem }>("PATCH", `/admin/wall/${enc(id)}`, { body: { status } });
    return { item: toWallItem(item) };
  },
  async adminListTransactions(range) {
    // The server sends pages; the totals on the screen need every order in the range.
    const rows: LiveTransaction[] = [];
    for (let page = 1, pages = 1; page <= pages; page++) {
      const res = await request<{ transactions: LiveTransaction[]; pagination?: { totalPages: number } }>(
        "GET",
        `/admin/transactions${rangeQuery(range, { page: String(page), limit: String(TRANSACTIONS_PAGE) })}`,
      );
      rows.push(...res.transactions);
      pages = res.pagination?.totalPages ?? 1;
    }
    return { transactions: rows.map(toTransaction) };
  },
  async adminMarkCashPaid(orderId) {
    const { transaction } = await request<{ transaction: LiveTransaction }>("POST", `/admin/transactions/${enc(orderId)}/cash`, { body: {} });
    return { transaction: toTransaction(transaction) };
  },
  async adminExportTransactions(range, format) {
    let res: Response;
    try {
      res = await fetch(`/api/admin/transactions/export${rangeQuery(range, { format })}`, { cache: "no-store" });
    } catch {
      throw new ApiError(0, ERROR_CODES.network, "Can't reach the booth server. Check your connection and try again.");
    }
    if (!res.ok) {
      const err = ((await res.json().catch(() => null)) as ApiErrorBody | null)?.error;
      throw new ApiError(res.status, err?.code ?? `HTTP_${res.status}`, err?.message ?? "The export failed. Please try again.");
    }
    return res.blob();
  },

  async createRoom(id, token, body) {
    const room = await request<RoomCreated>("POST", `/sessions/${enc(id)}/room`, { token, body });
    return { ...room, joinUrl: onThisSite(`/t/${enc(room.code)}`, room.joinUrl) };
  },
  getRoom: (code) => request("GET", `/rooms/${enc(code.toUpperCase())}`),
  joinRoom: (code, guestName) => request("POST", `/rooms/${enc(code.toUpperCase())}/join`, { body: { guestName } }),
  getIceServers: (code, token) => request("GET", `/rooms/${enc(code.toUpperCase())}/turn`, { token }),
};
