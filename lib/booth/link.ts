/**
 * Which backend session this tab is working on (id + bearer token from
 * `POST /sessions`). sessionStorage: survives a refresh, not a new tab.
 */

export interface SessionLink {
  id: string;
  token: string;
}

const KEY = "photobooth.session-link.v1";

export function getLink(): SessionLink | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SessionLink>;
    return typeof v.id === "string" && typeof v.token === "string" ? { id: v.id, token: v.token } : null;
  } catch {
    return null;
  }
}

export function setLink(link: SessionLink) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(link));
  } catch {
    // Blocked storage: the session works until the next refresh.
  }
}

export function clearLink() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
