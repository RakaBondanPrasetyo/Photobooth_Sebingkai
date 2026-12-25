/**
 * The site's background music: an original little waltz written for photo/booth
 * (25 Dec 2026), so there is no third-party recording or composition to license.
 * F major, 3/4, 32 bars (A A' B B'), looped.
 */

export const BPM = 92;
export const BEATS_PER_BAR = 3;

/** [beat in the bar, MIDI note, length in beats] */
export type Note = readonly [beat: number, midi: number, beats: number];

export interface Bar {
  bass: number;
  /** Soft chord on beats 2 and 3. */
  chord: readonly number[];
  melody: readonly Note[];
}

const F = { bass: 41, chord: [57, 60, 64] };
const F6 = { bass: 41, chord: [57, 60, 62] };
const F7 = { bass: 41, chord: [57, 60, 63] };
const Am = { bass: 45, chord: [55, 60, 64] };
const Bb = { bass: 46, chord: [57, 62, 65] };
const Bbm = { bass: 46, chord: [55, 61, 65] };
const C7 = { bass: 48, chord: [58, 60, 64] };
const Dm = { bass: 50, chord: [57, 60, 65] };
const D7 = { bass: 50, chord: [57, 60, 66] };
const Gm = { bass: 43, chord: [58, 62, 65] };

const bar = (h: { bass: number; chord: number[] }, ...melody: Note[]): Bar => ({ ...h, melody });

export const SCORE: readonly Bar[] = [
  // A
  bar(F, [0, 81, 2], [2, 79, 1]),
  bar(Am, [0, 76, 2], [2, 72, 1]),
  bar(Bb, [0, 74, 1], [1, 77, 1], [2, 81, 1]),
  bar(C7, [0, 79, 3]),
  bar(F, [0, 81, 1.5], [1.5, 84, 0.5], [2, 81, 1]),
  bar(Dm, [0, 77, 2], [2, 81, 1]),
  bar(Gm, [0, 82, 1], [1, 81, 1], [2, 79, 1]),
  bar(C7, [0, 76, 2], [2, 79, 1]),
  // A'
  bar(F, [0, 81, 2], [2, 79, 1]),
  bar(Am, [0, 76, 2], [2, 72, 1]),
  bar(Bb, [0, 74, 1], [1, 77, 1], [2, 81, 1]),
  bar(Bbm, [0, 85, 2], [2, 82, 1]),
  bar(F, [0, 84, 2], [2, 81, 1]),
  bar(D7, [0, 78, 1], [1, 81, 1], [2, 84, 1]),
  bar(C7, [0, 82, 1], [1, 79, 1], [2, 76, 1]),
  bar(F6, [0, 77, 3]),
  // B
  bar(Bb, [0, 86, 2], [2, 84, 1]),
  bar(C7, [0, 82, 2], [2, 79, 1]),
  bar(Am, [0, 84, 2], [2, 81, 1]),
  bar(Dm, [0, 77, 3]),
  bar(Gm, [0, 79, 1], [1, 82, 1], [2, 86, 1]),
  bar(C7, [0, 84, 2], [2, 82, 1]),
  bar(F, [0, 81, 3]),
  bar(F7, [0, 81, 1], [1, 84, 1], [2, 87, 1]),
  // B'
  bar(Bb, [0, 86, 2], [2, 82, 1]),
  bar(Bbm, [0, 85, 2], [2, 82, 1]),
  bar(Am, [0, 84, 2], [2, 79, 1]),
  bar(D7, [0, 81, 1], [1, 78, 2]),
  bar(Gm, [0, 79, 1], [1, 82, 1], [2, 86, 1]),
  bar(C7, [0, 88, 2], [2, 84, 1]),
  bar(F6, [0, 84, 1], [1, 81, 1], [2, 77, 1]),
  bar(C7, [0, 79, 3]),
];

export const LOOP_SECONDS = (SCORE.length * BEATS_PER_BAR * 60) / BPM;
