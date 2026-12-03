import type { Api } from "./api";
import { liveApi } from "./client";
import { mockApi } from "./mock";

export { ApiError, ERROR_CODES, errorMessage, type Api } from "./api";

/**
 * The one way the UI talks to the backend. `NEXT_PUBLIC_API_MODE=live` uses the
 * backend's `/api` Route Handlers; anything else (default) uses the mock.
 */
export const api: Api = process.env.NEXT_PUBLIC_API_MODE === "live" ? liveApi : mockApi;
