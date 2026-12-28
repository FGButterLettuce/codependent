import * as Schema from "effect/Schema";

import { TrimmedNonEmptyString } from "./baseSchemas.ts";
import { MEMBER_NAME_MAX_LENGTH } from "./composerContext.ts";

export const TunnelFriend = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
});
export type TunnelFriend = typeof TunnelFriend.Type;

/** How people without Tailscale reach this computer. */
export const FriendTunnelState = Schema.Union([
  /** This build knows no tunnel service. */
  Schema.Struct({ status: Schema.Literal("unavailable") }),
  Schema.Struct({ status: Schema.Literal("off"), problem: Schema.optionalKey(Schema.String) }),
  /** Waiting for the owner to sign in at `url` and see the same code there. */
  Schema.Struct({
    status: Schema.Literal("linking"),
    url: Schema.String,
    checkCode: Schema.String,
  }),
  Schema.Struct({
    status: Schema.Literal("on"),
    address: Schema.String,
    accountEmail: Schema.String,
    /** Null until the service has answered. */
    friends: Schema.NullOr(Schema.Array(TunnelFriend)),
    maxFriends: Schema.NullOr(Schema.Number),
  }),
]);
export type FriendTunnelState = typeof FriendTunnelState.Type;

export const FriendTunnelChange = Schema.Union([
  Schema.Struct({ type: Schema.Literal("link") }),
  /** Stops a link that is still waiting, or unlinks the computer. */
  Schema.Struct({ type: Schema.Literal("unlink") }),
  Schema.Struct({ type: Schema.Literal("removeFriend"), id: TrimmedNonEmptyString }),
  /** Asks the service who has joined since. */
  Schema.Struct({ type: Schema.Literal("refresh") }),
]);
export type FriendTunnelChange = typeof FriendTunnelChange.Type;

export const FriendTunnelInvite = Schema.Struct({
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(MEMBER_NAME_MAX_LENGTH)),
  email: TrimmedNonEmptyString.check(Schema.isMaxLength(254)),
});
export type FriendTunnelInvite = typeof FriendTunnelInvite.Type;

export class FriendTunnelError extends Schema.TaggedError<FriendTunnelError>()(
  "FriendTunnelError",
  {
    reason: Schema.Literals(["friends-full", "not-linked", "bad-email", "unreachable", "failed"]),
    message: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  },
) {}
