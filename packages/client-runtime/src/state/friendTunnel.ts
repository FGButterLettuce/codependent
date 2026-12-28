import { WS_METHODS } from "@t3tools/contracts";
import type { Atom } from "effect/reactivity";

import type { EnvironmentRegistry } from "../connection/registry.ts";
import { subscribe } from "../rpc/client.ts";
import { createEnvironmentRpcCommand, createEnvironmentSubscriptionAtomFamily } from "./runtime.ts";

export function createFriendTunnelEnvironmentAtoms<R, ER>(
  runtime: Atom.AtomRuntime<EnvironmentRegistry | R, ER>,
) {
  return {
    state: createEnvironmentSubscriptionAtomFamily(runtime, {
      label: "environment-data:friend-tunnel",
      subscribe: (_input: null) => subscribe(WS_METHODS.subscribeFriendTunnel, {}),
    }),
    change: createEnvironmentRpcCommand(runtime, {
      label: "environment-data:friend-tunnel:change",
      tag: WS_METHODS.friendTunnelChange,
    }),
    invite: createEnvironmentRpcCommand(runtime, {
      label: "environment-data:friend-tunnel:invite",
      tag: WS_METHODS.friendTunnelInvite,
    }),
  };
}
