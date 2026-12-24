import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";
import { useEffect, useState } from "react";

import { environmentThreadDetails } from "~/state/threads";
import {
  type AgentReaction,
  isBusyReaction,
  threadReaction,
} from "@t3tools/client-runtime/room/agent-reaction";

const DONE_MS = 5_000;
const NO_THREAD = Atom.make(null).pipe(Atom.withLabel("room:no-thread"));

/**
 * Looks pleased for a moment when the work ends, then settles into `reaction`. `endedAt` is for a
 * face that first appears once the work has ended.
 */
export function useFinishing(reaction: AgentReaction, endedAt?: string): AgentReaction {
  const busy = isBusyReaction(reaction);
  const [wasBusy, setWasBusy] = useState(busy);
  const [finishing, setFinishing] = useState(
    () => endedAt !== undefined && Date.now() - Date.parse(endedAt) < DONE_MS,
  );
  if (busy !== wasBusy) {
    setWasBusy(busy);
    setFinishing(!busy);
  }
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the pleased look ends by itself
  useEffect(() => {
    if (!finishing) return;
    const timer = window.setTimeout(() => setFinishing(false), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [finishing]);
  return finishing && reaction !== "error" && reaction !== "surprised" ? "done" : reaction;
}

/** What the agent of a thread is doing, or how the last message there sits with it. */
export function useAgentReaction(
  environmentId: EnvironmentId,
  threadId: ThreadId | null,
): AgentReaction {
  const reaction = useAtomValue(
    threadId === null
      ? NO_THREAD
      : environmentThreadDetails.threadAtom(scopeThreadRef(environmentId, threadId)),
    (detail) => (detail === null ? "rest" : threadReaction(detail.projection)),
  );
  return useFinishing(reaction);
}
