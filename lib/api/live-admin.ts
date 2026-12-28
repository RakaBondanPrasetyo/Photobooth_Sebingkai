import type { AdminWallItem, ModerationStatus, Transaction, TransactionStatus } from "./types";

/**
 * The backend's admin rows differ from the shapes in API_CONTRACT.md §7 (Q31). These
 * accept both, so the admin screens keep working whichever one the server sends.
 */

export interface LiveWallItem {
  id: string;
  slug: string;
  imageUrl: string;
  caption: string;
  displayName?: string | null;
  status?: ModerationStatus;
  wallStatus?: ModerationStatus;
  requestedAt?: string;
  createdAt?: string;
  decidedAt?: string | null;
  approvedAt?: string | null;
}

export function toWallItem(w: LiveWallItem): AdminWallItem {
  return {
    id: w.id,
    slug: w.slug,
    imageUrl: w.imageUrl,
    caption: w.caption,
    displayName: w.displayName ?? undefined,
    status: w.status ?? w.wallStatus ?? "pending",
    requestedAt: w.requestedAt ?? w.createdAt ?? "",
    decidedAt: w.decidedAt ?? w.approvedAt ?? undefined,
  };
}

export interface LiveTransaction {
  orderId: string;
  sessionId: string | null;
  mode?: string | null;
  amount: number;
  status: TransactionStatus;
  itemLabel?: string;
  email?: string;
  createdAt: string;
  paidAt?: string | null;
  method?: "qris" | "cash" | null;
}

export function toTransaction(t: LiveTransaction): Transaction {
  return {
    orderId: t.orderId,
    sessionId: t.sessionId ?? "",
    amount: t.amount,
    status: t.status,
    itemLabel: t.itemLabel ?? (t.mode === "together" ? "Premium · Together" : "Premium session"),
    email: t.email,
    createdAt: t.createdAt,
    paidAt: t.paidAt ?? undefined,
    method: t.method ?? (t.status === "paid" ? "qris" : undefined),
  };
}
