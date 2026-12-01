/**
 * Journey world layouts in design px.
 * Desktop: Figma "Journey / Desktop" (4:3), shifted up by 330 px (the header sits above).
 * Mobile: derived — a vertical road on the left with the cards beside it (K10).
 */

export const JOURNEY_STEPS = [
  { title: "Choose Your Experience", text: "Pick your booth: Premium, Free, Frame, Together, or Filter.", color: "step-mustard" },
  { title: "Customize Your Moment", text: "Choose the frame, filter, and look that match the booth you picked.", color: "step-sage" },
  { title: "Enter The Photobooth", text: "Step through the curtain and get your camera ready.", color: "step-blue" },
  { title: "Capture Your Memories", text: "Strike a pose. Your device camera takes the shots live.", color: "step-terracotta" },
  { title: "Keep Your Memories", text: "See your strip, download it, and share it if you like.", color: "step-mauve" },
] as const;

export interface Point {
  x: number;
  y: number;
}

export interface JourneyLayout {
  w: number;
  h: number;
  path: string;
  road: { outline: number; edge: number; asphalt: number; dash: number };
  markers: Point[];
  marker: number;
  cards: (Point & { w: number })[];
  /** Side of the card relative to its marker: the lens looks that way. */
  look: (1 | -1)[];
  connectors?: { x1: number; x2: number; y: number }[];
  polaroids?: (Point & { w: number; h: number; caption: string; image: string; captionSize: number; tape: Point; rotate: number })[];
  sparkle?: Point;
  startNote: Point;
  finish: Point;
  cta: Point & { w: number };
  character: number;
}

export const DESKTOP_JOURNEY: JourneyLayout = {
  w: 1440,
  h: 1674,
  path: "M720 34 C720 170 560 170 560 314 C560 454 880 454 880 594 C880 734 560 734 560 874 C560 1014 880 1014 880 1154 C880 1294 560 1294 560 1434 C560 1530 720 1510 720 1594",
  road: { outline: 86, edge: 78, asphalt: 62, dash: 4 },
  markers: [
    { x: 560, y: 314 },
    { x: 880, y: 594 },
    { x: 560, y: 874 },
    { x: 880, y: 1154 },
    { x: 560, y: 1434 },
  ],
  marker: 56,
  cards: [
    { x: 130, y: 220, w: 310 },
    { x: 1000, y: 500, w: 310 },
    { x: 130, y: 780, w: 310 },
    { x: 1000, y: 1060, w: 310 },
    { x: 130, y: 1355, w: 310 },
  ],
  look: [-1, 1, -1, 1, -1],
  connectors: [
    { x1: 440, x2: 532, y: 314 },
    { x1: 908, x2: 1000, y: 594 },
    { x1: 440, x2: 532, y: 874 },
    { x1: 908, x2: 1000, y: 1154 },
    { x1: 440, x2: 532, y: 1434 },
  ],
  polaroids: [
    { x: 1100, y: 254, w: 104, h: 127, caption: "@mira", image: "/wall/sample-01.svg", captionSize: 15, tape: { x: 1130, y: 246 }, rotate: 3 },
    { x: 200, y: 514, w: 108, h: 132, caption: "ldr night", image: "/wall/sample-03.svg", captionSize: 15, tape: { x: 232, y: 506 }, rotate: -3 },
    { x: 1110, y: 794, w: 112, h: 137, caption: "bff run", image: "/wall/sample-10.svg", captionSize: 16, tape: { x: 1144, y: 786 }, rotate: 2 },
  ],
  sparkle: { x: 300, y: 1214 },
  startNote: { x: 760, y: 0 },
  finish: { x: 615, y: 1610 },
  cta: { x: 1000, y: 1330, w: 330 },
  character: 96,
};

const MOBILE_X = 44;
const MOBILE_STOPS = [150, 470, 790, 1110, 1430];

/** Gentle S-bends between stops on a vertical road. */
function mobilePath() {
  const ys = [20, ...MOBILE_STOPS, 1740];
  let d = `M${MOBILE_X} ${ys[0]}`;
  for (let i = 1; i < ys.length; i++) {
    const [a, b] = [ys[i - 1], ys[i]];
    const bend = i % 2 ? 22 : -22;
    d += ` C${MOBILE_X + bend} ${a + (b - a) / 3} ${MOBILE_X - bend} ${a + ((b - a) * 2) / 3} ${MOBILE_X} ${b}`;
  }
  return d;
}

export const MOBILE_JOURNEY: JourneyLayout = {
  w: 360,
  h: 2060,
  path: mobilePath(),
  road: { outline: 40, edge: 36, asphalt: 28, dash: 3 },
  markers: MOBILE_STOPS.map((y) => ({ x: MOBILE_X, y })),
  marker: 44,
  cards: MOBILE_STOPS.map((y) => ({ x: 92, y: y - 60, w: 252 })),
  look: [1, 1, 1, 1, 1],
  startNote: { x: 76, y: 0 },
  finish: { x: 16, y: 1756 },
  cta: { x: 16, y: 1810, w: 328 },
  character: 64,
};
