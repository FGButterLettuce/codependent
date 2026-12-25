import {
  type EnvironmentId,
  type MessageId,
  ROOM_AGENT_KEY,
  type RoomJob,
  type ThreadId,
} from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";
import { HandIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "~/lib/utils";
import {
  useAgentAway,
  useCanSplitLists,
  useRoomLook,
  useRoomSplit,
  useThreadAgent,
} from "~/state/room";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { toastManager } from "../ui/toast";
import { AgentFace, PersonFace } from "./Face";
import { listJobs } from "./listJobs";
import { useRoomChange } from "./useRoomChange";

interface SplitMessage {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly messageId: MessageId;
}

/** With a message's other actions, when it holds a list and there is someone to share it with. */
export function SplitListButton({ text, ...message }: SplitMessage & { readonly text: string }) {
  const { environmentId, threadId, messageId } = message;
  const canSplit = useCanSplitLists(environmentId);
  const split = useRoomSplit(environmentId, messageId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const jobs = canSplit && split === null ? listJobs(text) : null;
  if (jobs === null) return null;
  return (
    <SharedTooltipTrigger
      render={
        <Button
          type="button"
          size="xs"
          variant="ghost-muted"
          aria-label={gt`Split this list up`}
          onClick={() => void change({ type: "split", threadId, messageId, jobs, state: "open" })}
        />
      }
      label={gt`Split this list up`}
    >
      <HandIcon className="size-3" />
    </SharedTooltipTrigger>
  );
}

/** Under a message whose list is shared out: who has what, and what is done. */
export function SplitList({
  onTell,
  readOnly = false,
  className,
  ...message
}: SplitMessage & {
  readonly onTell: ((text: string) => Promise<void>) | undefined;
  readonly readOnly?: boolean;
  readonly className?: string;
}) {
  const { environmentId, threadId, messageId } = message;
  const split = useRoomSplit(environmentId, messageId);
  const look = useRoomLook(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const away = useAgentAway(environmentId, threadId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [telling, setTelling] = useState(false);
  if (split === null || look === null || agent === null) return null;
  const { jobs } = split;
  const nameOf = (key: string) =>
    key === ROOM_AGENT_KEY
      ? agent.name
      : (look.people.find((person) => person.key === key)?.name ?? gt`Someone`);
  const free = jobs.filter((job) => job.by === undefined);
  const set = (state: "rest" | "gone") =>
    change({ type: "split", threadId, messageId, jobs: jobs.map((job) => job.text), state });
  const giveRest = async () => {
    if (onTell === undefined) return;
    setTelling(true);
    const list = (entries: ReadonlyArray<string>) =>
      entries.map((entry) => `- ${entry}`).join("\n");
    const taken = jobs.flatMap((job) =>
      job.by === undefined || job.by === ROOM_AGENT_KEY ? [] : [`${nameOf(job.by)}: ${job.text}`],
    );
    const yours = gt`These are yours:`;
    const others = gt`We have these, so leave them alone:`;
    try {
      await onTell(
        `${yours}\n${list(free.map((job) => job.text))}${taken.length === 0 ? "" : `\n\n${others}\n${list(taken)}`}`,
      );
      await set("rest");
    } catch (error) {
      toastManager.add({
        type: "error",
        title: gt`${{ name: agent.name }} did not get the list`,
        description: error instanceof Error ? error.message : gt`Try again.`,
      });
    }
    setTelling(false);
  };
  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border bg-popover p-1 text-popover-foreground shadow-xs",
        className,
      )}
    >
      <ul>
        {jobs.map((job, index) => (
          <Job
            // Jobs never move, and two can say the same.
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            job={job}
            you={look.you}
            disabled={readOnly}
            name={job.by === undefined ? null : nameOf(job.by)}
            face={
              job.by === ROOM_AGENT_KEY ? (
                <AgentFace agent={agent} moves={false} className="size-6" />
              ) : (
                <JobFace person={look.people.find((person) => person.key === job.by)} />
              )
            }
            onSet={(state) => void change({ type: "job", messageId, job: index, state })}
          />
        ))}
      </ul>
      {readOnly ? null : (
        <div className="flex flex-wrap gap-1.5 p-1.5">
          {free.length > 0 && away === null && onTell !== undefined ? (
            <Button size="xs" disabled={telling} onClick={() => void giveRest()}>
              {free.length === jobs.length ? (
                <T>
                  Give <Var>{agent.name}</Var> all of it
                </T>
              ) : (
                <T>
                  Give <Var>{agent.name}</Var> the rest
                </T>
              )}
            </Button>
          ) : null}
          <Button size="xs" variant="ghost" disabled={telling} onClick={() => void set("gone")}>
            {jobs.every((job) => job.done) ? <T>Put it away</T> : <T>Call it off</T>}
          </Button>
        </div>
      )}
    </div>
  );
}

function JobFace({
  person,
}: {
  readonly person: React.ComponentProps<typeof PersonFace> | undefined;
}) {
  return person === undefined ? (
    <span aria-hidden className="size-6 shrink-0 rounded-full border-2 border-dashed" />
  ) : (
    <PersonFace
      name={person.name}
      color={person.color}
      picture={person.picture}
      className="room-pick-face size-6"
    />
  );
}

function Job({
  job,
  you,
  name,
  face,
  disabled,
  onSet,
}: {
  readonly job: RoomJob;
  readonly you: string;
  readonly name: string | null;
  readonly face: React.ReactNode;
  readonly disabled: boolean;
  readonly onSet: (state: "mine" | "open" | "done") => void;
}) {
  const gt = useGT();
  const { text, by, done } = job;
  const canTake = by === undefined || by === you;
  // Nobody else can tick the agent's box for it, so anyone may.
  const canTick = by === you || by === ROOM_AGENT_KEY;
  return (
    <li className="flex items-center gap-1 rounded-xl has-[button:enabled:hover]:bg-accent/60">
      <button
        type="button"
        disabled={disabled || !canTake}
        aria-label={
          name === null
            ? gt`Take: ${{ job: text }}`
            : by === you
              ? gt`Give back: ${{ job: text }}`
              : gt`${{ name }} has: ${{ job: text }}`
        }
        onClick={() => onSet(by === undefined ? "mine" : "open")}
        className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 text-start text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default"
      >
        {face}
        <span
          dir="auto"
          className={cn(
            "min-w-0 flex-1 wrap-anywhere",
            done && "text-muted-foreground line-through",
          )}
        >
          {text}
        </span>
      </button>
      {by === undefined ? null : (
        <Checkbox
          className="me-2"
          checked={done === true}
          aria-label={gt`Done: ${{ job: text }}`}
          disabled={disabled || !canTick}
          onCheckedChange={(checked) => onSet(checked ? "done" : by === you ? "mine" : "open")}
        />
      )}
    </li>
  );
}
