import type { NextRequest } from "next/server";
import { markAdminTransactionCashPaid } from "@/lib/server/admin/transactions-service";
import { requireAdmin } from "@/lib/server/auth/admin";
import { apiError, apiOk } from "@/lib/server/http/response";

/** Q34: the admin marks a waiting order paid in cash. */
export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ orderId: string }> },
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return apiError(auth.status, auth.code, auth.message);
  }

  const { orderId } = await ctx.params;
  try {
    const result = await markAdminTransactionCashPaid(orderId, auth.admin.email);
    if (!result.ok) {
      return apiError(result.status, result.code, result.message, result.headers);
    }
    return apiOk(result.data, result.status, result.headers);
  } catch (error) {
    console.error("POST /api/admin/transactions/[orderId]/cash failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Unable to mark the order paid.");
  }
}
