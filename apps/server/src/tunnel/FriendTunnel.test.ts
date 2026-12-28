import * as NodePlatformCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import { signRelayJwt } from "@t3tools/shared/relayJwt";
import * as Clock from "effect/Clock";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import * as Jwk from "effect/jose/Jwk";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as SessionStore from "../auth/SessionStore.ts";
import * as ManagedEndpointRuntime from "../cloud/ManagedEndpointRuntime.ts";
import * as ServerConfig from "../config.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as SqlitePersistence from "../persistence/Sqlite.ts";
import * as ManagedPolicy from "../policy/ManagedPolicy.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as FriendTunnel from "./FriendTunnel.ts";

const SERVICE = "https://tunnels.example.com";
const COMPUTER = "computer-1";
const PRIYA = { id: "friend-1", name: "Priya", email: "priya@example.com" };

const setUp = Effect.gen(function* () {
  const keys = yield* Jwk.generateKeyPair({ algorithm: "EdDSA" });
  const signingKey = yield* Jwk.importPrivate(keys.privateKey, "EdDSA");
  const invites: Array<{ readonly codeHash: string }> = [];
  const removed: Array<string> = [];
  const answers: Record<string, (body: unknown) => unknown> = {
    "POST /v1/links": () => ({ id: "l", secret: "s", checkCode: "BCDFGH", url: `${SERVICE}/link` }),
    "POST /v1/links/l/claim": () => ({
      computerId: COMPUTER,
      token: "token",
      hostname: "sam.example.com",
      accountEmail: "sam@example.com",
      ticketKey: keys.publicKey,
      tunnel: { id: "t", connectorToken: "c" },
    }),
    "GET /v1/computer": () => ({
      accountEmail: "sam@example.com",
      hostname: "sam.example.com",
      friends: removed.length === 0 ? [PRIYA] : [],
      maxFriends: 3,
    }),
    "POST /v1/invites": (body) => {
      invites.push(body as { readonly codeHash: string });
      return { url: `${SERVICE}/join` };
    },
    "DELETE /v1/friends/friend-1": () => {
      removed.push(PRIYA.id);
      return { ok: true };
    },
  };
  const layerHttp = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request, url) =>
      Effect.sync(() => {
        const body =
          request.body._tag === "Uint8Array"
            ? JSON.parse(new TextDecoder().decode(request.body.body))
            : null;
        const answer = answers[`${request.method} ${url.pathname}`]!(body);
        return HttpClientResponse.fromWeb(request, Response.json(answer));
      }),
    ),
  );
  const layerConnector = Layer.succeed(
    ManagedEndpointRuntime.CloudManagedEndpointRuntime,
    ManagedEndpointRuntime.CloudManagedEndpointRuntime.of({
      applyConfig: () => Effect.succeed({ status: "disabled" }),
      inspectConnector: Effect.succeed(null),
      readinessChanged: Stream.empty,
      recoveryRequests: Stream.empty,
      requestRecovery: () => Effect.void,
      restartConnector: () => Effect.succeed(false),
      tunnelConnected: Stream.empty,
      withLinkStateLock: (effect) => effect,
    }),
  );
  const layer = FriendTunnel.layer.pipe(
    Layer.provideMerge(EnvironmentAuth.layer),
    Layer.provide(ManagedPolicy.layerTest()),
    Layer.provideMerge(SqlitePersistence.layerMemory),
    Layer.provide(ServerEnvironment.layer),
    Layer.provide(ServerSettings.layerTest()),
    Layer.provideMerge(ServerSecretStore.layer),
    Layer.provide(Layer.mergeAll(layerHttp, layerConnector)),
    Layer.provide(ServerConfig.layerTest(process.cwd(), { prefix: "friend-tunnel-test-" })),
    Layer.provide(
      ConfigProvider.layer(ConfigProvider.fromUnknown({ CODEPENDENT_TUNNEL_URL: SERVICE })),
    ),
  );
  const ticket = Effect.fn("test.ticket")(function* (code: string, audience = COMPUTER) {
    const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
    return yield* signRelayJwt({
      privateKey: signingKey,
      typ: "codependent-ticket+jwt",
      payload: { iss: SERVICE, aud: audience, sub: "user", code, iat: now, exp: now + 300 },
    });
  });
  return { layer, ticket, invites };
});

it.effect("lets in only the account an invite was sent to, and nobody once they are removed", () =>
  Effect.gen(function* () {
    const { layer, ticket, invites } = yield* setUp;
    yield* Effect.gen(function* () {
      const tunnel = yield* FriendTunnel.FriendTunnel;
      const auth = yield* EnvironmentAuth.EnvironmentAuth;
      const sessions = yield* SessionStore.SessionStore;
      const enter = (credential: string) =>
        auth.createBrowserSession(credential, { deviceType: "desktop" });
      yield* tunnel.start(3883);
      yield* tunnel.change({ type: "link" });
      const on = yield* tunnel.state.pipe(
        Stream.filter((state) => state.status === "on" && state.friends !== null),
        Stream.runHead,
      );
      expect(Option.getOrThrow(on)).toMatchObject({ address: "sam.example.com", maxFriends: 3 });

      const link = yield* tunnel.invite({ name: "Priya", email: "priya@example.com" });
      const code = new URL(link).hash.slice(1);
      const { codeHash } = invites[0]!;
      expect(JSON.stringify(invites)).not.toContain(code);

      // The link on its own, a ticket for another invite, and one for another computer.
      yield* Effect.flip(enter(code));
      yield* Effect.flip(enter(`${code}~${yield* ticket("another")}`));
      yield* Effect.flip(enter(`${code}~${yield* ticket(codeHash, "computer-2")}`));
      yield* Effect.flip(enter(`${code}~nonsense`));

      // None of that spent the invite.
      yield* enter(`${code}~${yield* ticket(codeHash)}`);
      yield* Effect.flip(enter(`${code}~${yield* ticket(codeHash)}`));
      const subjects = sessions
        .listActive()
        .pipe(Effect.map((active) => active.map((session) => session.subject)));
      expect(yield* subjects).toEqual(["codependent-member:Priya"]);

      yield* tunnel.change({ type: "removeFriend", id: PRIYA.id });
      expect(yield* subjects).toEqual([]);
    }).pipe(Effect.provide(layer));
  }).pipe(Effect.provide(Layer.mergeAll(NodeServices.layer, NodePlatformCrypto.layer))),
);
