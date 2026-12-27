import type { ShutterMode } from "@/lib/booth/options";
import type { FilterId } from "@/lib/filters/matrix";
import type { Role } from "./link";

/**
 * The room's realtime line between host and guest (API_CONTRACT.md §6, K28).
 * Live: Supabase Realtime channel `room:{code}` (phase 8b). Mock: a BroadcastChannel,
 * so two tabs of the same browser play host and guest (owner decision, 12 Dec 2026).
 *
 * Messages are small JSON events; video goes over WebRTC (phase 7b), not here.
 */

/** What each side says about itself, every couple of seconds. */
export interface PeerState {
  role: Role;
  name: string;
  /** Where this person is in the flow. */
  stage: "lobby" | "enter" | "capture" | "keep";
  checks: { camera: boolean; light: boolean; face: boolean };
  timeZone: string;
  /** Random per page load: a new value means they reloaded, so the video line restarts. */
  instance: string;
  /**
   * Host only: the booth session, so the guest can save their own Memory Wall consent
   * (`PATCH /sessions/{id}/share` with the guest token). Not a secret without a token.
   */
  sessionId?: string;
}

export type RoomEvent =
  | { type: "hello"; from: Role; state: PeerState; sentAt: number }
  | { type: "ping"; from: Role; id: number; sentAt: number }
  /** `at` = the answering side's clock, for the shared countdown (T5). */
  | { type: "pong"; from: Role; id: number; sentAt: number; at: number }
  /** WebRTC offer/answer/ICE for the video line (§6). */
  | { type: "signal"; from: Role; to: string; description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit | null }
  /** Host starts a pose: both flash at `at` (host clock). `take` counts retakes of that pose. */
  | { type: "countdown"; from: Role; pose: number; take: number; at: number; seconds: number }
  /** Host retakes a pose: both clear it (N6). */
  | { type: "retake"; from: Role; pose: number }
  /** Host: all poses are in, go to Keep. */
  | { type: "done"; from: Role }
  /** Memory Wall: each side's yes/no (N5). */
  | { type: "consent"; from: Role; onWall: boolean }
  /** Host's choices the guest follows: countdown, manual/auto and the strip's one look. */
  | { type: "settings"; from: Role; countdown: 3 | 5 | 10; shutterMode: ShutterMode; shutterSound: boolean; filter: FilterId; filterIntensity: number; glow: number }
  /** Host pressed START TOGETHER. */
  | { type: "go"; from: Role; startAt: number }
  | { type: "leave"; from: Role };

export interface RoomChannel {
  send(event: RoomEvent): void;
  /** Every event from the other side. Returns an unsubscribe function. */
  listen(handler: (event: RoomEvent) => void): () => void;
  close(): void;
}

/** Mock line: every tab of this browser on the same room hears each other. */
export function broadcastChannel(code: string, role: Role): RoomChannel {
  const bc = new BroadcastChannel(`photobooth.room.${code}`);
  const handlers = new Set<(e: RoomEvent) => void>();
  bc.onmessage = (m: MessageEvent<RoomEvent>) => {
    // Our own echoes never arrive on BroadcastChannel, but a third tab of the same role might.
    if (m.data && m.data.from !== role) handlers.forEach((h) => h(m.data));
  };
  return {
    send: (e) => bc.postMessage(e),
    listen(h) {
      handlers.add(h);
      return () => handlers.delete(h);
    },
    close() {
      handlers.clear();
      bc.close();
    },
  };
}

/**
 * Live line: a public Supabase Realtime broadcast channel `room:{code}` (API_CONTRACT §6).
 * The client library loads only here; events sent before the channel is up wait in a queue.
 */
export function supabaseChannel(code: string, role: Role, url: string, anonKey: string): RoomChannel {
  const handlers = new Set<(e: RoomEvent) => void>();
  let queue: RoomEvent[] | null = [];
  let closed = false;
  let channel: import("@supabase/supabase-js").RealtimeChannel | null = null;
  let client: import("@supabase/supabase-js").SupabaseClient | null = null;

  const post = (e: RoomEvent) => void channel?.send({ type: "broadcast", event: "room", payload: e });

  void import("@supabase/supabase-js").then(({ createClient }) => {
    if (closed) return;
    client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      // ICE candidates come in bursts; the default (10/s) would drop some.
      realtime: { params: { eventsPerSecond: 40 } },
    });
    channel = client
      .channel(`room:${code}`, { config: { broadcast: { self: false, ack: false } } })
      .on("broadcast", { event: "room" }, ({ payload }) => {
        const e = payload as RoomEvent;
        if (e && e.from !== role) handlers.forEach((h) => h(e));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && queue) {
          const waiting = queue;
          queue = null;
          waiting.forEach(post);
        }
      });
  });

  return {
    send: (e) => (queue ? queue.push(e) : post(e)),
    listen(h) {
      handlers.add(h);
      return () => handlers.delete(h);
    },
    close() {
      closed = true;
      handlers.clear();
      queue = null;
      if (channel && client) void client.removeChannel(channel);
    },
  };
}

/** The line for this room: Supabase Realtime in live mode, a BroadcastChannel in the mock. */
export function openRoomChannel(code: string, role: Role): RoomChannel {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (process.env.NEXT_PUBLIC_API_MODE === "live" && url && key) return supabaseChannel(code, role, url, key);
  return broadcastChannel(code, role);
}
