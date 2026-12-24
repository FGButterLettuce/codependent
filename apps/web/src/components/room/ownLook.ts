import { RoomLook } from "@t3tools/contracts";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const LOOK_KEY = "codependent:own-look";
const ASKED_KEY = "codependent:own-look-asked";
const decode = Schema.decodeUnknownOption(Schema.fromJsonString(RoomLook));

/** Your look, kept here so a computer you join next already knows it. */
export function readOwnLook(): RoomLook | null {
  try {
    return Option.getOrNull(decode(window.localStorage.getItem(LOOK_KEY)));
  } catch {
    return null;
  }
}

export function saveOwnLook(look: RoomLook): void {
  try {
    window.localStorage.setItem(LOOK_KEY, JSON.stringify(look));
  } catch {
    // The computers already joined still keep it.
  }
}

/** True once per browser, so nobody is asked to pick a look twice. */
export function shouldAskForLook(): boolean {
  try {
    if (window.localStorage.getItem(ASKED_KEY) !== null) return false;
    window.localStorage.setItem(ASKED_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
