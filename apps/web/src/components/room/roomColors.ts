import type { RoomColor } from "@t3tools/contracts";
import { msg } from "gt-react";

export { colorForName } from "@t3tools/client-runtime/room/colors";

/** `data-room-color` sets `--room-fill`, `--room-ink`, `--room-name` and `--room-bubble`. */
export const ROOM_COLOR_NAMES: Record<RoomColor, string> = {
  red: msg("Red"),
  orange: msg("Orange"),
  amber: msg("Amber"),
  lime: msg("Lime"),
  green: msg("Green"),
  teal: msg("Teal"),
  sky: msg("Sky"),
  indigo: msg("Indigo"),
  violet: msg("Violet"),
  pink: msg("Pink"),
};
