import { type RoomEvent, WS_METHODS } from "@t3tools/contracts";
import * as Stream from "effect/Stream";
import type { Atom } from "effect/reactivity";

import type { EnvironmentRegistry } from "../connection/registry.ts";
import { subscribe } from "../rpc/client.ts";
import { createEnvironmentRpcCommand, createEnvironmentSubscriptionAtomFamily } from "./runtime.ts";

type EventOf<T extends RoomEvent["type"]> = Extract<RoomEvent, { readonly type: T }>;

export interface RoomState {
  readonly look: EventOf<"look"> | null;
  readonly live: EventOf<"live"> | null;
  /** Votes and asks. Null while unknown, and always from a computer that does not have them. */
  readonly board: EventOf<"board"> | null;
  /** The last entrance or exit of the agent. A new object each time, so the same one can repeat. */
  readonly scene: EventOf<"scene"> | null;
}

export const EMPTY_ROOM_STATE: RoomState = { look: null, live: null, board: null, scene: null };

export const applyRoomEvent = (state: RoomState, event: RoomEvent): RoomState => ({
  ...state,
  [event.type]: event,
});

export function createRoomEnvironmentAtoms<R, ER>(
  runtime: Atom.AtomRuntime<EnvironmentRegistry | R, ER>,
) {
  return {
    state: createEnvironmentSubscriptionAtomFamily(runtime, {
      label: "environment-data:room",
      subscribe: (_input: null) =>
        subscribe(WS_METHODS.subscribeRoom, { board: true }).pipe(
          Stream.mapAccum(
            () => EMPTY_ROOM_STATE,
            (state, event) => {
              const next = applyRoomEvent(state, event);
              return [next, [next]] as const;
            },
          ),
        ),
    }),
    change: createEnvironmentRpcCommand(runtime, {
      label: "environment-data:room:change",
      tag: WS_METHODS.roomChange,
    }),
    setActivity: createEnvironmentRpcCommand(runtime, {
      label: "environment-data:room:activity",
      tag: WS_METHODS.roomSetActivity,
    }),
  };
}
