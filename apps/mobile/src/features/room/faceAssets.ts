import type { FaceMotion } from "@t3tools/client-runtime/room/face-motion";
import type { RoomAgentCharacter } from "@t3tools/contracts";

/** Every drawing of a character on one sheet, this many to a row and to a column. */
export const FACE_SHEET_GRID = 8;

/** Which drawings make each move, and for how long. The first drawing of every move is rest. */
export const FACE_MOTIONS: Record<
  RoomAgentCharacter,
  FaceMotion
> = require("../../../../web/src/components/room/faces/motion.json");

export const FACE_SHEETS: Record<RoomAgentCharacter, number> = {
  grit: require("../../../../web/src/components/room/faces/sheets/grit.webp"),
  peep: require("../../../../web/src/components/room/faces/sheets/peep.webp"),
  huff: require("../../../../web/src/components/room/faces/sheets/huff.webp"),
  snooze: require("../../../../web/src/components/room/faces/sheets/snooze.webp"),
  chief: require("../../../../web/src/components/room/faces/sheets/chief.webp"),
  glint: require("../../../../web/src/components/room/faces/sheets/glint.webp"),
  scrappy: require("../../../../web/src/components/room/faces/sheets/scrappy.webp"),
  drip: require("../../../../web/src/components/room/faces/sheets/drip.webp"),
  mono: require("../../../../web/src/components/room/faces/sheets/mono.webp"),
  pop: require("../../../../web/src/components/room/faces/sheets/pop.webp"),
  smooch: require("../../../../web/src/components/room/faces/sheets/smooch.webp"),
  gloom: require("../../../../web/src/components/room/faces/sheets/gloom.webp"),
  loop: require("../../../../web/src/components/room/faces/sheets/loop.webp"),
  slick: require("../../../../web/src/components/room/faces/sheets/slick.webp"),
  echo: require("../../../../web/src/components/room/faces/sheets/echo.webp"),
  snip: require("../../../../web/src/components/room/faces/sheets/snip.webp"),
  yolk: require("../../../../web/src/components/room/faces/sheets/yolk.webp"),
  flint: require("../../../../web/src/components/room/faces/sheets/flint.webp"),
  pip: require("../../../../web/src/components/room/faces/sheets/pip.webp"),
  brace: require("../../../../web/src/components/room/faces/sheets/brace.webp"),
  frost: require("../../../../web/src/components/room/faces/sheets/frost.webp"),
  kettle: require("../../../../web/src/components/room/faces/sheets/kettle.webp"),
  dot: require("../../../../web/src/components/room/faces/sheets/dot.webp"),
  trio: require("../../../../web/src/components/room/faces/sheets/trio.webp"),
};

/** For places that show many faces at once. */
export const FACE_STILLS: Record<RoomAgentCharacter, number> = {
  grit: require("../../../../web/src/components/room/faces/rest/grit.webp"),
  peep: require("../../../../web/src/components/room/faces/rest/peep.webp"),
  huff: require("../../../../web/src/components/room/faces/rest/huff.webp"),
  snooze: require("../../../../web/src/components/room/faces/rest/snooze.webp"),
  chief: require("../../../../web/src/components/room/faces/rest/chief.webp"),
  glint: require("../../../../web/src/components/room/faces/rest/glint.webp"),
  scrappy: require("../../../../web/src/components/room/faces/rest/scrappy.webp"),
  drip: require("../../../../web/src/components/room/faces/rest/drip.webp"),
  mono: require("../../../../web/src/components/room/faces/rest/mono.webp"),
  pop: require("../../../../web/src/components/room/faces/rest/pop.webp"),
  smooch: require("../../../../web/src/components/room/faces/rest/smooch.webp"),
  gloom: require("../../../../web/src/components/room/faces/rest/gloom.webp"),
  loop: require("../../../../web/src/components/room/faces/rest/loop.webp"),
  slick: require("../../../../web/src/components/room/faces/rest/slick.webp"),
  echo: require("../../../../web/src/components/room/faces/rest/echo.webp"),
  snip: require("../../../../web/src/components/room/faces/rest/snip.webp"),
  yolk: require("../../../../web/src/components/room/faces/rest/yolk.webp"),
  flint: require("../../../../web/src/components/room/faces/rest/flint.webp"),
  pip: require("../../../../web/src/components/room/faces/rest/pip.webp"),
  brace: require("../../../../web/src/components/room/faces/rest/brace.webp"),
  frost: require("../../../../web/src/components/room/faces/rest/frost.webp"),
  kettle: require("../../../../web/src/components/room/faces/rest/kettle.webp"),
  dot: require("../../../../web/src/components/room/faces/rest/dot.webp"),
  trio: require("../../../../web/src/components/room/faces/rest/trio.webp"),
};
