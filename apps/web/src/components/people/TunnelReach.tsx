import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import {
  type EnvironmentId,
  type FriendTunnelChange,
  FriendTunnelError,
  type FriendTunnelState,
} from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { CheckIcon } from "lucide-react";
import { T, useGT } from "gt-react";
import { useState } from "react";

import { friendTunnelEnvironment } from "~/state/friendTunnel";
import { useAtomCommand } from "~/state/use-atom-command";
import { Button } from "../ui/button";

const isFriendTunnelError = Schema.is(FriendTunnelError);

/** Says what went wrong with the tunnel service in the reader's language. */
export function useTunnelProblem() {
  const gt = useGT();
  return (cause: unknown): string => {
    switch (isFriendTunnelError(cause) ? cause.reason : "failed") {
      case "friends-full":
        return gt`Your group is full. Remove someone to make room.`;
      case "bad-email":
        return gt`That does not look like an email address.`;
      case "not-linked":
        return gt`This computer is signed out. Sign in again.`;
      case "unreachable":
        return gt`Could not reach the server. Check your internet connection.`;
      case "failed":
        return gt`That did not work. Try again.`;
    }
  };
}

export function TunnelReach({
  environmentId,
  tunnel,
}: {
  readonly environmentId: EnvironmentId;
  readonly tunnel: FriendTunnelState;
}) {
  const gt = useGT();
  const change = useAtomCommand(friendTunnelEnvironment.change, { reportFailure: false });
  const explain = useTunnelProblem();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const run = async (key: string, input: FriendTunnelChange) => {
    setBusy(key);
    setProblem(null);
    const result = await change({ environmentId, input });
    setBusy(null);
    if (result._tag === "Success" || isAtomCommandInterrupted(result)) return;
    setProblem(explain(squashAtomCommandFailure(result)));
  };
  const failure =
    problem ?? (tunnel.status === "off" && tunnel.problem ? gt`Sign-in did not finish.` : null);

  return (
    <>
      {tunnel.status === "off" ? (
        <Button
          size="sm"
          disabled={busy !== null}
          onClick={() => void run("link", { type: "link" })}
        >
          {gt`Sign in`}
        </Button>
      ) : null}
      {tunnel.status === "linking" ? (
        <>
          <p className="text-sm text-muted-foreground">
            <T>Sign in there and check that it shows this code.</T>
          </p>
          <p className="font-mono text-lg font-semibold tracking-widest text-foreground">
            {tunnel.checkCode}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              render={<a href={tunnel.url} target="_blank" rel="noreferrer noopener" />}
            >
              <T>Open sign-in page</T>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy !== null}
              onClick={() => void run("unlink", { type: "unlink" })}
            >
              <T>Cancel</T>
            </Button>
          </div>
        </>
      ) : null}
      {tunnel.status === "on" ? (
        <>
          <div className="flex items-center gap-1.5 text-sm text-foreground">
            <CheckIcon className="size-4 shrink-0 text-success-foreground" />
            <span className="min-w-0 flex-1 truncate" data-broadcast-private>
              {tunnel.accountEmail}
            </span>
            <Button
              size="xs"
              variant="ghost"
              disabled={busy !== null}
              onClick={() => void run("unlink", { type: "unlink" })}
            >
              <T>Sign out</T>
            </Button>
          </div>
          {tunnel.friends !== null && tunnel.friends.length > 0 ? (
            <ul className="space-y-1">
              {tunnel.friends.map((friend) => (
                <li key={friend.id} className="flex items-center gap-2 text-sm text-foreground">
                  <span className="shrink-0">{friend.name}</span>
                  <span
                    className="min-w-0 flex-1 truncate text-muted-foreground"
                    data-broadcast-private
                  >
                    {friend.email}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={busy !== null}
                    aria-label={gt`Remove ${{ name: friend.name }}`}
                    onClick={() => void run(friend.id, { type: "removeFriend", id: friend.id })}
                  >
                    <T>Remove</T>
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
          {tunnel.friends !== null && tunnel.maxFriends !== null ? (
            <p className="text-xs text-muted-foreground">
              {gt`${{ count: tunnel.friends.length }} of ${{ max: tunnel.maxFriends }} friends`}
            </p>
          ) : null}
        </>
      ) : null}
      {failure === null ? null : (
        <p className="text-xs text-destructive" role="alert">
          {failure}
        </p>
      )}
    </>
  );
}
