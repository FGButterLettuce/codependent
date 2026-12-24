import { useParams } from "@tanstack/react-router";
import { ROOM_COLORS, type RoomColor } from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { useEffect, useLayoutEffect } from "react";

import { useLocalStorage } from "~/hooks/useLocalStorage";
import { syncBrowserChromeTheme, useTheme } from "~/hooks/useTheme";
import { usePrimaryEnvironmentId } from "~/state/environments";
import { useRoomLook } from "~/state/room";
import { getThemeDefinition, resolveThemeHalf } from "~/themePalette";
import { resolveThreadRouteTarget } from "~/threadRoutes";
import {
  nextRoomTint,
  ROOM_TINT_STORAGE_KEY,
  RoomTintChoice,
  shownRoomColor,
} from "./roomTintChoice";

const StoredChoice = Schema.NullOr(RoomTintChoice);

function tint(color: RoomColor | null) {
  const root = document.documentElement;
  if (color === null) delete root.dataset.roomColor;
  else root.dataset.roomColor = color;
}

// The room answers a moment after the page opens. Until then the app keeps the color it had.
if (typeof document !== "undefined") {
  const stored = localStorage.getItem(ROOM_TINT_STORAGE_KEY) ?? "";
  tint(
    ROOM_COLORS.find(
      (color) => stored.includes(`"color":"${color}"`) && stored.includes('"shown":true'),
    ) ?? null,
  );
}

/** The wallpaper color this person sees, or null where their theme colors the app. */
export function useShownRoomColor(): RoomColor | null {
  const [choice] = useLocalStorage(ROOM_TINT_STORAGE_KEY, null, StoredChoice);
  return shownRoomColor(choice);
}

/** Gives the whole app the color of the wallpaper in the open chat. */
export function RoomTint() {
  const target = resolveThreadRouteTarget(useParams({ strict: false }));
  const primary = usePrimaryEnvironmentId();
  const look = useRoomLook(target?.kind === "server" ? target.threadRef.environmentId : primary);
  const { theme, themeHalves } = useTheme();
  const themes = (["light", "dark"] as const)
    .map((mode) => getThemeDefinition(resolveThemeHalf(theme, themeHalves, mode))?.id ?? "")
    .join();
  const [choice, setChoice] = useLocalStorage(ROOM_TINT_STORAGE_KEY, null, StoredChoice);
  const next = look === null ? choice : nextRoomTint(choice, look.wallpaper.color, themes);
  const color = shownRoomColor(next);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- remembers the last pick on this device, which arrives from the room or the theme settings
  useEffect(() => {
    if (next !== choice) setChoice(next);
  }, [next, choice, setChoice]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the color is an attribute of the page's root, outside React
  useLayoutEffect(() => {
    tint(color);
    syncBrowserChromeTheme();
  }, [color]);
  return null;
}
