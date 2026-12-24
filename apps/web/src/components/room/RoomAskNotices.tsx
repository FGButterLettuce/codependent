import { useNavigate } from "@tanstack/react-router";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { useEffect, useEffectEvent } from "react";

import { getClientSettings } from "~/hooks/useSettings";
import { useThreadShell } from "~/state/entities";
import { useConnectedEnvironmentIds } from "~/state/environments";
import { useRoomBoard, useRoomLook } from "~/state/room";
import {
  hasDesktopNotifications,
  hasNotificationSound,
  playNotificationSound,
} from "~/threadNotifications";
import { toastManager } from "../ui/toast";

const looks = new EventTarget();

/** Runs when someone takes a look at what they were asked to check in a thread they have open. */
export function useTakeALook(threadId: ThreadId | null, onLook: () => void) {
  const look = useEffectEvent(onLook);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens to the notice, which lives outside the chat
  useEffect(() => {
    if (threadId === null) return;
    const listener = () => look();
    looks.addEventListener(threadId, listener);
    return () => looks.removeEventListener(threadId, listener);
  }, [threadId]);
}

/** Tells this person when someone asks them to check something, wherever in the app they are. */
export function RoomAskNotices() {
  return useConnectedEnvironmentIds().map((environmentId) => (
    <AskNotices key={environmentId} environmentId={environmentId} />
  ));
}

function AskNotices({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const asks = useRoomBoard(environmentId)?.asks ?? [];
  const look = useRoomLook(environmentId);
  return asks.map((ask) => {
    const from = look?.people.find((person) => person.key === ask.from);
    return ask.to === look?.you && from !== undefined ? (
      <AskNotice
        key={ask.requestId}
        environmentId={environmentId}
        threadId={ask.threadId}
        name={from.name}
      />
    ) : null;
  });
}

function AskNotice({
  environmentId,
  threadId,
  name,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly name: string;
}) {
  // Someone else may have answered, or the agent gave up on it.
  const waiting =
    useThreadShell(scopeThreadRef(environmentId, threadId))?.hasPendingApprovals === true;
  const navigate = useNavigate();
  const gt = useGT();
  const show = useEffectEvent(() => {
    const title = gt`${{ name }} wants you to check something`;
    const open = () => {
      void navigate({ to: "/$environmentId/$threadId", params: { environmentId, threadId } });
      looks.dispatchEvent(new Event(threadId));
    };
    const { notificationMode } = getClientSettings();
    if (hasNotificationSound(notificationMode)) {
      void playNotificationSound("input", () =>
        hasNotificationSound(getClientSettings().notificationMode),
      );
    }
    if (
      hasDesktopNotifications(notificationMode) &&
      !document.hasFocus() &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      try {
        const notification = new Notification(title, { silent: true });
        notification.addEventListener("click", () => {
          notification.close();
          window.focus();
          void window.desktopBridge?.revealWindow().catch(() => undefined);
          open();
        });
      } catch {
        // Some browsers expose Notification but reject desktop presentation.
      }
    }
    return toastManager.add({
      type: "warning",
      title,
      data: { hideCopyButton: true },
      actionProps: { children: gt`Take a look`, onClick: open },
    });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- raises a notice, which lives outside React
  useEffect(() => {
    if (!waiting) return;
    const toast = show();
    return () => toastManager.close(toast);
  }, [waiting]);
  return null;
}
