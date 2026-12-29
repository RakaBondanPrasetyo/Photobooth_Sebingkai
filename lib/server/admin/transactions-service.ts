import { z } from "zod";
import { getDb, type Database, type TransactionRow } from "../db";
import { getSessionById, updateSessionById } from "../db/repositories/sessions";
import {
  getTransactionByOrderId,
  listTransactionsAdmin,
  updateTransactionByOrderId,
  type AdminTransactionRecord,
  type TransactionSort,
} from "../db/repositories/transactions";
import type { ServiceResult } from "../sessions/service";
import { buildCsvBuffer, buildXlsxBuffer } from "./export";

export interface AdminTransactionDto {
  id: string;
  orderId: string;
  sessionId: string | null;
  booth: string | null;
  tier: string | null;
  mode: string | null;
  amount: number;
  status: TransactionRow["status"];
  paidAt: string | null;
  qrisExpiredAt: string | null;
  createdAt: string;
  email: string | null;
  itemLabel: string;
  /** Q34: how a paid order was paid. null while not paid. */
  method: "qris" | "cash" | null;
}

/** Q34: an order the admin marked paid in cash carries this in raw_webhook (no new column). */
export const CASH_SOURCE = "admin_cash";

function isCash(raw: TransactionRow["rawWebhook"]): boolean {
  return !!raw && raw.source === CASH_SOURCE;
}

export interface AdminTransactionsQuery {
  from?: string | null;
  to?: string | null;
  status?: string | null;
  page?: string | null;
  limit?: string | null;
  sort?: string | null;
}

const transactionsQuerySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  status: z.enum(["pending", "paid", "expired", "failed", "flagged"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z
    .enum(["createdAt_desc", "createdAt_asc", "amount_desc", "amount_asc"])
    .default("createdAt_desc"),
});

const exportQuerySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  status: z.enum(["pending", "paid", "expired", "failed", "flagged"]).optional(),
  sort: z
    .enum(["createdAt_desc", "createdAt_asc", "amount_desc", "amount_asc"])
    .default("createdAt_desc"),
  format: z.enum(["csv", "xlsx"]).default("csv"),
});

function parseOptionalDateBound(raw: string | null | undefined, endOfDay: boolean): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return endOfDay ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
  }
  return trimmed;
}

function toDto(record: AdminTransactionRecord): AdminTransactionDto {
  const { transaction: tx, session } = record;
  const frameName = session?.frameName ?? null;
  return {
    id: tx.id,
    orderId: tx.orderId,
    sessionId: tx.sessionId ?? null,
    booth: session?.booth ?? null,
    tier: session?.tier ?? null,
    mode: session?.mode ?? null,
    amount: tx.amount,
    status: tx.status,
    paidAt: tx.paidAt ? tx.paidAt.toISOString() : null,
    qrisExpiredAt: tx.qrisExpiredAt ? tx.qrisExpiredAt.toISOString() : null,
    createdAt: tx.createdAt.toISOString(),
    email: session?.email ?? null,
    itemLabel: frameName ? `Premium session · ${frameName}` : "Premium session",
    method: tx.status === "paid" ? (isCash(tx.rawWebhook) ? "cash" : "qris") : null,
  };
}

/**
 * Q34: cash at the booth. The admin marks a waiting order paid; the session opens like
 * after a Midtrans settlement. Only a pending order whose QR hasn't expired qualifies, and
 * a later Midtrans webhook for it is ignored (processMidtransWebhook keeps "paid").
 */
export async function markAdminTransactionCashPaid(
  orderId: string,
  adminEmail: string,
  deps: { db?: Database; now?: () => Date } = {},
): Promise<ServiceResult<{ transaction: AdminTransactionDto }>> {
  const db = deps.db ?? getDb();
  const now = deps.now?.() ?? new Date();
  const tx = await getTransactionByOrderId(orderId, db);
  if (!tx) {
    return { ok: false, status: 404, code: "ORDER_NOT_FOUND", message: "Order not found." };
  }
  const expired = !!tx.qrisExpiredAt && tx.qrisExpiredAt <= now;
  if (tx.status !== "pending" || expired) {
    return {
      ok: false,
      status: 409,
      code: "ORDER_NOT_PENDING",
      message: "Only an order that is still waiting for payment can be marked paid.",
    };
  }

  const updated =
    (await updateTransactionByOrderId(
      tx.orderId,
      {
        status: "paid",
        paidAt: now,
        rawWebhook: { source: CASH_SOURCE, markedBy: adminEmail, markedAt: now.toISOString() },
      },
      db,
    )) ?? tx;

  const session = tx.sessionId ? await getSessionById(tx.sessionId, db) : null;
  if (session && session.status !== "completed" && session.status !== "expired") {
    await updateSessionById(session.id, { status: "active", transactionId: tx.id }, db);
  }
  console.info(`[admin-cash] order_id=${tx.orderId} marked paid in cash by ${adminEmail}`);

  return {
    ok: true,
    status: 200,
    data: {
      transaction: toDto({
        transaction: updated,
        session: session
          ? { id: session.id, booth: session.booth, tier: session.tier, mode: session.mode, status: session.status, email: session.email, frameName: null }
          : null,
      } as AdminTransactionRecord),
    },
  };
}

