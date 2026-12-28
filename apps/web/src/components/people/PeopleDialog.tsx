import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import {
  AuthAccessWriteScope,
  AuthMemberClientScopes,
  type EnvironmentId,
  MEMBER_NAME_MAX_LENGTH,
} from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { msg, T, useGT, useMessages, Var } from "gt-react";
import { type ReactNode, useState } from "react";

import { DESKTOP_DOWNLOAD_URL } from "~/branding";
import { connectPairing } from "~/connection/onboarding";
import { useCopyToClipboard } from "~/hooks/useCopyToClipboard";
import { useEnvironmentSettings, useUpdateEnvironmentSettings } from "~/hooks/useSettings";
import { authEnvironment } from "~/state/auth";
import {
  desktopNetworkAccessStateAtom,
  refreshDesktopNetworkAccessState,
} from "~/state/desktopNetworkAccess";
import { usePrimaryEnvironment } from "~/state/environments";
import { friendTunnelEnvironment, useFriendTunnel } from "~/state/friendTunnel";
import { useEnvironmentQuery } from "~/state/query";
import { useEnvironmentScope } from "~/state/session";
import { useAtomCommand } from "~/state/use-atom-command";
import { parseRemotePairingFields } from "../settings/ConnectionsSettings.logic";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { toastManager } from "../ui/toast";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import {
  inviteMessage,
  type InviteReach,
  resolveInviteReach,
  tunnelInviteMessage,
} from "./inviteReach";
import {
  closePeopleDialog,
  openPeopleDialog,
  peopleDialogAtom,
  reopenPeopleDialogAfterRestart,
} from "./peopleDialogStore";

import { TunnelReach, useTunnelProblem } from "./TunnelReach";

const TAILSCALE_DOWNLOAD_URL = "https://tailscale.com/download";
const TAILSCALE_SHARE_URL = "https://login.tailscale.com/admin/machines";
const TAILSCALE_HTTPS_URL = "https://login.tailscale.com/admin/dns";

export function PeopleDialog() {
  const view = useAtomValue(peopleDialogAtom);
  const primary = usePrimaryEnvironment();
  const gt = useGT();
  if (view === null) return null;
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : closePeopleDialog())}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            <T>People</T>
          </DialogTitle>
          <DialogDescription>
            <T>
              Share threads with people you trust. Everyone sees the same thread live, and you pick
              whose computer it runs on.
            </T>
          </DialogDescription>
          <ToggleGroup
            className="mt-2"
            value={[view]}
            onValueChange={([next]) => {
              if (next === "invite" || next === "join") openPeopleDialog(next);
            }}
          >
            <Toggle value="invite">{gt`Invite someone`}</Toggle>
            <Toggle value="join">{gt`Join someone`}</Toggle>
          </ToggleGroup>
        </DialogHeader>
        {view === "join" ? (
          <JoinSomeone />
        ) : primary === null ? (
          <DialogPanel>
            <p className="text-sm text-muted-foreground">
              <T>Codependent is still starting on this computer. Try again in a moment.</T>
            </p>
          </DialogPanel>
        ) : (
          <InviteSomeone
            environmentId={primary.environmentId}
            directEndpoints={primary.serverConfig?.directEndpoints}
          />
        )}
      </DialogPopup>
    </Dialog>
  );
}

function Step({
  step,
  title,
  children,
}: {
  readonly step: number;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="w-3 shrink-0 text-sm text-muted-foreground tabular-nums">{step}</span>
      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function ExternalLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <a
      className="underline underline-offset-2"
      href={href}
      target="_blank"
      rel="noreferrer noopener"
    >
      {children}
    </a>
  );
}

