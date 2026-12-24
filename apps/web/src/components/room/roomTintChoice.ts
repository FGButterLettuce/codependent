import { RoomColor } from "@t3tools/contracts";
import * as Schema from "effect/Schema";

export const ROOM_TINT_STORAGE_KEY = "codependent:room-tint";

/** Which one colors this person's app: the wallpaper everyone shares, or the theme they chose. */
export const RoomTintChoice = Schema.Struct({
  color: Schema.NullOr(RoomColor),
  theme: Schema.String,
  shown: Schema.Boolean,
});
export type RoomTintChoice = typeof RoomTintChoice.Type;

/** Whatever was picked last wins, so neither picker ever seems to do nothing. */
export function nextRoomTint(
  previous: RoomTintChoice | null,
  color: RoomColor | null,
  theme: string,
): RoomTintChoice {
  if (previous === null || previous.color !== color) return { color, theme, shown: true };
  if (previous.theme !== theme) return { color, theme, shown: false };
  return previous;
}

export const shownRoomColor = (choice: RoomTintChoice | null): RoomColor | null =>
  choice?.shown ? choice.color : null;
