import type { RoomAgentCharacter } from "@t3tools/contracts";

import type { AgentReaction } from "./agentReaction";

// Kept as files, so only the faces on screen are fetched.
const FACES = import.meta.glob<string>("./faces/*/*.webp", {
  query: "?url&no-inline",
  import: "default",
  eager: true,
});

export const agentFaceUrl = (character: RoomAgentCharacter, reaction: AgentReaction): string =>
  FACES[`./faces/${reaction}/${character}.webp`] ?? FACES[`./faces/rest/${character}.webp`]!;
