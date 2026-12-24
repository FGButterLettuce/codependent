import type { EnvironmentId, RoomLook, ThreadId } from "@t3tools/contracts";
import { ChevronRightIcon } from "lucide-react";
import { T, useGT, Var } from "gt-react";
import { type ReactNode, useEffect, useRef } from "react";

import { cn } from "~/lib/utils";
import { useAgentAway, useRoomLive, useRoomLook, useThreadAgent } from "~/state/room";
import { openPeopleDialog } from "../people/peopleDialogStore";
import { Button } from "../ui/button";
import { Popover, PopoverClose, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { AgentFace, PersonFace } from "./Face";
import { readOwnLook, shouldAskForLook } from "./ownLook";
import { openRoomDialog } from "./roomDialogStore";
import { useAgentReaction } from "./useAgentReaction";
import { useRoomChange } from "./useRoomChange";

const FACES_SHOWN = 4;

/** Who is around, at the top of a thread. Opens the list of people and the agent's controls. */
export function RoomFaces({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  /** Null for a thread that has not started, which has no agent to send away yet. */
  readonly threadId: ThreadId | null;
}) {
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const away = useAgentAway(environmentId, threadId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  useOwnLook(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const reaction = useAgentReaction(environmentId, threadId);
  if (look === null || agent === null || live === null) return null;

  // A subagent's name and face are its own for good.
  const canDressUp = agent === look.agent;
  const people = look.people.map((person) => {
    const presence = live.online.find((entry) => entry.key === person.key);
    return {
      ...person,
      online: presence !== undefined,
      here: threadId !== null && presence?.viewing.includes(threadId) === true,
    };
  });
  const online = people
    .filter((person) => person.online)
    .toSorted((a, b) => Number(b.here) - Number(a.here));
  const shown = online.slice(0, FACES_SHOWN);
  const summary = online.map((person) => person.name).join(", ");

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={gt`People here: ${{ names: summary }}`}
            className="flex h-7 shrink-0 cursor-pointer items-center rounded-full px-1 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          />
        }
      >
        <span className="flex -space-x-1.5">
          {shown.map((person) => (
            <PersonFace
              key={person.key}
              name={person.name}
              color={person.color}
              picture={person.picture}
              className={cn("size-6", !person.here && threadId !== null && "opacity-45")}
            />
          ))}
        </span>
        {online.length > shown.length ? (
          <span className="ms-1 text-xs text-muted-foreground tabular-nums">
            +{online.length - shown.length}
          </span>
        ) : null}
        <AgentFace
          agent={agent}
          reaction={reaction}
          away={away !== null}
          lively
          className="ms-1.5 size-6"
        />
      </PopoverTrigger>
      <PopoverPopup align="end" width="md" padding="none">
        <ul className="p-2">
          {people.map((person) => (
            <li key={person.key} className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
              <PersonFace
                name={person.name}
                color={person.color}
                picture={person.picture}
                className={cn("size-8", !person.online && "opacity-45")}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" dir="auto">
                  {person.key === look.you ? (
                    <T>
                      <Var>{person.name}</Var> (you)
                    </T>
                  ) : (
                    person.name
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {person.here ? (
                    <T>In this thread</T>
                  ) : person.online ? (
                    <T>Online</T>
                  ) : (
                    <T>Not here right now</T>
                  )}
                </p>
              </div>
              {person.key === look.you ? (
                <PopoverClose
                  render={<Button size="xs" variant="ghost" />}
                  onClick={() => openRoomDialog(environmentId, "you")}
                >
                  <T>Change look</T>
                </PopoverClose>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="border-t p-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <AgentFace agent={agent} reaction={reaction} away={away !== null} className="size-8" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" dir="auto">
                {agent.name}
              </p>
              {away === null ? null : (
                <p className="text-xs text-muted-foreground">
                  <T>
                    Sent away by <Var>{away.by}</Var>
                  </T>
                </p>
              )}
            </div>
            {threadId === null ? null : (
              <PopoverClose
                render={<Button size="xs" variant="outline" />}
                onClick={() => void change({ type: "away", threadId, away: away === null })}
              >
                {away === null ? <T>Send away</T> : <T>Call back</T>}
              </PopoverClose>
            )}
          </div>
        </div>
        <div className="border-t p-2">
          {canDressUp ? (
            <MenuRow onClick={() => openRoomDialog(environmentId, "agent")}>
              <T>
                Dress up <Var>{agent.name}</Var>
              </T>
            </MenuRow>
          ) : null}
          <MenuRow onClick={() => openRoomDialog(environmentId, "wallpaper")}>
            <T>Change the wallpaper</T>
          </MenuRow>
          <MenuRow onClick={() => openPeopleDialog("invite")}>
            <T>Invite someone</T>
          </MenuRow>
        </div>
      </PopoverPopup>
    </Popover>
  );
}

function MenuRow({
  onClick,
  children,
}: {
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <PopoverClose
      render={
        <button
          type="button"
          onClick={onClick}
          className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        />
      }
    >
      <span className="min-w-0 truncate">{children}</span>
      <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </PopoverClose>
  );
}

/** Brings the look you already picked to a computer you just joined, or asks for one once. */
function useOwnLook(environmentId: EnvironmentId) {
  const look = useRoomLook(environmentId);
  const change = useRoomChange(environmentId);
  const settled = useRef<EnvironmentId | null>(null);
  const you = look?.people.find((person) => person.key === look.you);
  const picked = you !== undefined && (you.color !== null || you.picture !== null);
  const company = (look?.people.length ?? 0) > 1;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- sends this browser's saved look to a computer that has none, once per computer
  useEffect(() => {
    if (you === undefined || settled.current === environmentId) return;
    if (picked) {
      settled.current = environmentId;
      return;
    }
    const saved: RoomLook | null = readOwnLook();
    if (saved !== null) {
      settled.current = environmentId;
      void change({ type: "look", look: saved });
    } else if (company) {
      settled.current = environmentId;
      if (shouldAskForLook()) openRoomDialog(environmentId, "you");
    }
  }, [you, picked, company, environmentId, change]);
}
