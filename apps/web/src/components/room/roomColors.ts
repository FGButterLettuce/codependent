import { ROOM_COLORS, type RoomColor } from "@t3tools/contracts";
import { msg } from "gt-react";

/** `data-room-color` sets `--room-fill`, `--room-ink`, `--room-name` and `--room-bubble`. */
const assigned = new Map<string, RoomColor>();
/** Green and teal messages make the chat look like WhatsApp, so people only get them by choice. */
const AUTOMATIC_COLORS = ROOM_COLORS.filter((color) => color !== "green" && color !== "teal");

/**
 * The color of someone who has not picked one. It starts from the name, so a person usually keeps
 * one everywhere, then moves past colors other people already have.
 */
export function colorForName(name: string): RoomColor {
  const known = assigned.get(name);
  if (known !== undefined) return known;
  let hash = 0;
  for (const character of name) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  let index = hash % AUTOMATIC_COLORS.length;
  const taken = new Set(assigned.values());
  if (taken.size < AUTOMATIC_COLORS.length) {
    while (taken.has(AUTOMATIC_COLORS[index]!)) index = (index + 1) % AUTOMATIC_COLORS.length;
  }
  const color = AUTOMATIC_COLORS[index]!;
  assigned.set(name, color);
  return color;
}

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
