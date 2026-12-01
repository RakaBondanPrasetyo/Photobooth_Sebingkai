/**
 * Request/response types shared with the backend, mirroring docs/API_CONTRACT.md.
 * Phase 1 only needs the Memory Wall shape; the rest is added in phase 3.
 */

/** `GET /wall?limit=12` (API_CONTRACT.md §5). Only admin-approved strips are ever returned. */
export interface WallItem {
  id: string;
  imageUrl: string;
  caption: string;
  handle?: string;
  approvedAt: string;
}
