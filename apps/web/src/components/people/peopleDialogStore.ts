import { Atom } from "effect/reactivity";

import { appAtomRegistry } from "~/rpc/atomRegistry";

export type PeopleDialogView = "invite" | "join";

const REOPEN_KEY = "codependent:reopen-people";
const REOPEN_WITHIN_MS = 2 * 60_000;

/** Turning on sharing restarts the app. This brings the person back to where they were. */
export function reopenPeopleDialogAfterRestart(): void {
  try {
    window.localStorage.setItem(REOPEN_KEY, String(Date.now()));
  } catch {
    // Without storage they open it again themselves.
  }
}

function viewAfterRestart(): PeopleDialogView | null {
  try {
    const askedAt = Number(window.localStorage.getItem(REOPEN_KEY));
    window.localStorage.removeItem(REOPEN_KEY);
    return Date.now() - askedAt < REOPEN_WITHIN_MS ? "invite" : null;
  } catch {
    return null;
  }
}

const initialView = viewAfterRestart();

/** They were partway through the Tailscale way, so the dialog has to return to it. */
export const cameBackFromTailscaleRestart = initialView !== null;

export const peopleDialogAtom = Atom.make<PeopleDialogView | null>(initialView).pipe(
  Atom.keepAlive,
  Atom.withLabel("people:dialog"),
);

export function openPeopleDialog(view: PeopleDialogView): void {
  appAtomRegistry.set(peopleDialogAtom, view);
}

export function closePeopleDialog(): void {
  appAtomRegistry.set(peopleDialogAtom, null);
}
