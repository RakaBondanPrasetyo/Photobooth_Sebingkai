import type {
  CreateSessionBody,
  CreateSessionResponse,
  EmailStatus,
  Frame,
  Order,
  Session,
  UpdateSessionBody,
  UploadUrlBody,
  UploadUrlResponse,
} from "./types";

/**
 * What the UI may ask the backend. Implemented by the live client (`client.ts`,
 * talks to `/api`) and the mock (`mock/`); components only see this interface.
 */
export interface Api {
  /** Published frames (`GET /frames?tier=`). */
  getFrames(query?: { tier?: "free" | "premium" }): Promise<{ frames: Frame[] }>;

  /** Premium: a fresh dynamic QRIS for the session (`POST /sessions/{id}/orders`). */
  createOrder(id: string, token: string): Promise<{ order: Order }>;
  /** Polled every 3 s and on "I'VE PAID". Paid comes only from the backend's webhook. */
  getOrder(orderId: string, token: string): Promise<{ order: Order }>;

  createSession(body: CreateSessionBody): Promise<CreateSessionResponse>;
  getSession(id: string, token: string): Promise<{ session: Session }>;
  updateSession(id: string, token: string, body: UpdateSessionBody): Promise<{ session: Session }>;

  createUploadUrl(id: string, token: string, body: UploadUrlBody): Promise<UploadUrlResponse>;
  /** PUT the bytes to the signed URL from `createUploadUrl`. */
  uploadFile(uploadUrl: string, file: Blob): Promise<void>;
  completeUpload(id: string, token: string, photoId: string): Promise<void>;

  sendEmail(id: string, token: string): Promise<{ status: "queued" }>;
  getEmailStatus(id: string, token: string): Promise<EmailStatus>;
}

/** Error codes the UI reacts to. Anything else is shown with its message. */
export const ERROR_CODES = {
  network: "NETWORK_ERROR",
  validation: "VALIDATION_ERROR",
  notFound: "SESSION_NOT_FOUND",
  expired: "SESSION_EXPIRED",
  notDraft: "SESSION_NOT_DRAFT",
  unauthorized: "UNAUTHORIZED",
  rateLimited: "RATE_LIMITED",
  uploadFailed: "UPLOAD_FAILED",
  paymentRequired: "PAYMENT_REQUIRED",
} as const;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** The session can't be used any more: start over from Step 01. */
  get sessionGone() {
    return (
      this.status === 404 ||
      this.status === 410 ||
      this.status === 401 ||
      this.code === ERROR_CODES.notFound ||
      this.code === ERROR_CODES.expired
    );
  }
}

/** A message that is safe to put on screen for any thrown value. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Something went wrong. Check your connection and try again.";
}
