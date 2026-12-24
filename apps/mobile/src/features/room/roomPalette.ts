import { flattenThemeColor } from "@t3tools/shared/mobileTheme";
import type { RoomColor } from "@t3tools/contracts";

import { useAppearancePreferences } from "../settings/appearance/AppearancePreferencesProvider";

export interface RoomPalette {
  /** Solid color of a face, and what is written on it. */
  readonly fill: string;
  readonly ink: string;
  /** A name inside a bubble of this color or on the agent's. */
  readonly name: string;
  readonly bubble: string;
  /** The wallpaper and the lines drawn on it. */
  readonly paper: string;
  readonly line: string;
}

// The web app mixes these in CSS (`data-room-color` in index.css), which React Native cannot.
const PALETTES: Record<RoomColor, Readonly<Record<"light" | "dark", RoomPalette>>> = {
  red: {
    light: {
      fill: "#ff6467",
      ink: "#460809",
      name: "#87030b",
      bubble: "#ffbfbb",
      paper: "#fdd0cf",
      line: "#711d1e",
    },
    dark: {
      fill: "#ff6467",
      ink: "#460809",
      name: "#ffa2a2",
      bubble: "#613232",
      paper: "#301516",
      line: "#ffbdba",
    },
  },
  orange: {
    light: {
      fill: "#ff8904",
      ink: "#441306",
      name: "#8b2600",
      bubble: "#ffcea8",
      paper: "#fbd8c5",
      line: "#6f2e09",
    },
    dark: {
      fill: "#ff8904",
      ink: "#441306",
      name: "#ffb86a",
      bubble: "#613c23",
      paper: "#301a0f",
      line: "#ffcca6",
    },
  },
  amber: {
    light: {
      fill: "#ffd230",
      ink: "#461901",
      name: "#712c00",
      bubble: "#ffedb5",
      paper: "#f7e9cd",
      line: "#714308",
    },
    dark: {
      fill: "#ffd230",
      ink: "#461901",
      name: "#ffd230",
      bubble: "#5f502b",
      paper: "#2f2513",
      line: "#ffecb3",
    },
  },
  lime: {
    light: {
      fill: "#bbf451",
      ink: "#192e03",
      name: "#2c4a02",
      bubble: "#e1fbbd",
      paper: "#e7f1d1",
      line: "#3d5a12",
    },
    dark: {
      fill: "#bbf451",
      ink: "#192e03",
      name: "#bbf451",
      bubble: "#4c5930",
      paper: "#252a16",
      line: "#e0fbbb",
    },
  },
  green: {
    light: {
      fill: "#05df72",
      ink: "#032e15",
      name: "#005b27",
      bubble: "#b3f3c3",
      paper: "#d0ecd4",
      line: "#05562a",
    },
    dark: {
      fill: "#05df72",
      ink: "#032e15",
      name: "#7bf1a8",
      bubble: "#2d5436",
      paper: "#162719",
      line: "#b1f3c1",
    },
  },
  teal: {
    light: {
      fill: "#00d5be",
      ink: "#022f2e",
      name: "#005651",
      bubble: "#adeee2",
      paper: "#cde9e4",
      line: "#00544f",
    },
    dark: {
      fill: "#00d5be",
      ink: "#022f2e",
      name: "#46ecd5",
      bubble: "#28514a",
      paper: "#142623",
      line: "#abede1",
    },
  },
  sky: {
    light: {
      fill: "#00bcff",
      ink: "#052f4a",
      name: "#004e7c",
      bubble: "#ace3ff",
      paper: "#cce4f6",
      line: "#034f74",
    },
    dark: {
      fill: "#00bcff",
      ink: "#052f4a",
      name: "#74d4ff",
      bubble: "#284a5e",
      paper: "#14222d",
      line: "#aae2ff",
    },
  },
  indigo: {
    light: {
      fill: "#7c86ff",
      ink: "#1e1a4d",
      name: "#312796",
      bubble: "#c2ccff",
      paper: "#d6d7f8",
      line: "#333376",
    },
    dark: {
      fill: "#7c86ff",
      ink: "#1e1a4d",
      name: "#a3b3ff",
      bubble: "#393b5f",
      paper: "#1b1a2e",
      line: "#c0caff",
    },
  },
  violet: {
    light: {
      fill: "#a684ff",
      ink: "#2f0d68",
      name: "#510eab",
      bubble: "#d6caff",
      paper: "#e1d6f8",
      line: "#492c8d",
    },
    dark: {
      fill: "#a684ff",
      ink: "#2f0d68",
      name: "#c4b4ff",
      bubble: "#453a5f",
      paper: "#21192e",
      line: "#d5c9ff",
    },
  },
  pink: {
    light: {
      fill: "#fb64b6",
      ink: "#510424",
      name: "#8f0041",
      bubble: "#ffbfdf",
      paper: "#fbd0e3",
      line: "#791c45",
    },
    dark: {
      fill: "#fb64b6",
      ink: "#510424",
      name: "#fda5d5",
      bubble: "#603248",
      paper: "#2f1522",
      line: "#ffbdde",
    },
  },
};

/** After hours: the agent left, someone dimmed the lights. */
const NIGHT = {
  light: { paper: "#cfcdf2", line: "#2b2769" },
  dark: { paper: "#1b1a3d", line: "#c9c6ff" },
} as const;

export function useRoomPalette() {
  const { themeAppearance: scheme, themeVariables: theme } = useAppearancePreferences();
  const screen = theme["--color-screen"];
  const dark = scheme === "dark";
  return {
    scheme,
    of: (color: RoomColor): RoomPalette => PALETTES[color][scheme],
    /** Solid, so the drawings never run under words. */
    agentBubble: dark ? flattenThemeColor("rgba(255, 255, 255, 0.16)", screen) : "#ffffff",
    wallpaper: (color: RoomColor | null, away: boolean) =>
      away
        ? NIGHT[scheme]
        : color !== null
          ? PALETTES[color][scheme]
          : {
              paper: flattenThemeColor(
                dark ? "rgba(0, 0, 0, 0.35)" : "rgba(0, 0, 0, 0.07)",
                screen,
              ),
              line: theme["--color-foreground"],
            },
  };
}
