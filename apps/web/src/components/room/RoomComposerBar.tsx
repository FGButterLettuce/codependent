import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";
import { useState } from "react";

import { useAgentAway, useRoomLive, useRoomLook } from "~/state/room";
import { Button } from "../ui/button";
import { AgentFace, PersonFace } from "./Face";
import { useRoomChange } from "./useRoomChange";

/** Above the composer: who is typing, and the clap that calls the agent back. */
export function RoomComposerBar({
  environmentId,
  threadId,
  onClap,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** Runs once the agent is back, to give it something to answer. */
  readonly onClap: () => Promise<void>;
}) {
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const away = useAgentAway(environmentId, threadId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [clapping, setClapping] = useState(false);
  if (look === null || live === null) return null;
  const { agent } = look;
  const typing = live.online
    .filter((presence) => presence.key !== look.you && presence.typing.includes(threadId))
    .flatMap((presence) => look.people.find((person) => person.key === presence.key) ?? []);
  const clap = async () => {
    setClapping(true);
    try {
      if (await change({ type: "away", threadId, away: false })) await onClap();
    } finally {
      setClapping(false);
    }
  };
  return (
    <>
      {typing.length > 0 ? (
        <div
          role="status"
          className="absolute bottom-full start-1 mb-1.5 flex items-center gap-1.5 rounded-full border bg-popover py-1 ps-1 pe-2.5 text-xs text-muted-foreground shadow-xs"
        >
          <span className="flex -space-x-1.5">
            {typing.slice(0, 3).map((person) => (
              <PersonFace
                key={person.key}
                name={person.name}
                color={person.color}
                picture={person.picture}
                className="size-5"
              />
            ))}
          </span>
          <span className="max-w-60 truncate" dir="auto">
            <T>
              <Var>{typing.map((person) => person.name).join(", ")}</Var> typing
            </T>
          </span>
          <span aria-hidden className="room-typing-dots">
            <i />
            <i />
            <i />
          </span>
        </div>
      ) : null}
      {away !== null ? (
        <div className="mb-2 flex items-center gap-3 rounded-2xl border bg-popover p-2 ps-3 shadow-xs">
          <AgentFace agent={agent} away className="size-8" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium" dir="auto">
              <T>
                <Var>{agent.name}</Var> is out of the room
              </T>
            </p>
            <p className="text-xs text-muted-foreground">
              <T>It won't answer until you clap. Then it reads what it missed.</T>
            </p>
          </div>
          <div className="room-clap-button shrink-0">
            {" "}
            <Button
              size="sm"
              disabled={clapping}
              aria-label={gt`Clap for ${{ name: agent.name }}`}
              onClick={() => void clap()}
            >
              <span aria-hidden className="room-clap-hands text-base leading-none">
                👏
              </span>
              <T>Clap</T>
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
