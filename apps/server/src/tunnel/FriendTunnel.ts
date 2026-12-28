import {
  AuthMemberClientScopes,
  type FriendTunnelChange,
  FriendTunnelError,
  type FriendTunnelInvite,
  type FriendTunnelState,
  TunnelFriend,
} from "@t3tools/contracts";
import { FRIEND_TUNNEL_URL } from "@t3tools/shared/forkName";
import { normalizeSecureRelayUrl } from "@t3tools/shared/relayUrl";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Digest from "effect/crypto/Digest";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import type * as HttpMethod from "effect/http/HttpMethod";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as SubscriptionRef from "effect/SubscriptionRef";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import {
  invitedSubject,
  MEMBER_INVITE_TTL,
  memberSubject,
  normalizeMemberName,
} from "../auth/members.ts";
import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as SessionStore from "../auth/SessionStore.ts";
import * as ManagedEndpointRuntime from "../cloud/ManagedEndpointRuntime.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import {
  encodeTunnelLink,
  inviteCodeHash,
  readTunnelLink,
  TUNNEL_LINK_SECRET,
  TunnelLink,
} from "./tunnelLink.ts";

const CLAIM_EVERY = Duration.seconds(2);
/** As long as the service keeps a request open. */
const CLAIM_FOR = Duration.minutes(15);
const REQUEST_TIMEOUT = Duration.seconds(30);

const LinkStarted = Schema.Struct({
  id: Schema.String,
  secret: Schema.String,
  checkCode: Schema.String,
  url: Schema.String,
});
const LinkClaimed = TunnelLink.mapFields(({ service: _service, ...fields }) => fields);
const Pending = Schema.Struct({ pending: Schema.Literal(true) });
const Computer = Schema.Struct({
  accountEmail: Schema.String,
  hostname: Schema.String,
  friends: Schema.Array(TunnelFriend),
  maxFriends: Schema.Number,
});
const InviteMade = Schema.Struct({ url: Schema.String });
const Refused = Schema.Struct({ error: Schema.String });
const decodeRefused = Schema.decodeUnknownOption(Refused);

const REASONS: Readonly<Record<string, FriendTunnelError["reason"]>> = {
  friends_full: "friends-full",
  not_linked: "not-linked",
  bad_request: "bad-email",
};

const failed = (cause: unknown) =>
  new FriendTunnelError({ reason: "failed", message: "That did not work. Try again.", cause });
const unreachable = (cause: unknown) =>
  new FriendTunnelError({
    reason: "unreachable",
    message: "Could not reach the tunnel service. Check your internet connection.",
    cause,
  });

export class FriendTunnel extends Context.Service<
  FriendTunnel,
  {
    readonly state: Stream.Stream<FriendTunnelState>;
    readonly change: (change: FriendTunnelChange) => Effect.Effect<void, FriendTunnelError>;
    /** Makes an invite only one account can use, and returns the link to send. */
    readonly invite: (invite: FriendTunnelInvite) => Effect.Effect<string, FriendTunnelError>;
    /** Opens the tunnel of a computer that was linked before. Called once the server listens. */
    readonly start: (port: number) => Effect.Effect<void>;
  }
>()("t3/tunnel/FriendTunnel") {}

const serviceUrl = Config.String("CODEPENDENT_TUNNEL_URL").pipe(
  Config.withDefault(FRIEND_TUNNEL_URL),
  Config.map(
    (url) =>
      normalizeSecureRelayUrl(url) ??
      // The service running on this machine while it is being worked on.
      (/^http:\/\/localhost:\d+$/u.test(url) ? url : null),
  ),
);

