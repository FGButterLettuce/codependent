import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { createRoomEnvironmentAtoms, type RoomState } from "@t3tools/client-runtime/state/room";
import {
  type EnvironmentId,
  type MemberMessageAttribution,
  type MessageId,
  type OrchestrationV2AppThread,
  type RoomPerson,
  type RoomAgent,
  type RoomPresence,
  roomHelper,
  roomThreadAgent,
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

/** How the list in one message is shared out, or null when it is not. */
export const useRoomSplit = (environmentId: EnvironmentId, messageId: MessageId) =>
  useAtomValue(
    boardAtom(environmentId),
    (board) => board?.splits?.find((split) => split.messageId === messageId) ?? null,
  );

/** Whether lists can be split here: the computer knows how, and you are not on your own. */
export function useCanSplitLists(environmentId: EnvironmentId): boolean {
  const known = useAtomValue(boardAtom(environmentId), (board) => board?.splits !== undefined);
  const company = useAtomValue(lookAtom(environmentId), (look) => (look?.people.length ?? 0) > 1);
  return known && company;
}

const NOBODY: ReadonlyArray<RoomPerson> = [];
const othersInThreadAtom = Atom.family((key: string) => {
  const [environmentId, threadId] = JSON.parse(key) as [EnvironmentId, ThreadId];
  let last = NOBODY;
  return Atom.make((get) => {
    const look = get(lookAtom(environmentId));
    const online = get(liveAtom(environmentId))?.online ?? [];
    const next =
      look?.people.filter(
        (person) =>
          person.key !== look.you &&
          online.some(
            (presence) => presence.key === person.key && presence.viewing.includes(threadId),
          ),
      ) ?? NOBODY;
    // `live` changes with every pause in typing. The same people keep the same list, so rows rest.
    if (next.length !== last.length || next.some((person, index) => person !== last[index])) {
      last = next;
    }
    return last;
  }).pipe(Atom.withLabel(`room:others:${key}`));
});

/** Everyone but you who has a thread open now. */
export const useOthersInThread = (
  environmentId: EnvironmentId,
  threadId: ThreadId,
): ReadonlyArray<RoomPerson> =>
  useAtomValue(othersInThreadAtom(JSON.stringify([environmentId, threadId])));

const awayAtom = Atom.family((key: string) =>
  Atom.make((get) => {
    const [environmentId, threadId] = JSON.parse(key) as [EnvironmentId, ThreadId];
    return get(liveAtom(environmentId))?.away.find((away) => away.threadId === threadId) ?? null;
  }).pipe(Atom.withLabel(`room:away:${key}`)),
);

/** Who answers in a thread: a subagent under its own name, or the chat's agent. */
export function useThreadAgent(
  environmentId: EnvironmentId | null | undefined,
  threadId: ThreadId | null | undefined,
): RoomAgent | null {
  const agent = useRoomLook(environmentId)?.agent ?? null;
  const title = useAtomValue(
    environmentId && threadId
      ? environmentThreadDetails.threadAtom(scopeThreadRef(environmentId, threadId))
      : NOTHING,
    (detail) => {
      // A detail that is still loading can lack its thread.
      const thread: Partial<OrchestrationV2AppThread> | undefined = detail?.projection.thread;
      return thread?.lineage?.relationshipToParent === "subagent" ? (thread.title ?? null) : null;
    },
  );
  if (agent === null || !threadId) return agent;
  return title === null ? roomThreadAgent(agent, threadId) : roomHelper(threadId, title);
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
    return { person: look.people.find((person) => person.key === look.you) ?? null, mine: true };
  }
  const key = roomPersonKey(member);
  return {
    person: look.people.find((person) => person.key === key) ?? null,
    mine: key === look.you,
  };
}

export const isOnline = (online: ReadonlyArray<RoomPresence>, key: string): boolean =>
  online.some((presence) => presence.key === key);
