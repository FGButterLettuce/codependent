// Coordinates in a 390 × 400 slot: a phone's width, from the chat bubble down to the name.
export const slot = { width: 390, height: 400 } as const;
export const duration = 2300;
// Missing artwork must never keep the buttons hidden.
export const maxLoadWait = 1000;
export const layers = [
  { name: "bubble", width: 376, height: 209 },
  { name: "curls", width: 138, height: 138 },
  { name: "glasses", width: 138, height: 140 },
  { name: "agentStartled", width: 114, height: 114 },
  { name: "agentLaughing", width: 114, height: 114 },
  { name: "logo", width: 108, height: 108 },
  { name: "wordmark", width: 246, height: 48 },
] as const;
type Layer = (typeof layers)[number];

const LAUGH_AT = 1950;

function step(ms: number, begin: number, length: number) {
  "worklet";
  return Math.max(0, Math.min(1, (ms - begin) / length));
}
function smooth(t: number) {
  "worklet";
  return t * t * (3 - 2 * t);
}
/** Overshoots its target by about a tenth, then settles. */
function spring(t: number) {
  "worklet";
  return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
}
/** A short swell that ends where it began. */
function nudge(ms: number, begin: number) {
  "worklet";
  return 1 + 0.07 * Math.sin(Math.PI * step(ms, begin, 350));
}

/** How far the art still is from its slot, measured from where the launch splash drew frame 0. */
export function splashLift(ms: number) {
  "worklet";
  return 1 - smooth(step(ms, 300, 620));
}

export function contentOpacity(ms: number) {
  "worklet";
  return smooth(step(ms, 1100, 400));
}

export function motion(layer: Layer, ms: number) {
  "worklet";
  const position = (x: number, y: number, opacity: number, scale: number, degrees = 0) => ({
    x: x - layer.width / 2,
    y: y - layer.height / 2,
    opacity,
    scale,
    rotation: (degrees * Math.PI) / 180,
  });
  // The launch splash is this layer at frame 0, centred at full size.
  if (layer.name === "logo") {
    const t = smooth(step(ms, 300, 620));
    return position(195, 200 + 105 * t, 1, 1 - t / 3);
  }
  if (layer.name === "wordmark") {
    const t = step(ms, 720, 420);
    return position(195, 372 + 18 * (1 - spring(t)), step(t, 0, 0.4), 0.8 + 0.2 * spring(t));
  }
  if (layer.name === "bubble") {
    const t = step(ms, 700, 450);
    return position(195, 106, step(t, 0, 0.3), 0.2 + 0.8 * spring(t));
  }
  if (layer.name === "curls" || layer.name === "glasses") {
    const left = layer.name === "curls";
    const side = left ? -1 : 1;
    const t = step(ms, left ? 920 : 1040, 500);
    const away = 1 - spring(t);
    return position(
      (left ? 88 : 303) - side * 60 * away,
      left ? 94 : 96,
      step(t, 0, 0.3),
      (1 - 0.7 * away) * nudge(ms, left ? 1420 : 1560),
      side * (8 - 25 * away),
    );
  }
  const t = step(ms, 1250, 500);
  const away = 1 - spring(t);
  const shown = (layer.name === "agentLaughing") === ms >= LAUGH_AT;
  return position(
    195,
    138 + 70 * away,
    shown ? step(t, 0, 0.3) : 0,
    (1 - 0.7 * away) * nudge(ms, LAUGH_AT),
  );
}
