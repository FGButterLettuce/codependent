import { useAtomValue } from "@effect/atom-react";
import { createFriendTunnelEnvironmentAtoms } from "@t3tools/client-runtime/state/friend-tunnel";
import type { EnvironmentId, FriendTunnelState } from "@t3tools/contracts";
import { AsyncResult, Atom } from "effect/reactivity";

import { connectionAtomRuntime } from "../connection/runtime";

export const friendTunnelEnvironment = createFriendTunnelEnvironmentAtoms(connectionAtomRuntime);

const stateAtom = Atom.family((environmentId: EnvironmentId) =>
  Atom.make((get): FriendTunnelState | null =>
    AsyncResult.getOrElse(
      get(friendTunnelEnvironment.state({ environmentId, input: null })),
      () => null,
    ),
  ).pipe(Atom.withLabel(`friend-tunnel:${environmentId}`)),
);

/** Null while unknown, and where there is no tunnel service to use. */
export function useFriendTunnel(environmentId: EnvironmentId): FriendTunnelState | null {
  const state = useAtomValue(stateAtom(environmentId));
  return state?.status === "unavailable" ? null : state;
}
