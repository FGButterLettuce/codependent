import type { OrchestrationV2ThreadProjection } from "@t3tools/contracts";

/** What an agent's face shows: what it is doing, or how the last thing said sits with it. */
export type AgentReaction =
  | "rest"
  | "thinking"
  | "replying"
  | "done"
  | "error"
  | "amused"
  | "surprised"
  | "skeptical"
  | "confused";

export const isBusyReaction = (reaction: AgentReaction): boolean =>
  reaction === "thinking" || reaction === "replying";

const MOODS = [
  ["amused", /[😂🤣😆😄😁😹🎉🥳]|\b(?:(?:ha){2,}|(?:he){2,}|lol|lmao|rofl)\b/iu],
  [
    "surprised",
    /[😮😲😱🤯]|\?!|!\?|\b(?:whoa|wow|yikes|omg|wtf|oh no|no way|unexpected(?:ly)?)\b/iu,
  ],
  [
    "skeptical",
    /[🤨🧐😒🙄]|\b(?:not (?:so )?sure|are you sure|doubt|suspicious|push back|hm{2,})\b/iu,
  ],
  ["confused", /[😕😵🤔]|\b(?:confus(?:ed|ing)|unclear|makes no sense)\b/iu],
] as const;
const MOOD_CHARS = 240;

/** The mood of a message, from how it opens and ends. Most have none. */
export function moodOf(text: string, from: "agent" | "person"): AgentReaction | null {
  const words = text.trim();
  // Long replies mention doubt and surprise in passing. Their first and last words set the tone.
  const heard =
    words.length <= MOOD_CHARS * 2
      ? words
      : `${words.slice(0, MOOD_CHARS)}\n${words.slice(-MOOD_CHARS)}`;
  for (const [mood, pattern] of MOODS) if (pattern.test(heard)) return mood;
  // It is waiting for someone to tell it something.
  return from === "agent" && words.endsWith("?") ? "confused" : null;
}

/** For a run or a subagent, by its status. */
export function statusReaction(status: string | null | undefined): AgentReaction {
  switch (status) {
    case "preparing":
    case "queued":
    case "pending":
    case "starting":
    case "running":
    case "in_progress":
    case "waiting":
    case "blocked":
      return "thinking";
    case "completed":
      return "done";
    case "failed":
    case "error":
      return "error";
    case "interrupted":
    case "cancelled":
      return "surprised";
    default:
      return "rest";
  }
}

/** The face at the top of a thread. Runs on every streamed word, so it only looks at the ends. */
export function threadReaction(
  projection: Pick<OrchestrationV2ThreadProjection, "runs" | "messages" | "visibleTurnItems">,
): AgentReaction {
  const message = projection.messages.at(-1);
  const status = statusReaction(projection.runs.at(-1)?.status);
  if (status === "thinking") {
    const item = projection.visibleTurnItems.at(-1)?.item;
    return item?.type === "assistant_message" && item.streaming ? "replying" : "thinking";
  }
  if (message === undefined || message.role === "system") return "rest";
  if (message.role === "user") return moodOf(message.text, "person") ?? "rest";
  if (status === "error" || status === "surprised") return status;
  return moodOf(message.text, "agent") ?? "rest";
}
