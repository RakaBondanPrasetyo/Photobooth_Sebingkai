/**
 * Request/response types shared with the backend, mirroring docs/API_CONTRACT.md.
 * Phase 3 covers frames, sessions, photo upload and email; later phases add
 * orders (4), share/wall (5) and rooms (7) as their screens are built.
 */

export type Booth = "free" | "premium" | "frame" | "filter" | "together";
export type Tier = "free" | "premium";
export type Mode = "single" | "together";
export type FilterId = "original" | "warm" | "bw" | "film" | "sepia" | "soft-glow" | "faded-90s" | "cool-blue";
export type FrameColor = "curtain-red" | "ink" | "cream" | "sage" | "mustard" | "mauve";
/** Free: "1x4" | "2x2" | "1x3". Premium: whatever the frame defines. */
export type Layout = string;

export type SessionStatus = "draft" | "awaiting_payment" | "active" | "completed" | "expired";

export interface SessionSettings {
  frameId?: string;
  frameColor?: FrameColor;
  filter: FilterId;
  /** 0–100 */
  filterIntensity: number;
  layout: Layout;
  caption?: string;
  countdown: 3 | 5 | 10;
  shutterSound: boolean;
}

export interface Session {
  id: string;
  tier: Tier;
  mode: Mode;
  booth: Booth;
  status: SessionStatus;
  settings: SessionSettings;
  email?: string;
  createdAt: string;
}

/** `POST /sessions` (§2). */
export interface CreateSessionBody {
  booth: Booth;
  tier: Tier;
  mode: Mode;
  settings: SessionSettings;
  email: string;
  privacyConsent: true;
}

export interface CreateSessionResponse {
  session: Session;
  sessionToken: string;
}

/** `PATCH /sessions/{id}` (§2): only while the session is a draft. */
export interface UpdateSessionBody {
  settings?: SessionSettings;
  email?: string;
}

/** `POST /sessions/{id}/photos/upload-url` (§4). */
export type PhotoKind = "strip_png" | "gif" | "pdf";

export interface UploadUrlBody {
  kind: PhotoKind;
  contentType: string;
  size: number;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  photoId: string;
}

/** `GET /sessions/{id}/email` (§4). */
export type EmailState = "queued" | "sent" | "failed";

export interface EmailStatus {
  status: EmailState;
  sentAt?: string;
}

/** Error body for every non-2xx response. */
export interface ApiErrorBody {
  error: { code: string; message: string };
}

/** `GET /wall?limit=12` (API_CONTRACT.md §5). Only admin-approved strips are ever returned. */
export interface WallItem {
  id: string;
  imageUrl: string;
  caption: string;
  handle?: string;
  approvedAt: string;
}