function InviteSomeone({
  environmentId,
  directEndpoints,
}: {
  readonly environmentId: EnvironmentId;
  readonly directEndpoints: Parameters<typeof resolveInviteReach>[0]["directEndpoints"];
}) {
  const gt = useGT();
  const m = useMessages();
  const canInvite = useEnvironmentScope(environmentId, AuthAccessWriteScope);
  const savedName = useEnvironmentSettings(environmentId, (settings) => settings.hostMemberName);
  const updateSettings = useUpdateEnvironmentSettings(environmentId);
  const desktop = window.desktopBridge;
  const networkAccess = useEnvironmentQuery(
    desktop === undefined ? null : desktopNetworkAccessStateAtom,
    m,
  );
  const reach = resolveInviteReach({
    desktopEndpoints:
      desktop === undefined
        ? null
        : (networkAccess.data?.advertisedEndpoints ??
          (networkAccess.error === null ? undefined : [])),
    sharing: networkAccess.data?.serverExposureState.tailscaleServeEnabled ?? false,
    directEndpoints,
    currentHref: window.location.href,
  });
  const createInvite = useAtomCommand(authEnvironment.createPairingCredential, {
    reportFailure: false,
  });
  const tunnel = useFriendTunnel(environmentId);
  const createTunnelInvite = useAtomCommand(friendTunnelEnvironment.invite, {
    reportFailure: false,
  });
  const explainTunnel = useTunnelProblem();
  const [chosenWay, setChosenWay] = useState<"tunnel" | "tailscale" | null>(null);
  // Someone already set up on Tailscale keeps it until they pick the other way.
  const viaTunnel =
    tunnel !== null &&
    (chosenWay === null
      ? tunnel.status !== "off" || reach.kind !== "ready"
      : chosenWay === "tunnel");
  const canReach = viaTunnel ? tunnel.status === "on" : reach.kind === "ready";
  const [email, setEmail] = useState("");
  const [ownName, setOwnName] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<{
    readonly name: string;
    readonly message: string;
    readonly personal: boolean;
  } | null>(null);

  if (!canInvite) {
    return (
      <DialogPanel>
        <p className="text-sm text-muted-foreground">
          <T>
            Only the person whose computer this is can invite people to it. To share your own, open
            Codependent there.
          </T>
        </p>
      </DialogPanel>
    );
  }

  if (invite !== null) {
    return (
      <InviteReady
        name={invite.name}
        message={invite.message}
        personal={invite.personal}
        onAnother={() => {
          setInvite(null);
          setName("");
          setEmail("");
        }}
      />
    );
  }

  const saveOwnName = () => {
    const next = ownName?.trim();
    if (next === undefined || next === savedName) return;
    updateSettings({ hostMemberName: next });
  };
  const create = async () => {
    const member = name.trim();
    const address = email.trim();
    if (!canReach || member === "" || (viaTunnel && address === "")) return;
    saveOwnName();
    setCreating(true);
    setError(null);
    if (viaTunnel) {
      const result = await createTunnelInvite({
        environmentId,
        input: { name: member, email: address },
      });
      setCreating(false);
      if (result._tag === "Success") {
        setInvite({
          name: member,
          message: tunnelInviteMessage({
            link: result.value.link,
            email: address,
            downloadUrl: DESKTOP_DOWNLOAD_URL,
          }),
          personal: true,
        });
      } else if (!isAtomCommandInterrupted(result)) {
        setError(explainTunnel(squashAtomCommandFailure(result)));
      }
      return;
    }
    if (reach.kind !== "ready") return;
    const result = await createInvite({
      environmentId,
      input: { member, scopes: [...AuthMemberClientScopes] },
    });
    setCreating(false);
    if (result._tag === "Success") {
      setInvite({
        name: member,
        message: inviteMessage({
          link: reach.link(result.value.credential),
          downloadUrl: DESKTOP_DOWNLOAD_URL,
        }),
        personal: false,
      });
      return;
    }
    if (isAtomCommandInterrupted(result)) return;
    const failure = squashAtomCommandFailure(result);
    setError(
      failure instanceof Error
        ? (thrownErrorMessage(failure, m) ?? failure.message)
        : gt`Could not create the invite. Try again.`,
    );
  };

  return (
    <>
      <DialogPanel>
        <ol className="space-y-5">
          <Step step={1} title={gt`Let their computer reach yours`}>
            {viaTunnel ? (
              <TunnelReach environmentId={environmentId} tunnel={tunnel} />
            ) : (
              <Reach reach={reach} onChanged={refreshDesktopNetworkAccessState} />
            )}
            {tunnel === null || tunnel.status === "linking" ? null : (
              <Button
                size="xs"
                variant="ghost"
                className="-ms-2"
                onClick={() => {
                  setError(null);
                  setChosenWay(viaTunnel ? "tailscale" : "tunnel");
                }}
              >
                {viaTunnel ? gt`Use Tailscale instead` : gt`Invite by email instead`}
              </Button>
            )}
          </Step>
          <Step step={2} title={gt`Say who is who`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-muted-foreground">
                <T>Your name</T>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  data-bwignore
                  value={ownName ?? savedName}
                  maxLength={MEMBER_NAME_MAX_LENGTH}
                  placeholder={gt`e.g. Sam`}
                  dir="auto"
                  onChange={(event) => setOwnName(event.target.value)}
                  onBlur={saveOwnName}
                />
              </label>
              <label className="block space-y-1 text-xs text-muted-foreground">
                <T>Their name</T>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  data-bwignore
                  value={name}
                  maxLength={MEMBER_NAME_MAX_LENGTH}
                  placeholder={gt`e.g. Priya`}
                  dir="auto"
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    void create();
                  }}
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              <T>Names show on messages, and the agent sees them too.</T>
            </p>
            {viaTunnel ? (
              <label className="block space-y-1 text-xs text-muted-foreground">
                <T>Their email</T>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  data-bwignore
                  type="email"
                  value={email}
                  maxLength={254}
                  placeholder="priya@example.com"
                  onChange={(event) => setEmail(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    void create();
                  }}
                />
              </label>
            ) : null}
          </Step>
        </ol>
        <Alert variant="warning" size="compact" className="mt-5">
          <AlertDescription>
            <T>
              They will see every thread here and can run commands on this computer as you. Only
              invite people you trust.
            </T>
          </AlertDescription>
        </Alert>
        {error === null ? null : (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
      </DialogPanel>
      <DialogFooter>
        <Button
          disabled={
            creating || !canReach || name.trim() === "" || (viaTunnel && email.trim() === "")
          }
          onClick={() => void create()}
        >
          {creating ? gt`Creating…` : gt`Create invite`}
        </Button>
      </DialogFooter>
    </>
  );
}

function Reach({
  reach,
  onChanged,
}: {
  readonly reach: InviteReach;
  readonly onChanged: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const [turningOn, setTurningOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const desktop = window.desktopBridge;

  if (reach.kind === "loading") {
    return (
      <p className="text-sm text-muted-foreground">
        <T>Looking for Tailscale…</T>
      </p>
    );
  }
  if (reach.kind === "ready") {
    return (
      <>
        <p className="flex items-center gap-1.5 text-sm text-foreground">
          <CheckIcon className="size-4 shrink-0 text-success-foreground" />
          <span className="min-w-0 truncate" data-broadcast-private>
            {gt`Ready at ${{ address: reach.address }}`}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          <T>
            If they use their own Tailscale account, also{" "}
            <Var>
              <ExternalLink href={TAILSCALE_SHARE_URL}>{gt`share this computer`}</ExternalLink>
            </Var>{" "}
            with them there.
          </T>
        </p>
      </>
    );
  }
  if (reach.kind === "tailscale-off" && desktop !== undefined) {
    const turnOn = async () => {
      setTurningOn(true);
      setError(null);
      reopenPeopleDialogAfterRestart();
      try {
        await desktop.setTailscaleServeEnabled({ enabled: true });
        onChanged();
      } catch (cause) {
        setError(
          cause instanceof Error
            ? (thrownErrorMessage(cause, m) ?? cause.message)
            : gt`Tailscale did not accept that.`,
        );
      }
      setTurningOn(false);
    };
    return (
      <>
        <p className="text-sm text-muted-foreground">
          <T>
            Tailscale is running. Turn on sharing so people you invite can open this app.
            Codependent restarts to do it.
          </T>
        </p>
        <Button size="sm" variant="outline" disabled={turningOn} onClick={() => void turnOn()}>
          {turningOn ? gt`Turning on…` : gt`Turn on sharing`}
        </Button>
        {error === null ? null : (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
      </>
    );
  }
  if (reach.kind === "tailscale-blocked") {
    return (
      <>
        <p className="text-sm text-muted-foreground">
          <T>
            Sharing is on, but this computer does not answer on Tailscale yet. The first time can
            take a minute. If it stays like this, check that{" "}
            <Var>
              <ExternalLink href={TAILSCALE_HTTPS_URL}>
                {gt`MagicDNS and HTTPS certificates`}
              </ExternalLink>
            </Var>{" "}
            are on in Tailscale.
          </T>
        </p>
        <Button size="sm" variant="outline" onClick={onChanged}>
          <T>Check again</T>
        </Button>
      </>
    );
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">
        <T>
          Codependent uses Tailscale, a free private network between your computers. Nothing goes on
          the open internet.
        </T>
      </p>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          render={<a href={TAILSCALE_DOWNLOAD_URL} target="_blank" rel="noreferrer noopener" />}
        >
          <T>Get Tailscale</T>
        </Button>
        <Button size="sm" variant="ghost" onClick={onChanged}>
          <T>Check again</T>
        </Button>
      </div>
      {desktop === undefined ? (
        <p className="text-xs text-muted-foreground">
          <T>
            Then restart Codependent with <Var>{<code>--tailscale-serve</code>}</Var>.
          </T>
        </p>
      ) : null}
    </>
  );
}

function InviteReady({
  name,
  message,
  personal,
  onAnother,
}: {
  readonly name: string;
  readonly message: string;
  /** Only the invited account can use it. */
  readonly personal: boolean;
  readonly onAnother: () => void;
}) {
  const gt = useGT();
  const { copyToClipboard, isCopied } = useCopyToClipboard({
    target: {
      target: "invite",
      unavailableMessage: msg("Select the text and copy it yourself."),
      failureMessage: msg("Select the text and copy it yourself."),
    },
  });
  return (
    <>
      <DialogPanel>
        <div className="space-y-3">
          <p className="text-sm text-foreground">{gt`Send this to ${{ name }}:`}</p>
          <Textarea
            readOnly
            rows={personal ? 6 : 10}
            value={message}
            data-broadcast-private
            onFocus={(event) => event.currentTarget.select()}
          />
          {personal ? null : (
            <p className="text-xs text-muted-foreground">
              <T>
                Anyone who has the link before it is used can join, so send it privately. You can
                remove people any time in Settings → Sharing & access.
              </T>
            </p>
          )}
        </div>
      </DialogPanel>
      <DialogFooter>
        <Button variant="ghost" onClick={onAnother}>
          <T>Invite someone else</T>
        </Button>
        <Button onClick={() => copyToClipboard(message)}>
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          {isCopied ? gt`Copied` : gt`Copy invite`}
        </Button>
      </DialogFooter>
    </>
  );
}

function JoinSomeone() {
  const gt = useGT();
  const m = useMessages();
  const connect = useAtomCommand(connectPairing, { reportFailure: false });
  const [link, setLink] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // An invite by email is opened by signing in, which happens in the browser.
  const signInLink = /https?:\/\/\S+\/join#\w+/u.exec(link)?.[0];

  const join = async () => {
    setError(null);
    // People paste the whole message as often as the link in it.
    const pasted = /https?:\/\/\S+\/pair\S*/u.exec(link)?.[0] ?? link;
    let input: ReturnType<typeof parseRemotePairingFields>;
    try {
      input = parseRemotePairingFields({ host: pasted, pairingCode: "" }, m);
    } catch {
      setError(gt`That does not look like an invite link. Copy the whole link they sent you.`);
      return;
    }
    setJoining(true);
    const result = await connect(input);
    setJoining(false);
    if (result._tag === "Success") {
      closePeopleDialog();
      toastManager.add({
        type: "success",
        title: gt`You joined`,
        description: gt`Their threads are in your sidebar now. To let threads run on your computer too, send them an invite back.`,
      });
      return;
    }
    if (isAtomCommandInterrupted(result)) return;
    const failure = squashAtomCommandFailure(result);
    setError(
      failure instanceof Error
        ? (thrownErrorMessage(failure, m) ?? failure.message)
        : gt`Could not join. Check that Tailscale is on, then ask for a new link.`,
    );
  };

  return (
    <>
      <DialogPanel>
        <div className="space-y-3">
          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <T>Paste their invite</T>
            <Textarea
              value={link}
              rows={3}
              placeholder="https://…/pair#token=…"
              data-broadcast-private
              onChange={(event) => setLink(event.target.value)}
            />
          </label>
          <p className="text-xs text-muted-foreground" hidden={signInLink !== undefined}>
            <T>
              Tailscale has to be on, and they need to have shared their computer with you in it.
            </T>{" "}
            <ExternalLink href={TAILSCALE_DOWNLOAD_URL}>
              <T>Get Tailscale</T>
            </ExternalLink>
          </p>
          {error === null ? null : (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </DialogPanel>
      <DialogFooter>
        {signInLink === undefined ? (
          <Button disabled={joining || link.trim() === ""} onClick={() => void join()}>
            {joining ? gt`Joining…` : gt`Join`}
          </Button>
        ) : (
          <Button render={<a href={signInLink} target="_blank" rel="noreferrer noopener" />}>
            <T>Open sign-in page</T>
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