export async function listAdminTransactions(
  query: AdminTransactionsQuery,
  deps: { db?: Database } = {},
): Promise<
  ServiceResult<{
    transactions: AdminTransactionDto[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>
> {
  const parsed = transactionsQuerySchema.safeParse({
    from: parseOptionalDateBound(query.from, false),
    to: parseOptionalDateBound(query.to, true),
    status: query.status || undefined,
    page: query.page ?? undefined,
    limit: query.limit ?? undefined,
    sort: query.sort || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid transaction query parameters.",
    };
  }

  const fromDate = parsed.data.from ? new Date(parsed.data.from) : undefined;
  const toDate = parsed.data.to ? new Date(parsed.data.to) : undefined;
  if (fromDate && toDate && fromDate > toDate) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DATE_RANGE",
      message: "'from' date must be earlier than or equal to 'to' date.",
    };
  }

  const db = deps.db ?? getDb();
  const { records, total } = await listTransactionsAdmin(
    {
      from: fromDate,
      to: toDate,
      status: parsed.data.status,
      page: parsed.data.page,
      limit: parsed.data.limit,
      sort: parsed.data.sort as TransactionSort,
    },
    db,
  );

  const totalPages = Math.max(1, Math.ceil(total / parsed.data.limit));

  return {
    ok: true,
    status: 200,
    data: {
      transactions: records.map(toDto),
      pagination: {
        page: parsed.data.page,
        limit: parsed.data.limit,
        total,
        totalPages,
      },
    },
  };
}

export async function exportAdminTransactions(
  query: Omit<AdminTransactionsQuery, "page" | "limit"> & { format?: string | null },
  deps: { db?: Database } = {},
): Promise<
  ServiceResult<{
    buffer: Buffer;
    contentType: string;
    filename: string;
  }>
> {
  const parsed = exportQuerySchema.safeParse({
    from: parseOptionalDateBound(query.from, false),
    to: parseOptionalDateBound(query.to, true),
    status: query.status || undefined,
    sort: query.sort || undefined,
    format: query.format || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid export query parameters.",
    };
  }

  const fromDate = parsed.data.from ? new Date(parsed.data.from) : undefined;
  const toDate = parsed.data.to ? new Date(parsed.data.to) : undefined;
  if (fromDate && toDate && fromDate > toDate) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_DATE_RANGE",
      message: "'from' date must be earlier than or equal to 'to' date.",
    };
  }

  const db = deps.db ?? getDb();
  const { records } = await listTransactionsAdmin(
    {
      from: fromDate,
      to: toDate,
      status: parsed.data.status,
      page: 1,
      limit: 10000,
      sort: parsed.data.sort as TransactionSort,
    },
    db,
  );

  const headers = [
    "Order ID",
    "Session ID",
    "Booth",
    "Tier",
    "Mode",
    "Item",
    "Email",
    "Amount (IDR)",
    "Status",
    "Method",
    "Paid At (UTC)",
    "Created At (UTC)",
  ];

  const rows = records.map((r) => {
    const dto = toDto(r);
    return [
      dto.orderId,
      dto.sessionId ?? "",
      dto.booth ?? "",
      dto.tier ?? "",
      dto.mode ?? "",
      dto.itemLabel,
      dto.email ?? "",
      dto.amount,
      dto.status,
      dto.method ?? "",
      dto.paidAt ?? "",
      dto.createdAt,
    ];
  });

  const stamp = new Date().toISOString().slice(0, 10);
  if (parsed.data.format === "xlsx") {
    return {
      ok: true,
      status: 200,
      data: {
        buffer: buildXlsxBuffer("Transactions", headers, rows),
        contentType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename: `transactions-${stamp}.xlsx`,
      },
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      buffer: buildCsvBuffer(headers, rows),
      contentType: "text/csv; charset=utf-8",
      filename: `transactions-${stamp}.csv`,
    },
  };
}