const make = Effect.gen(function* () {
  const service = yield* serviceUrl;
  const secrets = yield* ServerSecretStore.ServerSecretStore;
  const auth = yield* EnvironmentAuth.EnvironmentAuth;
  const sessions = yield* SessionStore.SessionStore;
  const environment = yield* ServerEnvironment.ServerEnvironment;
  const connector = yield* ManagedEndpointRuntime.CloudManagedEndpointRuntime;
  const client = yield* HttpClient.HttpClient;
  const digest = yield* Digest.Digest;
  const scope = yield* Effect.scope;
  const localPort = yield* Deferred.make<number>();
  const waiting = yield* Ref.make<Fiber.Fiber<void> | null>(null);
  const state = yield* SubscriptionRef.make<FriendTunnelState>(
    service === null ? { status: "unavailable" } : { status: "off" },
  );

  const call = Effect.fn("FriendTunnel.call")(function* <A>(
    answer: Schema.ConstraintDecoder<A>,
    method: HttpMethod.HttpMethod,
    path: string,
    input: { readonly token?: string; readonly body?: Readonly<Record<string, unknown>> } = {},
  ): Effect.fn.Return<A, FriendTunnelError> {
    const response = yield* HttpClientRequest.make(method)(`${service}${path}`).pipe(
      input.token === undefined ? (request) => request : HttpClientRequest.bearerToken(input.token),
      input.body === undefined
        ? (request) => request
        : HttpClientRequest.bodyJsonUnsafe(input.body),
      client.execute,
      Effect.timeout(REQUEST_TIMEOUT),
      Effect.mapError(unreachable),
    );
    if (response.status >= 200 && response.status < 300) {
      return yield* HttpClientResponse.schemaBodyJson(answer)(response).pipe(
        Effect.mapError(failed),
      );
    }
    const refused = decodeRefused(yield* response.json.pipe(Effect.orElseSucceed(() => null)));
    const reason = Option.isSome(refused) ? REASONS[refused.value.error] : undefined;
    if (reason !== undefined) {
      return yield* new FriendTunnelError({
        reason,
        message:
          reason === "friends-full"
            ? "Your group is full. Remove someone to make room."
            : reason === "bad-email"
              ? "That does not look like an email address."
              : "This computer is not linked any more. Turn the tunnel on again.",
      });
    }
    return yield* response.status >= 500 ? unreachable(refused) : failed(refused);
  });

  const setOff = (problem?: string) =>
    SubscriptionRef.set(state, { status: "off", ...(problem === undefined ? {} : { problem }) });

  const forget = Effect.gen(function* () {
    yield* connector.applyConfig(null);
    yield* secrets.remove(TUNNEL_LINK_SECRET).pipe(Effect.mapError(failed));
    yield* setOff();
  });

  const linked = readTunnelLink(secrets).pipe(
    Effect.mapError(failed),
    Effect.flatMap(
      Option.match({
        onNone: () =>
          Effect.fail(
            new FriendTunnelError({ reason: "not-linked", message: "Turn the tunnel on first." }),
          ),
        onSome: Effect.succeed,
      }),
    ),
  );

  /** The service is the one that knows who has joined. */
  const refresh = Effect.fn("FriendTunnel.refresh")(function* (link: TunnelLink) {
    const computer = yield* call(Computer, "GET", "/v1/computer", { token: link.token }).pipe(
      Effect.tapError((error) => (error.reason === "not-linked" ? forget : Effect.void)),
    );
    yield* SubscriptionRef.set(state, {
      status: "on",
      address: link.hostname,
      accountEmail: computer.accountEmail,
      friends: computer.friends,
      maxFriends: computer.maxFriends,
    });
  });

  const refreshIfOn = SubscriptionRef.get(state).pipe(
    Effect.flatMap(({ status }) =>
      status === "on" ? linked.pipe(Effect.flatMap(refresh)) : Effect.void,
    ),
    Effect.catch((cause) => Effect.logDebug("Could not read the friends list.", { cause })),
  );

  const open = Effect.fn("FriendTunnel.open")(function* (link: TunnelLink) {
    yield* SubscriptionRef.set(state, {
      status: "on",
      address: link.hostname,
      accountEmail: link.accountEmail,
      friends: null,
      maxFriends: null,
    });
    yield* connector.applyConfig({
      providerKind: "cloudflare_tunnel",
      connectorToken: link.tunnel.connectorToken,
      tunnelId: link.tunnel.id,
    });
  });

  const stopWaiting = Ref.getAndSet(waiting, null).pipe(
    Effect.flatMap((fiber) => (fiber === null ? Effect.void : Fiber.interrupt(fiber))),
  );

  const claim = Effect.fn("FriendTunnel.claim")(function* (request: typeof LinkStarted.Type) {
    const answer = yield* call(
      Schema.Union([LinkClaimed, Pending]),
      "POST",
      `/v1/links/${request.id}/claim`,
      { body: { secret: request.secret } },
    );
    return "pending" in answer ? null : answer;
  });

  const startLink = Effect.gen(function* () {
    yield* stopWaiting;
    const port = yield* Deferred.await(localPort);
    const { label } = yield* environment.getDescriptor;
    const request = yield* call(LinkStarted, "POST", "/v1/links", {
      body: { environmentId: yield* environment.getEnvironmentId, name: label.slice(0, 80), port },
    });
    yield* SubscriptionRef.set(state, {
      status: "linking",
      url: request.url,
      checkCode: request.checkCode,
    });
    const finish = claim(request).pipe(
      // The service or the network can blink while someone signs in.
      Effect.catchIf(
        (error) => error.reason === "unreachable",
        () => Effect.succeed(null),
      ),
      Effect.repeat({
        schedule: Schedule.spaced(CLAIM_EVERY),
        while: (claimed) => claimed === null,
      }),
      Effect.timeoutOption(CLAIM_FOR),
      Effect.flatMap((claimed) =>
        Effect.gen(function* () {
          if (Option.isNone(claimed) || claimed.value === null) {
            return yield* setOff("Nobody signed in, so the link ran out.");
          }
          const link: TunnelLink = { service: service!, ...claimed.value };
          const encoded = yield* encodeTunnelLink(link);
          yield* secrets.set(TUNNEL_LINK_SECRET, new TextEncoder().encode(encoded));
          yield* open(link);
          yield* refresh(link).pipe(Effect.ignore);
        }),
      ),
      Effect.catchCause((cause) =>
        Effect.logWarning("Could not link this computer to the tunnel service.", { cause }).pipe(
          Effect.andThen(setOff("Could not link this computer. Try again.")),
        ),
      ),
    );
    yield* Ref.set(waiting, yield* Effect.forkIn(finish, scope));
  });

  const unlink = Effect.gen(function* () {
    yield* stopWaiting;
    const link = yield* readTunnelLink(secrets).pipe(Effect.mapError(failed));
    if (Option.isSome(link)) {
      yield* call(Schema.Unknown, "DELETE", "/v1/computer", { token: link.value.token }).pipe(
        // Gone there already is what was asked for.
        Effect.catchIf(
          (error) => error.reason === "not-linked",
          () => Effect.void,
        ),
      );
    }
    yield* forget;
  });

  /** The name is who someone is here, so everything under it goes. */
  const signOut = Effect.fn("FriendTunnel.signOut")(function* (name: string) {
    const [links, active] = yield* Effect.all([auth.listPairingLinks(), sessions.listActive()]);
    yield* Effect.forEach(
      links.filter((link) => link.subject === invitedSubject(name)),
      (link) => auth.revokePairingLink(link.id),
      { discard: true },
    );
    yield* Effect.forEach(
      active.filter((session) => session.subject === memberSubject(name)),
      (session) => sessions.revoke(session.sessionId),
      { discard: true },
    );
  }, Effect.mapError(failed));

  const removeFriend = Effect.fn("FriendTunnel.removeFriend")(function* (id: string) {
    const link = yield* linked;
    const { friends } = yield* call(Computer, "GET", "/v1/computer", { token: link.token });
    const friend = friends.find((candidate) => candidate.id === id);
    // Out of this computer first: the list matters less than who can still get in.
    if (friend !== undefined) yield* signOut(friend.name);
    yield* call(Schema.Unknown, "DELETE", `/v1/friends/${encodeURIComponent(id)}`, {
      token: link.token,
    });
    yield* refresh(link);
  });

  return FriendTunnel.of({
    // Only while someone looks: read the list again now, and each time a person comes in.
    state: Stream.merge(
      SubscriptionRef.changes(state),
      Stream.succeed(null).pipe(
        Stream.concat(sessions.streamChanges),
        Stream.debounce("500 millis"),
        Stream.mapEffect(() => refreshIfOn),
        Stream.drain,
      ),
      { haltStrategy: "left" },
    ),
    change: Effect.fn("FriendTunnel.change")(function* (change) {
      if (service === null) return;
      switch (change.type) {
        case "link":
          return yield* startLink;
        case "unlink":
          return yield* unlink;
        case "removeFriend":
          return yield* removeFriend(change.id);
      }
    }),
    invite: Effect.fn("FriendTunnel.invite")(function* ({ name, email }) {
      const link = yield* linked;
      const member = normalizeMemberName(name);
      const issued = yield* auth
        .createPairingLink({
          scopes: AuthMemberClientScopes,
          subject: invitedSubject(member),
          label: member,
          ttl: MEMBER_INVITE_TTL,
        })
        .pipe(Effect.mapError(failed));
      const { url } = yield* inviteCodeHash(issued.credential).pipe(
        Effect.provideService(Digest.Digest, digest),
        Effect.flatMap((codeHash) =>
          call(InviteMade, "POST", "/v1/invites", {
            token: link.token,
            body: { codeHash, email, name: member },
          }),
        ),
        Effect.tapError(() => auth.revokePairingLink(issued.id).pipe(Effect.ignore)),
        // A full group is more than the list on screen may show.
        Effect.tapError(() => refreshIfOn),
      );
      return `${url}#${issued.credential}`;
    }),
    start: Effect.fn("FriendTunnel.start")(
      function* (port) {
        yield* Deferred.succeed(localPort, port);
        if (service === null) return;
        const link = yield* readTunnelLink(secrets);
        // A link from another service, such as a test one, is not this one's to open.
        if (Option.isNone(link) || link.value.service !== service) return;
        yield* open(link.value);
        yield* call(Schema.Unknown, "PUT", "/v1/computer", {
          token: link.value.token,
          body: { port },
        }).pipe(Effect.andThen(refresh(link.value)));
      },
      Effect.catchCause((cause) =>
        Effect.logWarning("Could not check this computer with the tunnel service.", { cause }),
      ),
    ),
  });
});

export const layer = Layer.effect(FriendTunnel, make);
