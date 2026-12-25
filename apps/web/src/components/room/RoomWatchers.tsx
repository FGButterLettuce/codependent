import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";

import { cn } from "~/lib/utils";
import { useOthersInThread } from "~/state/room";
import { PersonFace } from "./Face";

const FACES_SHOWN = 3;

/** The other people who have a thread open. Draws nothing when you are alone in it. */
export function RoomWatchers({
  environmentId,
  threadId,
  named = false,
  className,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** Says in words that they are watching. */
  readonly named?: boolean;
  readonly className?: string;
}) {
  const others = useOthersInThread(environmentId, threadId);
  const gt = useGT();
  if (others.length === 0) return null;
  const names = others.map((person) => person.name).join(", ");
  return (
    <span
      className={cn("inline-flex min-w-0 shrink-0 items-center gap-1", className)}
      {...(named ? {} : { role: "img", "aria-label": gt`Here now: ${{ names }}`, title: names })}
    >
      <span className="flex shrink-0 -space-x-1">
        {others.slice(0, FACES_SHOWN).map((person) => (
          <PersonFace
            key={person.key}
            name={person.name}
            color={person.color}
            picture={person.picture}
            className="room-pick-face size-4"
          />
        ))}
      </span>
      {named ? (
        <span className="max-w-60 truncate" dir="auto">
          {others.length === 1 ? (
            <T>
              <Var>{names}</Var> is watching
            </T>
          ) : (
            <T>
              <Var>{names}</Var> are watching
            </T>
          )}
        </span>
      ) : others.length > FACES_SHOWN ? (
        <span className="text-xs tabular-nums">+{others.length - FACES_SHOWN}</span>
      ) : null}
    </span>
  );
}
