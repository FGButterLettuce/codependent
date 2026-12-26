import type { EnvironmentId } from "@t3tools/contracts";
import { useGT } from "gt-react";

import {
  composerDraftHasNonPromptContent,
  type DraftId,
  useComposerDraftStore,
} from "~/composerDraftStore";
import { useRoomLive, useRoomLook, useThreadAgent } from "~/state/room";
import { AgentFace, PersonFace } from "./Face";

const PEOPLE_SHOWN = 5;

/** Above a new thread's question: whoever is here now, with the agent in the middle of them. */
export function NewThreadFaces({
  environmentId,
  draftId,
}: {
  readonly environmentId: EnvironmentId;
  readonly draftId: DraftId | null;
}) {
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const agent = useThreadAgent(environmentId, null);
  // A boolean, so the faces only render again on the first and last letter.
  const typed = useComposerDraftStore((store) =>
    draftId ? (store.getComposerDraft(draftId)?.prompt ?? "").trim().length > 0 : false,
  );
  if (look === null || live === null || agent === null) return null;
  const people = look.people
    .filter(
      (person) =>
        person.key === look.you || live.online.some((presence) => presence.key === person.key),
    )
    .toSorted((a, b) => Number(b.key === look.you) - Number(a.key === look.you))
    .slice(0, PEOPLE_SHOWN)
    .map((person) => (
      <PersonFace
        key={person.key}
        name={person.name}
        color={person.color}
        picture={person.picture}
        className="size-14 sm:size-16"
      />
    ));
  const before = Math.ceil(people.length / 2);
  return (
    <div
      data-new-thread-faces
      className="mb-5 flex items-center justify-center gap-2 [@media(max-height:40rem)]:hidden"
    >
      {people.slice(0, before)}
      <AgentFace
        agent={agent}
        reaction={typed ? "amused" : "rest"}
        lively
        className="size-14 sm:size-16"
      />
      {people.slice(before)}
    </div>
  );
}

/** Under an empty message box without a project: something to start from. Picking one only types it. */
export function NewThreadIdeas({
  draftId,
  onPick,
}: {
  readonly draftId: DraftId;
  readonly onPick: (idea: string) => void;
}) {
  const gt = useGT();
  const empty = useComposerDraftStore((store) => {
    const draft = store.getComposerDraft(draftId);
    return !draft?.prompt && !composerDraftHasNonPromptContent(draft);
  });
  if (!empty) return null;
  const ideas = [
    gt`Make a silly game for us`,
    gt`Make a website about my cat`,
    gt`Find out why my laptop is slow`,
  ];
  return (
    <div className="flex flex-wrap justify-center gap-2 [@media(max-height:34rem)]:hidden">
      {ideas.map((idea) => (
        <button
          key={idea}
          type="button"
          onClick={() => onPick(idea)}
          className="room-header-pill h-9 cursor-pointer rounded-full px-3.5 text-sm font-medium outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {idea}
        </button>
      ))}
    </div>
  );
}
