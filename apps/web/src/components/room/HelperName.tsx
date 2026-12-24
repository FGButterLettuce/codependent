import { roomHelper } from "@t3tools/contracts";

import { cn } from "~/lib/utils";
import { statusReaction } from "@t3tools/client-runtime/room/agent-reaction";
import { AgentFace } from "./Face";

/** A subagent's name in its own color. */
export function HelperName({
  id,
  title,
  className,
}: {
  readonly id: string;
  /** The whole title, which can start with the name the agent gave. */
  readonly title: string;
  readonly className?: string;
}) {
  const helper = roomHelper(id, title);
  return (
    <span
      data-room-color={helper.color}
      className={cn("shrink-0 font-semibold text-(--room-name)", className)}
    >
      {helper.name}
    </span>
  );
}

export function HelperFace({
  id,
  title,
  status,
  className,
}: {
  readonly id: string;
  /** Null until it is known. */
  readonly title: string | null;
  /** Of its run. Left out, the face rests. */
  readonly status?: string | null | undefined;
  readonly className?: string;
}) {
  return (
    <AgentFace
      agent={roomHelper(id, title)}
      reaction={statusReaction(status)}
      moves={false}
      {...(className === undefined ? {} : { className })}
    />
  );
}
