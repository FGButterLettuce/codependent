import type { EnvironmentId, RuntimeRequestId, ThreadId } from "@t3tools/contracts";
import { T, Var } from "gt-react";

import { useRoomBoard, useRoomLook } from "~/state/room";
import { Button } from "../ui/button";
import { PersonFace } from "./Face";
import { useRoomChange } from "./useRoomChange";

/**
 * Beside an approval: asks the person whose computer it is to look first, and shows who was asked.
 * It only gets their attention. Whoever could answer before still can.
 */
export function AskHost({
  environmentId,
  threadId,
  requestId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly requestId: RuntimeRequestId;
}) {
  const board = useRoomBoard(environmentId);
  const look = useRoomLook(environmentId);
  const change = useRoomChange(environmentId);
  if (board === null || look === null) return null;
  const ask = board.asks.find((candidate) => candidate.requestId === requestId);
  if (ask !== undefined) {
    const from = look.people.find((person) => person.key === ask.from);
    const to = look.people.find((person) => person.key === ask.to);
    if (from === undefined || to === undefined) return null;
    const shown = ask.from === look.you ? to : from;
    return (
      <span className="me-auto flex min-w-0 items-center gap-1.5 font-medium" dir="auto">
        <PersonFace
          name={shown.name}
          color={shown.color}
          picture={shown.picture}
          className="size-6"
        />
        {ask.to === look.you ? (
          <T>
            <Var>{from.name}</Var> wants you to check this
          </T>
        ) : ask.from === look.you ? (
          <T>
            You asked <Var>{to.name}</Var>
          </T>
        ) : (
          <T>
            <Var>{from.name}</Var> asked <Var>{to.name}</Var>
          </T>
        )}
      </span>
    );
  }
  const host = look.people.find((person) => person.host === true);
  if (host === undefined || host.key === look.you) return null;
  return (
    <Button
      size="sm-multiline"
      variant="outline"
      className="me-auto"
      onClick={() => void change({ type: "ask", threadId, requestId, to: host.key })}
    >
      <PersonFace name={host.name} color={host.color} picture={host.picture} className="size-5" />
      <T>
        Ask <Var>{host.name}</Var>
      </T>
    </Button>
  );
}

/** Takes the ask away once its request has an answer. */
export function useAskAnswered(environmentId: EnvironmentId, threadId: ThreadId | null) {
  const board = useRoomBoard(environmentId);
  const change = useRoomChange(environmentId);
  return (requestId: RuntimeRequestId) => {
    if (threadId === null || !board?.asks.some((ask) => ask.requestId === requestId)) return;
    void change({ type: "ask", threadId, requestId, to: null });
  };
}
