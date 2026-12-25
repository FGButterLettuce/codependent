import {
  type EnvironmentId,
  type MessageId,
  ROOM_BALLOT_MAX_PICTURES,
  ROOM_BALLOT_MIN_PICTURES,
  type RoomBallot,
  roomBallotLeaders,
  type RoomPerson,
  type ThreadId,
} from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";
import { useState } from "react";

import { useAgentAway, useRoomBoard, useRoomLook, useThreadAgent } from "~/state/room";
import { Button } from "../ui/button";
import { toastManager } from "../ui/toast";
import { PersonFace } from "./Face";
import { useRoomChange } from "./useRoomChange";

interface VotedMessage {
  readonly environmentId: EnvironmentId;
  readonly messageId: MessageId;
}

export const usePictureVote = ({ environmentId, messageId }: VotedMessage): RoomBallot | null =>
  useRoomBoard(environmentId)?.ballots.find((ballot) => ballot.messageId === messageId) ?? null;

/** Whether a message shows few enough pictures to choose between. */
export const canVoteOnPictures = (count: number): boolean =>
  count >= ROOM_BALLOT_MIN_PICTURES && count <= ROOM_BALLOT_MAX_PICTURES;

/** What a picture's file name says about it, or null for a name a camera or a screenshot gave it. */
function pictureLabel(name: string): string | null {
  const label = name
    .replace(/\.[^.]+$/, "")
    .replaceAll(/[-_]+/g, " ")
    .trim();
  if (label === "" || /\d{3}|^(image|img|screenshot|picture|photo)\b/i.test(label)) return null;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Under a picture that is voted on: its name and who picked it. */
export function PicturePick({
  picture,
  name,
  index,
  ...message
}: VotedMessage & {
  readonly picture: string;
  readonly name: string;
  readonly index: number;
}) {
  const ballot = usePictureVote(message);
  const look = useRoomLook(message.environmentId);
  const change = useRoomChange(message.environmentId);
  const gt = useGT();
  if (ballot === null || look === null) return null;
  const mine = ballot.picks[look.you] === picture;
  const won = ballot.settled === true && roomBallotLeaders(ballot).includes(picture);
  const voters = Object.entries(ballot.picks).flatMap(([key, pick]): RoomPerson[] =>
    pick === picture ? look.people.filter((person) => person.key === key) : [],
  );
  const names = voters.map((person) => person.name).join(", ");
  const number = index + 1;
  return (
    <button
      type="button"
      className="room-pick"
      aria-pressed={mine}
      data-won={won || undefined}
      disabled={ballot.settled}
      aria-label={
        names === ""
          ? gt`Pick picture ${{ number }}`
          : gt`Pick picture ${{ number }}, picked by ${{ names }}`
      }
      onClick={() =>
        void change({
          type: "pick",
          messageId: message.messageId,
          picture: mine ? null : picture,
        })
      }
    >
      {won ? <span aria-hidden>👑</span> : null}
      <span className="min-w-0 truncate" dir="auto">
        {pictureLabel(name) ?? number}
      </span>
      <span className="flex shrink-0 -space-x-1.5 empty:hidden">
        {voters.map((person) => (
          <PersonFace
            key={person.key}
            name={person.name}
            color={person.color}
            picture={person.picture}
            className="room-pick-face size-5"
          />
        ))}
      </span>
    </button>
  );
}

/** Under the pictures: opens the vote, then tells the agent what won. */
export function PictureVoteBar({
  threadId,
  pictures,
  onTell,
  ...message
}: VotedMessage & {
  readonly threadId: ThreadId;
  readonly pictures: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  readonly onTell: ((text: string) => Promise<void>) | undefined;
}) {
  const board = useRoomBoard(message.environmentId);
  const look = useRoomLook(message.environmentId);
  const agent = useThreadAgent(message.environmentId, threadId);
  const away = useAgentAway(message.environmentId, threadId);
  const ballot = usePictureVote(message);
  const change = useRoomChange(message.environmentId);
  const gt = useGT();
  const [telling, setTelling] = useState(false);
  if (board === null || look === null || agent === null || ballot?.settled) return null;
  const set = (state: "open" | "settled" | "gone") =>
    change({
      type: "ballot",
      threadId,
      messageId: message.messageId,
      pictures: pictures.map((picture) => picture.id),
      state,
    });
  if (ballot === null) {
    // Nobody to vote with.
    if (look.people.length < 2) return null;
    return (
      <div className="flex">
        <Button size="sm-pill" variant="soft" onClick={() => void set("open")}>
          <T>Put it to a vote</T>
        </Button>
      </div>
    );
  }
  const leaders = roomBallotLeaders(ballot);
  const result = () => {
    const picks = Object.values(ballot.picks);
    const numbers = leaders.map((leader) => ballot.pictures.indexOf(leader) + 1);
    const name = pictures.find((picture) => picture.id === leaders[0])?.name ?? "";
    const votes = picks.filter((pick) => pick === leaders[0]).length;
    return leaders.length === 1
      ? gt`We voted. Picture ${{ number: numbers[0]! }} (${{ name }}) wins, ${{ votes }} to ${{ others: picks.length - votes }}. Go with that one.`
      : gt`We voted and it's a tie between pictures ${{ numbers: numbers.join(", ") }}. You decide.`;
  };
  const tell = async () => {
    if (onTell === undefined) return;
    setTelling(true);
    try {
      await onTell(result());
      await set("settled");
    } catch (error) {
      toastManager.add({
        type: "error",
        title: gt`The result was not sent`,
        description: error instanceof Error ? error.message : gt`Try again.`,
      });
    }
    setTelling(false);
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        size="sm-pill"
        variant="ink"
        disabled={leaders.length === 0 || telling || onTell === undefined}
        onClick={() => void tell()}
      >
        {away === null ? (
          <T>
            Tell <Var>{agent.name}</Var>
          </T>
        ) : (
          <T>Post the result</T>
        )}
      </Button>
      <Button size="sm-pill" variant="soft" disabled={telling} onClick={() => void set("gone")}>
        <T>Call it off</T>
      </Button>
    </div>
  );
}
