/**
 * Line drawings of the things that pile up around a shared terminal, each about 40 units across
 * and centered on 0,0.
 */
const DOODLES = [
  // Ladybug
  "M0-10a11 12 0 0 1 0 24a11 12 0 0 1 0-24ZM0-10v24M-7-10a7 6 0 0 1 14 0M-5-15l-4-4M5-15l4-4M-11 0h-6M11 0h6M-10 8l-5 4M10 8l5 4M-5-1v.1M5 4v.1M-5 7v.1",
  // Mug with steam
  "M-13-3h21v11a7 7 0 0 1-7 7h-7a7 7 0 0 1-7-7ZM8 0h3a5 5 0 0 1 0 10h-3M-8-8c-3-3 3-5 0-9M-1-8c-3-3 3-5 0-9",
  // Terminal
  "M-17-13h34a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3h-34a3 3 0 0 1-3-3v-20a3 3 0 0 1 3-3ZM-12-4l5 4-5 4M-3 5h9",
  // Two overlapping bubbles
  "M-9-14h10a8 8 0 0 1 8 8v2M-3 6h-3l-7 6v-7a8 8 0 0 1-4-7v-4a8 8 0 0 1 8-8M4-3h6a7 7 0 0 1 7 7v3a7 7 0 0 1-3 6v6l-6-5h-4a7 7 0 0 1-7-7v-3a7 7 0 0 1 7-7Z",
  // Plug and cable
  "M-6-8h12v8a6 6 0 0 1-12 0ZM-3-8v-7M3-8v-7M0 6c0 9 12 2 12 10",
  // Clapping hands
  "M-10 12l-5-9c-1-3 3-5 5-2l2 3-6-11c-1-3 3-5 5-2l5 8-4-9c-1-3 3-5 5-2l6 11 1-4c1-3 5-2 5 1 0 8-1 13-7 16-5 3-9 3-12 0ZM8-14l2-5M14-9l5-3M1-17l-1-4",
  // Heart
  "M0 13C-18 0-14-13-6-13-2-13 0-9 0-7 0-9 2-13 6-13 14-13 18 0 0 13Z",
  // Curly braces
  "M-7-14c-8 0-3 11-9 14 6 3 1 14 9 14M7-14c8 0 3 11 9 14-6 3-1 14-9 14M-3 0v.1M3 0v.1",
  // Laptop with a heart
  "M-13-12h26a2 2 0 0 1 2 2v16h-30v-16a2 2 0 0 1 2-2ZM-20 6h40l-3 6h-34ZM0 2c-7-5-5-9-2-9 1 0 2 1 2 2 0-1 1-2 2-2 3 0 5 4-2 9Z",
  // Rubber duck
  "M-2-3a8 8 0 1 1 10-7l7 1c0 4-4 5-7 4 6 3 8 8 5 13-2 4-6 5-13 5-10 0-16-5-17-14 6 4 12 3 15-2ZM1-11v.1",
  // Lightning
  "M3-17l-13 19h9l-3 15 14-20h-9Z",
  // Pizza slice
  "M-14-11c9-5 19-5 28 0L0 17ZM-11-6c7-3 15-3 22 0M-3-1v.1M4 1v.1M0 7v.1",
  // Smile
  "M0-15a15 15 0 1 1 0 30a15 15 0 1 1 0-30ZM-5-4v2M5-4v2M-7 5c4 5 10 5 14 0",
  // Cloud
  "M-9 9a7 7 0 0 1-1-14 10 10 0 0 1 19-1 7.500 7.500 0 0 1 0 15Z",
  // Star
  "M0-16l4.500 10 11 1-8.500 7 3 11-10-6-10 6 3-11-8.500-7 11-1Z",
  // Headphones
  "M-14 5v-4a14 14 0 0 1 28 0v4M-14 3h5v11h-3a2 2 0 0 1-2-2ZM14 3h-5v11h3a2 2 0 0 0 2-2Z",
  // Pencil
  "M-14 14l2-9 18-18 7 7-18 18ZM2-9l7 7M-12 5l7 7",
  // Rocket
  "M0-18c8 7 8 16 5 25h-10c-3-9-3-18 5-25ZM0-7a3 3 0 1 1 0 6a3 3 0 1 1 0-6ZM-6 0l-6 6v6l7-4M6 0l6 6v6l-7-4M-2 11l2 6 2-6",
  // Paper plane
  "M-17 2l34-16-9 30-8-11ZM17-14L0 5v10l4-5",
  // Service bell
  "M-15 9a15 15 0 0 1 30 0ZM-18 13h36M0-6v-4M-4-10h8M-9 3c1-3 3-5 6-6",
  // Bow tie
  "M-3-4h6v8h-6ZM-3-3l-13-7v20l13-7M3-3l13-7v20l-13-7",
  // Branches
  "M-9-15a4 4 0 1 1 0 8a4 4 0 1 1 0-8ZM-9 7a4 4 0 1 1 0 8a4 4 0 1 1 0-8ZM9-11a4 4 0 1 1 0 8a4 4 0 1 1 0-8ZM-9-7v14M9-3c0 8-18 3-18 10",
  // Floppy disk
  "M-14-14h24l4 4v24h-28ZM-7-14v9h13v-9M-9 14v-12h18v12M2-12v5",
  // Moon and sparkle
  "M10 7A14 14 0 1 1-3-14 11 11 0 0 0 10 7ZM12-13v7M8.500-9.500h7",
  // Key
  "M-8-7a7 7 0 1 1 0 14a7 7 0 1 1 0-14ZM-1 0h17v6M10 0v5M-8 0v.1",
  // Cactus
  "M-4 7v-18a4 4 0 0 1 8 0v18M-4 0h-4a4 4 0 0 1-4-4v-3M4-3h4a4 4 0 0 0 4-4v-2M-9 7h18l-2 9h-14ZM0-10v3M0-2v3",
  // Cat
  "M-12-14l6 5h12l6-5v14a12 12 0 0 1-24 0ZM-5-1v1M5-1v1M-2 4l2 2 2-2M-9 4h-7M9 4h7",
  // Semicolon in a bubble
  "M-8-13h16a8 8 0 0 1 8 8v4a8 8 0 0 1-8 8h-8l-9 7v-8a8 8 0 0 1-7-7v-4a8 8 0 0 1 8-8ZM0-7v.1M0-1c0 3-1 4-2 5",
] as const;

