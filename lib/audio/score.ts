/**
 * The site's background music: an original lo-fi beat written for photo/booth
 * (owner picked lo-fi, 25 Dec 2026), so there is no third-party recording or
 * composition to license. C major, 4/4 with a lazy swing, 24 bars (A A' B), looped.
 */

export const BPM = 76;
export const BEATS_PER_BAR = 4;

/** [beat in the bar, MIDI note, length in beats]. Off-beats (x.5) are swung when played. */
export type Note = readonly [beat: number, midi: number, beats: number];

export interface Bar {
  bass: number;
  chord: readonly number[];
  melody: readonly Note[];
}

const Fmaj9 = { bass: 41, chord: [57, 60, 64, 67] };
const Em7 = { bass: 40, chord: [55, 59, 62, 64] };
const Dm9 = { bass: 38, chord: [53, 57, 60, 64] };
const Cmaj9 = { bass: 36, chord: [52, 55, 59, 62] };
const Am9 = { bass: 45, chord: [55, 59, 60, 64] };
const G13 = { bass: 43, chord: [53, 57, 59, 64] };
const A7 = { bass: 45, chord: [55, 61, 64, 67] };

const bar = (h: { bass: number; chord: number[] }, ...melody: Note[]): Bar => ({ ...h, melody });

export const SCORE: readonly Bar[] = [
  // A: sparse, lots of air
  bar(Fmaj9, [0.5, 76, 1], [1.5, 79, 1.5]),
  bar(Em7, [1.5, 74, 0.5], [2, 71, 2]),
  bar(Dm9, [0.5, 72, 1], [1.5, 76, 1.5]),
  bar(Cmaj9, [2, 74, 0.5], [2.5, 71, 1.5]),
  bar(Fmaj9, [0.5, 76, 1], [1.5, 79, 1], [2.5, 81, 1.5]),
  bar(Em7, [0.5, 79, 1.5], [2, 74, 2]),
  bar(Am9, [0.5, 76, 1], [1.5, 72, 1], [2.5, 71, 1.5]),
  bar(G13, [1, 69, 3]),
  // A': answers in the gaps
  bar(Fmaj9, [0.5, 76, 1], [1.5, 79, 1.5], [3.5, 81, 0.5]),
  bar(Em7, [0, 83, 1.5], [1.5, 79, 0.5], [2, 74, 2]),
  bar(Dm9, [0.5, 72, 1], [1.5, 76, 1], [2.5, 81, 1.5]),
  bar(Cmaj9, [0.5, 79, 1.5], [2.5, 74, 1.5]),
  bar(Fmaj9, [0.5, 84, 1], [1.5, 81, 1], [2.5, 79, 1.5]),
  bar(Em7, [0.5, 76, 1], [1.5, 74, 2.5]),
  bar(Am9, [0.5, 72, 0.5], [1, 74, 0.5], [1.5, 76, 2.5]),
  bar(G13, [1, 74, 1], [2, 71, 2]),
  // B: moves a little more, then lands
  bar(Dm9, [0, 81, 1.5], [1.5, 76, 0.5], [2, 72, 2]),
  bar(G13, [0.5, 74, 1], [1.5, 76, 1], [2.5, 79, 1.5]),
  bar(Em7, [0, 79, 1.5], [1.5, 76, 0.5], [2, 74, 2]),
  bar(A7, [0.5, 73, 1], [1.5, 76, 1], [2.5, 79, 1.5]),
  bar(Dm9, [0, 81, 1.5], [1.5, 77, 0.5], [2, 76, 2]),
  bar(G13, [0.5, 74, 1], [1.5, 71, 1], [2.5, 69, 1.5]),
  bar(Cmaj9, [0, 67, 1], [1, 71, 1], [2, 74, 2]),
  bar(Cmaj9, [1, 79, 3]),
];

export const LOOP_SECONDS = (SCORE.length * BEATS_PER_BAR * 60) / BPM;
