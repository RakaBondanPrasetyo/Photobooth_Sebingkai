"use client";

/** Short mechanical "click-clack" made with Web Audio, so no audio file is shipped. */
let ctx: AudioContext | null = null;

export function playShutter() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    for (const [at, gain] of [
      [0, 0.5],
      [0.07, 0.32],
    ] as const) {
      const length = Math.floor(ctx.sampleRate * 0.045);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2400;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start(now + at);
    }
  } catch {
    // Audio is optional.
  }
}
