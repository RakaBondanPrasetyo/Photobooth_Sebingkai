import type { DateRange, Transaction, TransactionStatus } from "../types";
import account from "./fixtures/admin-account.json";

/** Demo admin of the mock API (fixtures/admin-account.json, documented in README). */
export const MOCK_ADMIN = { email: account.email, password: account.password };

/**
 * Sample transactions so the admin table has history in a demo: one or two a day
 * from 11 Nov to 9 Dec 2026, mostly paid, with some expired, failed and one
 * flagged (a webhook whose amount didn't match, PRD edge cases).
 */
const NAMES = ["mira", "dio", "ayu", "kenzo", "lina", "nadia", "raka", "sari", "budi", "tari"];
const FRAMES = ["Retro Film", "Ketupat Lebaran", "Prom Night", "Confetti Birthday", "Love Letter", "Polaroid Classic"];
const STATUSES: TransactionStatus[] = ["paid", "paid", "paid", "expired", "paid", "failed", "paid", "paid"];

export const SAMPLE_TRANSACTIONS: Transaction[] = Array.from({ length: 36 }, (_, i) => {
  const day = 11 + Math.floor((i * 29) / 36);
  const created = Date.UTC(2026, 10, day, 3 + ((i * 5) % 12), (i * 17) % 60);
  const status: TransactionStatus = i === 20 ? "flagged" : STATUSES[i % STATUSES.length];
  const id = String(1000 + i * 37).padStart(6, "0");
  return {
    orderId: `ord_demo${id}`,
    sessionId: `ses_demo${id}`,
    amount: 15000,
    status,
    itemLabel: `Premium session · ${FRAMES[i % FRAMES.length]}`,
    email: `${NAMES[i % NAMES.length]}${i}@example.com`,
    createdAt: new Date(created).toISOString(),
    paidAt: status === "paid" || status === "flagged" ? new Date(created + 40_000).toISOString() : undefined,
    method: status === "paid" ? (i % 9 === 4 ? "cash" : "qris") : undefined,
  };
});

/** Inclusive day range on the local calendar (`YYYY-MM-DD`). */
export function inRange(iso: string, range: DateRange): boolean {
  const t = new Date(iso);
  const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  return (!range.from || day >= range.from) && (!range.to || day <= range.to);
}

const cell = (v: string | number | undefined) => {
  const s = v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Recap as CSV (PRD F24), one row per transaction, oldest first. */
export function transactionsCsv(rows: Transaction[]): string {
  const head = ["order_id", "session_id", "created_at", "paid_at", "status", "method", "amount_idr", "item", "email"];
  const body = [...rows]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((t) => [t.orderId, t.sessionId, t.createdAt, t.paidAt, t.status, t.method, t.amount, t.itemLabel, t.email].map(cell).join(","));
  return [head.join(","), ...body].join("\n") + "\n";
}
