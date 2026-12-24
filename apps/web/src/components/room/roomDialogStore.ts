import type { EnvironmentId } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";

import { appAtomRegistry } from "~/rpc/atomRegistry";

export type RoomDialogView = "you" | "agent" | "wallpaper";

export const roomDialogAtom = Atom.make<{
  readonly environmentId: EnvironmentId;
  readonly view: RoomDialogView;
} | null>(null).pipe(Atom.keepAlive, Atom.withLabel("room:dialog"));

export function openRoomDialog(environmentId: EnvironmentId, view: RoomDialogView): void {
  appAtomRegistry.set(roomDialogAtom, { environmentId, view });
}

export function closeRoomDialog(): void {
  appAtomRegistry.set(roomDialogAtom, null);
}