const FILLERS = [
  "M-3 0h6M0-3v6",
  "M0-2.500a2.500 2.500 0 1 1 0 5a2.500 2.500 0 1 1 0-5Z",
  "M-3-2l3 3 3-3",
  "M0 0v.1",
  "M-4 0c1.500-3 2.500-3 4 0s2.500 3 4 0",
] as const;

/** A fixed scatter: the same every time, so everyone sees the same wallpaper. */
const wobble = (seed: number): number => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43_758.5453;
  return value - Math.floor(value);
};

function doodleTile(): { readonly size: number; readonly body: string } {
  const cell = 51;
  const across = 7;
  const parts: string[] = [];
  for (let index = 0; index < across * across; index++) {
    const column = index % across;
    const row = Math.floor(index / across);
    // 9 shares no factor with 28, so every drawing appears before any repeats.
    const doodle = DOODLES[(index * 9) % DOODLES.length]!;
    const x = (column + 0.5) * cell + (wobble(index) - 0.5) * 9;
    const y = (row + 0.5) * cell + (wobble(index + 90) - 0.5) * 9;
    const turn = Math.round((wobble(index + 180) - 0.5) * 56);
    parts.push(
      `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})" d="${doodle}"/>`,
    );
    const fillerX = (column + 1) * cell - 2 + (wobble(index + 270) - 0.5) * 6;
    const fillerY = (row + 1) * cell - 2 + (wobble(index + 360) - 0.5) * 6;
    // Keep fillers off the seam, where half of one would be cut away.
    if (column < across - 1 && row < across - 1) {
      parts.push(
        `<path transform="translate(${fillerX.toFixed(1)} ${fillerY.toFixed(1)})" d="${FILLERS[index % FILLERS.length]}"/>`,
      );
    }
  }
  return { size: cell * across, body: parts.join("") };
}

let mask: { readonly image: string; readonly size: number } | undefined;

/** The doodles as a CSS mask, so the theme decides their color. */
export function doodleMask(): { readonly image: string; readonly size: number } {
  if (mask !== undefined) return mask;
  const { size, body } = doodleTile();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  mask = { image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, size };
  return mask;
}
