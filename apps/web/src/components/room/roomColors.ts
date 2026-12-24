import { ROOM_COLORS, type RoomColor } from "@t3tools/contracts";
import { msg } from "gt-react";

/** `data-room-color` sets `--room-fill`, `--room-ink`, `--room-name` and `--room-bubble`. */
const assigned = new Map<string, RoomColor>();

/**
 * The color of someone who has not picked one. It starts from the name, so a person usually keeps
 * one everywhere, then moves past colors other people already have.
 */
export function colorForName(name: string): RoomColor {
  const known = assigned.get(name);
  if (known !== undefined) return known;
  let hash = 0;
  for (const character of name) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
  let index = hash % ROOM_COLORS.length;
  const taken = new Set(assigned.values());
  if (taken.size < ROOM_COLORS.length) {
    while (taken.has(ROOM_COLORS[index]!)) index = (index + 1) % ROOM_COLORS.length;
  }
  const color = ROOM_COLORS[index]!;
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
