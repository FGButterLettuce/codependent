import { use } from "react";

import { cn } from "~/lib/utils";
import { useThreadAgent } from "~/state/room";
import { TimelineRowCtx } from "../chat/timelineRowContext";

/** The agent's name in its color, for the eye only: each message has its own hidden heading. */
export function AgentName({ className }: { readonly className?: string }) {
  const { activeThreadEnvironmentId, threadRef } = use(TimelineRowCtx);
  const agent = useThreadAgent(activeThreadEnvironmentId, threadRef?.threadId);
  if (agent === null) return null;
  return (
    <p
      aria-hidden
      data-room-color={agent.color}
      dir="auto"
      className={cn(
        "flex shrink-0 items-center text-xs font-semibold text-(--room-name)",
        className,
      )}
    >
      {agent.name}
    </p>
  );
}
