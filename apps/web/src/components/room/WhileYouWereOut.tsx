import type { EnvironmentId, MessageId, ThreadId } from "@t3tools/contracts";
import { part as gtPart, plural, useGT } from "gt-react";
import { ArrowUpRightIcon, XIcon } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";

import { useRoomLook, useThreadAgent } from "~/state/room";
import type { TimelineEntry } from "../../session-logic";
import type { TurnDiffSummary } from "../../types";
import { Button } from "../ui/button";
import { AgentFace, PersonFace } from "./Face";
import { missedBetween, readLastSeen, writeLastSeen } from "./whileOut";

const VOICES_MAX = 4;

const timeOut = (threadKey: string) => {
  const since = readLastSeen(threadKey);
  return since === null ? null : { since, until: Date.now() };
};

/** At the top of a thread someone comes back to: who said what, each a way to where it starts. */
export function WhileYouWereOut({
  environmentId,
  threadId,
  threadKey,
  entries,
  changes,
  onOpenChanges,
  onReveal,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly threadKey: string;
  readonly entries: ReadonlyArray<TimelineEntry>;
  readonly changes: ReadonlyArray<TurnDiffSummary>;
  readonly onOpenChanges: (() => void) | undefined;
  readonly onReveal: (messageId: MessageId) => void;
}) {
  const look = useRoomLook(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const [out, setOut] = useState(() => timeOut(threadKey));
  const gt = useGT();
  const missed =
    out === null || look === null
      ? null
      : missedBetween({ entries, changes, you: look.you, ...out });
  const comeBack = useEffectEvent(() => {
    const latest = timeOut(threadKey);
    // Whatever is still showing was not dealt with yet, so it stays part of the count.
    setOut(
      missed !== null && out !== null && latest !== null
        ? { since: out.since, until: latest.until }
        : latest,
    );
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- follows the window being hidden and shown
  useEffect(() => {
    const leave = () => writeLastSeen(threadKey, Date.now());
    const turn = () => (document.visibilityState === "hidden" ? leave() : comeBack());
    document.addEventListener("visibilitychange", turn);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", turn);
      window.removeEventListener("pagehide", leave);
      if (document.visibilityState === "visible") leave();
    };
  }, [threadKey]);
  if (missed === null || look === null || agent === null) return null;
  const dismiss = () => setOut(null);
  const { count, files } = missed;
  return (
    <section
      aria-label={gt`While you were out`}
      className="room-out absolute inset-x-0 z-20 mx-auto w-[min(22rem,calc(100%-2rem))] rounded-2xl border bg-popover p-1.5 text-popover-foreground"
    >
      <div className="flex items-center justify-between gap-2 ps-2">
        <p className="text-sm font-semibold">
          {gt`${plural(
            { count },
            {
              one: gtPart`${{ count }} new since you left`,
              other: gtPart`${{ count }} new since you left`,
            },
          )}`}
        </p>
        <Button size="icon-xs" variant="ghost" aria-label={gt`Close`} onClick={dismiss}>
          <XIcon />
        </Button>
      </div>
      {missed.voices.slice(0, VOICES_MAX).map((voice) => {
        const person = look.people.find((candidate) => candidate.key === voice.person);
        const name = voice.person === null ? agent.name : (person?.name ?? "");
        return (
          <button
            key={voice.person ?? "agent"}
            type="button"
            className="room-out-row"
            onClick={() => {
              onReveal(voice.firstMessageId);
              dismiss();
            }}
          >
            {voice.person === null ? (
              <AgentFace agent={agent} moves={false} className="size-7" />
            ) : (
              <PersonFace
                name={name}
                color={person?.color}
                picture={person?.picture}
                className="size-7"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold" dir="auto">
                {name}
                {voice.count > 1 ? (
                  <span className="font-normal text-muted-foreground"> · {voice.count}</span>
                ) : null}
              </span>
              <span className="block truncate text-sm" dir="auto">
                {voice.text === "" ? gt`Sent a file` : voice.text}
              </span>
            </span>
            <ArrowUpRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </button>
        );
      })}
      {files > 0 && onOpenChanges !== undefined ? (
        <button
          type="button"
          className="room-out-row"
          onClick={() => {
            onOpenChanges();
            dismiss();
          }}
        >
          <span className="min-w-0 flex-1 text-sm font-medium">
            {gt`${plural(
              { count: files },
              {
                one: gtPart`${{ files }} file changed`,
                other: gtPart`${{ files }} files changed`,
              },
            )}`}
          </span>
          <ArrowUpRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : null}
    </section>
  );
}
