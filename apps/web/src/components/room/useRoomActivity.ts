import type { EnvironmentId, RoomActivity, ThreadId } from "@t3tools/contracts";
import { useEffect, useRef, useState } from "react";

import { useStableCallback } from "~/hooks/useStableCallback";
import { randomUUID } from "~/lib/utils";
import { roomEnvironment, useRoomLive, useRoomLook } from "~/state/room";
import { useAtomCommand } from "~/state/use-atom-command";

const TYPING_PAUSE_MS = 4_000;

/** Tells the others which thread is open here and whether something is being typed. */
export function useRoomActivity(input: {
  readonly environmentId: EnvironmentId;
  /** Null for a thread that has not started. */
  readonly threadId: ThreadId | null;
  readonly text: string;
}): void {
  const { environmentId, threadId, text } = input;
  const setActivity = useAtomCommand(roomEnvironment.setActivity, {
    reportFailure: false,
    reportDefect: false,
  });
  const send = useStableCallback((activity: RoomActivity) => {
    void setActivity({ environmentId, input: activity });
  });
  const [clientId] = useState(() => randomUUID());
  const [typing, setTyping] = useState(false);
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const you = live?.online.find((presence) => presence.key === look?.you);
  // A dropped connection takes this with it, so it is sent again when the room comes back.
  const known = you !== undefined && (threadId === null || you.viewing.includes(threadId));

  const previous = useRef({ threadId, text });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- typing ends by itself a few seconds after the last change
  useEffect(() => {
    const before = previous.current;
    previous.current = { threadId, text };
    // Opening a thread that holds a draft is not typing.
    if (before.threadId !== threadId || before.text === text || text.trim() === "") {
      setTyping(false);
      return;
    }
    setTyping(true);
    const timer = window.setTimeout(() => setTyping(false), TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [threadId, text]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- subscribes to the page being hidden or shown
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const shownThreadId = visible ? threadId : null;
  const joined = you !== undefined;
  const reported = useRef("");
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reports this tab's activity to the server
  useEffect(() => {
    if (!joined) return;
    const activity = {
      clientId,
      threadId: shownThreadId,
      typing: shownThreadId !== null && typing,
    };
    const report = JSON.stringify(activity);
    // `known` turns false when the server forgot this tab, and the report goes out again.
    if (known && reported.current === report) return;
    reported.current = report;
    send(activity);
  }, [joined, known, clientId, shownThreadId, typing, send]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- leaves the thread when this composer closes
  useEffect(() => () => send({ clientId, threadId: null, typing: false }), [clientId, send]);
}
