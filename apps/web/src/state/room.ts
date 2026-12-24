import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { createRoomEnvironmentAtoms, type RoomState } from "@t3tools/client-runtime/state/room";
import {
  type EnvironmentId,
  type MemberMessageAttribution,
  type RoomPerson,
  type RoomAgent,
  type RoomPresence,
  roomHelper,
  roomPersonKey,
  type ThreadId,
} from "@t3tools/contracts";
import { AsyncResult, Atom } from "effect/reactivity";

import { connectionAtomRuntime } from "../connection/runtime";
import { environmentThreadDetails } from "./threads";

export const roomEnvironment = createRoomEnvironmentAtoms(connectionAtomRuntime);

// One atom per part, so a message row does not render again each time someone types.
const part = <K extends keyof RoomState>(key: K) =>
  Atom.family((environmentId: EnvironmentId) =>
    Atom.make(
      (get): RoomState[K] | null =>
        AsyncResult.getOrElse(
          get(roomEnvironment.state({ environmentId, input: null })),
          () => null,
        )?.[key] ?? null,
    ).pipe(Atom.withLabel(`room:${key}:${environmentId}`)),
  );
const lookAtom = part("look");
const liveAtom = part("live");
const boardAtom = part("board");
const sceneAtom = part("scene");
const NOTHING = Atom.make(null).pipe(Atom.withLabel("room:none"));

export const useRoomLook = (environmentId: EnvironmentId | null | undefined) =>
  useAtomValue(environmentId ? lookAtom(environmentId) : NOTHING);
export const useRoomLive = (environmentId: EnvironmentId | null | undefined) =>
  useAtomValue(environmentId ? liveAtom(environmentId) : NOTHING);
/** Votes and asks. Null on a computer whose version does not have them. */
export const useRoomBoard = (environmentId: EnvironmentId | null | undefined) =>
  useAtomValue(environmentId ? boardAtom(environmentId) : NOTHING);
export const useRoomScene = (environmentId: EnvironmentId | null | undefined) =>
  useAtomValue(environmentId ? sceneAtom(environmentId) : NOTHING);

const awayAtom = Atom.family((key: string) =>
  Atom.make((get) => {
    const [environmentId, threadId] = JSON.parse(key) as [EnvironmentId, ThreadId];
    return get(liveAtom(environmentId))?.away.find((away) => away.threadId === threadId) ?? null;
  }).pipe(Atom.withLabel(`room:away:${key}`)),
);

/** Who answers in a thread: a subagent under its own name, or the room's agent. */
export function useThreadAgent(
  environmentId: EnvironmentId | null | undefined,
  threadId: ThreadId | null | undefined,
): RoomAgent | null {
  const agent = useRoomLook(environmentId)?.agent ?? null;
  const title = useAtomValue(
    environmentId && threadId
      ? environmentThreadDetails.threadAtom(scopeThreadRef(environmentId, threadId))
      : NOTHING,
    (detail) =>
      detail?.projection.thread.lineage.relationshipToParent === "subagent"
        ? detail.projection.thread.title
        : null,
  );
  return title !== null && threadId ? roomHelper(threadId, title) : agent;
}

/** Who sent the agent away from a thread, or null while it is here. */
export function useAgentAway(
  environmentId: EnvironmentId | null | undefined,
  threadId: ThreadId | null | undefined,
): { readonly by: string } | null {
  return useAtomValue(
    environmentId && threadId ? awayAtom(JSON.stringify([environmentId, threadId])) : NOTHING,
  );
}

/** How the sender of a message looks now, and whether that is this person themselves. */
export function useSender(
  environmentId: EnvironmentId | null | undefined,
  member: MemberMessageAttribution | undefined,
): { readonly person: RoomPerson | null; readonly mine: boolean } {
  const look = useRoomLook(environmentId);
  if (look === null) return { person: null, mine: true };
  if (member === undefined) {
    return { person: null, mine: true };
  }
  const key = roomPersonKey(member);
  return {
    person: look.people.find((person) => person.key === key) ?? null,
    mine: key === look.you,
  };
}

export const isOnline = (online: ReadonlyArray<RoomPresence>, key: string): boolean =>
  online.some((presence) => presence.key === key);
