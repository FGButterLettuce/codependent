import type { RoomAgentCharacter } from "@t3tools/contracts";

import type { AgentReaction } from "@t3tools/client-runtime/room/agent-reaction";
import type { FaceMotion } from "@t3tools/client-runtime/room/face-motion";

// Kept as files, so only the faces on screen are fetched.
const FACES = import.meta.glob<string>("./faces/*/*.webp", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
});

export const agentFaceUrl = (character: RoomAgentCharacter, reaction: AgentReaction): string =>
  FACES[`./faces/${reaction}/${character}.webp`] ?? FACES[`./faces/rest/${character}.webp`]!;

/** Every drawing of a character on one sheet, this many to a row and to a column. */
export const FACE_SHEET_GRID = 8;
const SHEETS = import.meta.glob<string>("./faces/sheets/*.webp", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
});

/** Fetched when a face first has to move. */
export async function loadFaceMotion(
  character: RoomAgentCharacter,
): Promise<{ readonly sheet: string; readonly motion: FaceMotion }> {
  const sheet = SHEETS[`./faces/sheets/${character}.webp`]!;
  const image = new Image();
  image.src = sheet;
  const [motions] = await Promise.all([import("./faces/motion.json"), image.decode()]);
  return { sheet, motion: motions.default[character] as unknown as FaceMotion };
}
