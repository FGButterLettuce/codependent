import { type AgentReaction, isBusyReaction } from "@t3tools/client-runtime/room/agent-reaction";
import { use } from "react";

import { cn } from "~/lib/utils";
import { useThreadAgent } from "~/state/room";
import { AgentFace } from "../room/Face";
import { useFinishing } from "../room/useAgentReaction";
import { TimelineRowCtx } from "./timelineRowContext";

/** Beside the last thing the agent did or said. Screen readers hear each message's own heading. */
export function AgentTurnFace({
  reaction,
  endedAt,
  className,
}: {
  readonly reaction: AgentReaction;
  readonly endedAt: string | undefined;
  readonly className: string;
}) {
  const { activeThreadEnvironmentId, threadRef } = use(TimelineRowCtx);
  const agent = useThreadAgent(activeThreadEnvironmentId, threadRef?.threadId);
  const shown = useFinishing(reaction, endedAt);
  // The row is a new one once the work ends, so its face picks up where the working one left off.
  const from = isBusyReaction(shown) ? "rest" : shown === "done" ? "replying" : undefined;
  return agent === null ? null : (
    <AgentFace
      agent={agent}
      reaction={shown}
      from={from}
      className={cn("absolute size-9", className)}
    />
  );
}
