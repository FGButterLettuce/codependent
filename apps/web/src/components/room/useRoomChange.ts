import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, RoomChange } from "@t3tools/contracts";
import { useGT } from "gt-react";

import { roomEnvironment } from "~/state/room";
import { useAtomCommand } from "~/state/use-atom-command";
import { toastManager } from "../ui/toast";

/** Changes the room and says so when that fails. Resolves to whether it worked. */
export function useRoomChange(environmentId: EnvironmentId) {
  const change = useAtomCommand(roomEnvironment.change, { reportFailure: false });
  const gt = useGT();
  return async (input: RoomChange): Promise<boolean> => {
    const result = await change({ environmentId, input });
    if (result._tag === "Success") return true;
    if (!isAtomCommandInterrupted(result)) {
      const failure = squashAtomCommandFailure(result);
      toastManager.add({
        type: "error",
        title: gt`That did not go through`,
        description: failure instanceof Error ? failure.message : gt`Try again.`,
      });
    }
    return false;
  };
}
