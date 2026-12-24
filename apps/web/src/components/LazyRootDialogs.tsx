import { useAtomValue } from "@effect/atom-react";
import { lazy, Suspense, useEffect } from "react";

import { finishCustomSnooze, useCustomSnoozeRequest } from "./customSnoozeDialogStore";
import { DialogWindow } from "./DialogWindow";
import { peopleDialogAtom } from "./people/peopleDialogStore";
import { roomDialogAtom } from "./room/roomDialogStore";
import { mcpAppDialogRequestAtom } from "./mcp/useInAnotherAppDialogStore";

const LazyCustomSnoozeDialog = lazy(() =>
  import("./CustomSnoozeDialog").then((module) => ({ default: module.CustomSnoozeDialog })),
);
const LazyUseInAnotherAppDialog = lazy(() =>
  import("./mcp/UseInAnotherAppDialog").then((module) => ({
    default: module.UseInAnotherAppDialog,
  })),
);

const LazyPeopleDialog = lazy(() =>
  import("./people/PeopleDialog").then((module) => ({ default: module.PeopleDialog })),
);

const LazyRoomDialog = lazy(() =>
  import("./room/RoomDialog").then((module) => ({ default: module.RoomDialog })),
);

/** Hosted once at the root, so it outlives the menu that opens it. */
export function RoomDialogHost() {
  if (useAtomValue(roomDialogAtom) === null) return null;
  return (
    <Suspense fallback={null}>
      <LazyRoomDialog />
    </Suspense>
  );
}

/** Hosted once at the root, so the sidebar and the welcome page open the same one. */
export function PeopleDialogHost() {
  if (useAtomValue(peopleDialogAtom) === null) return null;
  return (
    <Suspense fallback={null}>
      <LazyPeopleDialog />
    </Suspense>
  );
}

export function CustomSnoozeDialogHost() {
  const request = useCustomSnoozeRequest((state) => state.request);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- resolves any pending snooze request promise with null when the dialog host unmounts
  useEffect(() => () => finishCustomSnooze(null), []);
  if (!request) return null;
  return (
    <DialogWindow onWindowClosed={() => finishCustomSnooze(null)}>
      <Suspense fallback={null}>
        <LazyCustomSnoozeDialog />
      </Suspense>
    </DialogWindow>
  );
}

/** Hosted once at the root, so Cmd-K and Settings can open it from anywhere. */
export function UseInAnotherAppDialogHost() {
  const request = useAtomValue(mcpAppDialogRequestAtom);
  if (request === null) return null;
  return (
    <Suspense fallback={null}>
      <LazyUseInAnotherAppDialog requested={request.environmentId} />
    </Suspense>
  );
}
