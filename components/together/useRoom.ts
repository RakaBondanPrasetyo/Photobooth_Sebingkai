"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import type { RoomEvent } from "@/lib/together/channel";
import { getLink } from "@/lib/booth/link";
import { getTogether, type Role } from "@/lib/together/link";
import { getLive, type LiveSnapshot, type MyState, type TogetherLive } from "@/lib/together/live";

export type { Partner } from "@/lib/together/live";

const EMPTY: LiveSnapshot = { partner: null, remoteStream: null, video: "none", dataOpen: false };
const noop = () => () => undefined;

/**
 * STUN/TURN for the video line, asked for with this person's own room token. One retry,
 * then an empty list: the call still works when both devices can reach each other directly.
 */
async function iceServersFor(code: string, role: Role): Promise<RTCIceServer[]> {
  const token = (role === "guest" ? getTogether()?.guestToken : getLink()?.token) ?? "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return (await api.getIceServers(code, token)).iceServers;
    } catch (e) {
      console.warn("Together: no TURN servers", e);
      if (attempt === 0) await new Promise((r) => window.setTimeout(r, 1500));
    }
  }
  return [];
}

/**
 * This page's view of the Together room (phase 7): the tab's one connection
 * (`TogetherLive`, kept across Enter → Capture → Keep), what we say about ourselves (`me`),
 * the partner's presence + latency, their video and the photo line. `me` null = not
 * reporting from this page. `onEvent` gets every room event (countdown, retake, …).
 */
export function useRoom(code: string | null, role: Role | null, me: MyState | null, onEvent?: (e: RoomEvent) => void) {
  const [live, setLive] = useState<TogetherLive | null>(null);

  useEffect(() => {
    if (!code || !role) return;
    const l = getLive(code, role);
    // TURN for cross-network calls (§6); the video line waits for this answer.
    void iceServersFor(code, role).then((servers) => l.setIceServers(servers));
    const t = window.setTimeout(() => setLive(l), 0);
    return () => window.clearTimeout(t);
  }, [code, role]);

  const meKey = me ? JSON.stringify(me) : "";
  useEffect(() => {
    if (live && meKey) live.setMe(JSON.parse(meKey) as MyState);
  }, [live, meKey]);

  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });
  useEffect(() => live?.onRoomEvent((e) => onEventRef.current?.(e)), [live]);

  const snap = useSyncExternalStore(live?.subscribe ?? noop, live?.getSnapshot ?? (() => EMPTY), () => EMPTY);
  const send = useCallback((e: RoomEvent) => live?.send(e), [live]);
  return { live, ...snap, send };
}
