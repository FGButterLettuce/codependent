import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, RoomChange } from "@t3tools/contracts";
import { useGT } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import { roomEnvironment } from "../../state/room";
import { useAtomCommand } from "../../state/use-atom-command";

/** Changes the room and says so when that fails. Resolves to whether it worked. */
export function useRoomChange(environmentId: EnvironmentId) {
  const change = useAtomCommand(roomEnvironment.change, { reportFailure: false });
  const gt = useGT();
  return async (input: RoomChange): Promise<boolean> => {
    const result = await change({ environmentId, input });
    if (result._tag === "Success") return true;
    if (!isAtomCommandInterrupted(result)) {
      const failure = squashAtomCommandFailure(result);
      Dialog.alert(
        gt`That did not go through`,
        failure instanceof Error ? failure.message : gt`Try again.`,
      );
    }
    return false;
  };
}
