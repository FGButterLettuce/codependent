import type { EnvironmentId, RoomActivity, ThreadId } from "@t3tools/contracts";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useAppForeground } from "../../lib/appState";
import { uuidv4 } from "../../lib/uuid";
import { roomEnvironment, useRoomLive, useRoomLook } from "../../state/room";
import { useAtomCommand } from "../../state/use-atom-command";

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
  const [clientId] = useState(() => uuidv4());
  const [typing, setTyping] = useState(false);
  const visible = useAppForeground();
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
    const timer = setTimeout(() => setTyping(false), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [threadId, text]);

  const shownThreadId = visible ? threadId : null;
  const joined = you !== undefined;
  const reported = useRef("");
  const report = useEffectEvent((activity: RoomActivity) => {
    void setActivity({ environmentId, input: activity });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reports this phone's activity to the server
  useEffect(() => {
    if (!joined) return;
    const activity = {
      clientId,
      threadId: shownThreadId,
      typing: shownThreadId !== null && typing,
    };
    const key = JSON.stringify(activity);
    // `known` turns false when the server forgot this phone, and the report goes out again.
    if (known && reported.current === key) return;
    reported.current = key;
    report(activity);
  }, [joined, known, clientId, shownThreadId, typing]);

  const leave = useEffectEvent((left: EnvironmentId) => {
    void setActivity({ environmentId: left, input: { clientId, threadId: null, typing: false } });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- leaves the thread when this composer closes
  useEffect(() => () => leave(environmentId), [environmentId]);
}
