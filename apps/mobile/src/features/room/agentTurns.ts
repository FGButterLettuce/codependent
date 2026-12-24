import {
  type AgentReaction,
  moodOf,
  statusReaction,
} from "@t3tools/client-runtime/room/agent-reaction";
import {
  isContextCompactionActivityGroup,
  isContextHandoffActivityGroup,
  type ThreadFeedEntry,
} from "@t3tools/client-runtime/work-log/thread-feed";
import { isCompactionCommandMessage } from "@t3tools/contracts";

type ThreadFeedRow =
  | (ThreadFeedEntry & { readonly pendingMessage?: unknown })
  | { readonly type: "guest-pending" | "pending-fold" };

/** A feed row's place in the card that holds everything the agent does between two people. */
export interface AgentTurnRow {
  readonly first: boolean;
  readonly last: boolean;
  /** Set on the row that carries the agent's face and name. */
  readonly face: { readonly reaction: AgentReaction; readonly endedAt: string | undefined } | null;
}

const isCompactionCommand = (row: Extract<ThreadFeedRow, { readonly type: "message" }>): boolean =>
  row.pendingMessage === undefined && isCompactionCommandMessage(row.message);

const isPersons = (row: ThreadFeedRow): boolean =>
  row.type === "guest-pending" ||
  (row.type === "message" && row.message.role === "user" && !isCompactionCommand(row));

const isDivider = (row: ThreadFeedRow): boolean =>
  row.type === "message"
    ? isCompactionCommand(row)
    : row.type === "activity-group" &&
      (isContextCompactionActivityGroup(row) || isContextHandoffActivityGroup(row));

/** One entry per feed row: where it sits in the agent's card, or null when it is not on one. */
export function agentTurnRows(
  feed: ReadonlyArray<ThreadFeedRow>,
): ReadonlyArray<AgentTurnRow | null> {
  const onCard = feed.map((row) => !isPersons(row) && !isDivider(row));
  // A divider splits the card but not the turn, so the face shows once.
  let introduced = false;
  return feed.map((row, index) => {
    if (isPersons(row)) introduced = false;
    if (!onCard[index]) return null;
    const starts = !introduced;
    introduced = true;
    return {
      first: onCard[index - 1] !== true,
      last: onCard[index + 1] !== true,
      face: starts ? turnFace(feed, index) : null,
    };
  });
}

/** What the agent is doing in the turn that starts at `index`, or how it ended. */
function turnFace(
  feed: ReadonlyArray<ThreadFeedRow>,
  index: number,
): NonNullable<AgentTurnRow["face"]> {
  let working = false;
  let last: ThreadFeedRow | undefined;
  for (let at = index; at < feed.length; at++) {
    const row = feed[at]!;
    if (isPersons(row)) break;
    if (isDivider(row)) continue;
    if (
      row.type === "thinking" ||
      row.type === "pending-fold" ||
      (row.type === "run-fold" && row.workingSince !== undefined)
    ) {
      working = true;
    }
    last = row;
  }
  const reply = last?.type === "message" ? last.message : undefined;
  if (working || reply?.streaming === true) {
    return { reaction: reply?.streaming === true ? "replying" : "thinking", endedAt: undefined };
  }
  const ended = statusReaction(reply?.projectedItem?.item.status);
  return {
    reaction:
      ended === "error" || ended === "surprised"
        ? ended
        : ((reply && moodOf(reply.text, "agent")) ?? "rest"),
    endedAt: reply?.updatedAt,
  };
}

export const sameAgentTurnRow = (a: AgentTurnRow | null, b: AgentTurnRow | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.first === b.first &&
    a.last === b.last &&
    a.face?.reaction === b.face?.reaction &&
    a.face?.endedAt === b.face?.endedAt);
