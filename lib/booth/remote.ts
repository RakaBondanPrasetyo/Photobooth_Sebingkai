import { type Api, ApiError, ERROR_CODES } from "@/lib/api";
import type { SessionSettings } from "@/lib/api/types";
import { getLink, type SessionLink, setLink } from "./link";
import type { BoothSettings } from "./session";

/** Booth settings in the contract's `Session.settings` shape. */
export function toSessionSettings(s: BoothSettings): SessionSettings {
  return {
    frameColor: s.frameColor,
    filter: s.filter,
    filterIntensity: s.filterIntensity,
    layout: s.layout,
    caption: s.caption.trim() || undefined,
    countdown: s.countdown,
    shutterSound: s.shutterSound,
  };
}

/**
 * Called by "NEXT: ENTER BOOTH" in Customize (Free). Updates this tab's draft
 * session, or creates one when there is none, it is gone, or its strip is
 * already developed. Returns the link and whether it is a new session.
 */
export async function saveFreeSession(api: Api, settings: BoothSettings): Promise<{ link: SessionLink; created: boolean }> {
  const email = settings.email.trim();
  const body = toSessionSettings(settings);
  const link = getLink();
  if (link) {
    try {
      await api.updateSession(link.id, link.token, { settings: body, email });
      return { link, created: false };
    } catch (e) {
      const stale = e instanceof ApiError && (e.sessionGone || e.code === ERROR_CODES.notDraft);
      if (!stale) throw e;
    }
  }
  const { session, sessionToken } = await api.createSession({
    booth: "free",
    tier: "free",
    mode: "single",
    settings: body,
    email,
    privacyConsent: true,
  });
  const next = { id: session.id, token: sessionToken };
  setLink(next);
  return { link: next, created: true };
}

export type SessionCheck = "ok" | "missing" | "gone";

/**
 * After a refresh (or opening Enter/Capture/Keep directly): is there a session
 * this tab can keep using? Network trouble counts as "ok" so an offline blip
 * doesn't throw the photos away; the upload in Keep reports it instead.
 */
export async function checkSession(api: Api): Promise<SessionCheck> {
  const link = getLink();
  if (!link) return "missing";
  try {
    await api.getSession(link.id, link.token);
    return "ok";
  } catch (e) {
    return e instanceof ApiError && e.sessionGone ? "gone" : "ok";
  }
}
