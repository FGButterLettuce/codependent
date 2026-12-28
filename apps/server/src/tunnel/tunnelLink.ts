import { verifyRelayJwt } from "@t3tools/shared/relayJwt";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as Jwk from "effect/jose/Jwk";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import type * as ServerSecretStore from "../auth/ServerSecretStore.ts";

export const TUNNEL_LINK_SECRET = "friend-tunnel-link";
const TICKET_TYPE = "codependent-ticket+jwt";
const TICKET_SEPARATOR = "~";

/** What the tunnel service gave this computer when its owner linked it. */
export const TunnelLink = Schema.Struct({
  service: Schema.String,
  computerId: Schema.String,
  token: Schema.String,
  hostname: Schema.String,
  accountEmail: Schema.String,
  ticketKey: Schema.Struct({
    kty: Schema.Literal("OKP"),
    crv: Schema.Literal("Ed25519"),
    x: Schema.String,
  }),
  tunnel: Schema.Struct({ id: Schema.String, connectorToken: Schema.String }),
});
export type TunnelLink = typeof TunnelLink.Type;

const TunnelLinkJson = Schema.fromJsonString(TunnelLink);
const decodeTunnelLink = Schema.decodeUnknownOption(TunnelLinkJson);
export const encodeTunnelLink = Schema.encodeEffect(TunnelLinkJson);

export const readTunnelLink = (secrets: ServerSecretStore.ServerSecretStore["Service"]) =>
  secrets
    .get(TUNNEL_LINK_SECRET)
    .pipe(
      Effect.map((stored) =>
        Option.flatMap(stored, (bytes) => decodeTunnelLink(new TextDecoder().decode(bytes))),
      ),
    );

/** The service and this computer name an invite by this, so the code itself stays between friends. */
export const inviteCodeHash = Effect.fn("tunnelLink.inviteCodeHash")(function* (code: string) {
  const digest = yield* Digest.Digest;
  return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(code));
});

const TicketClaims = Schema.Struct({ code: Schema.String });

/**
 * Someone the tunnel service sent here arrives with `CODE~TICKET`. The ticket shows that they are
 * signed in to the invited account. Returns the code once that holds, and null when it does not.
 */
export const redeemTicket = Effect.fn("tunnelLink.redeemTicket")(function* (
  secrets: ServerSecretStore.ServerSecretStore["Service"],
  credential: string,
) {
  const separator = credential.indexOf(TICKET_SEPARATOR);
  const code = credential.slice(0, separator);
  const link = yield* readTunnelLink(secrets);
  if (Option.isNone(link)) return null;
  const { computerId, service, ticketKey } = link.value;
  const claims = yield* verifyRelayJwt(TicketClaims, {
    publicKey: yield* Jwk.importPublic(ticketKey, "EdDSA"),
    token: credential.slice(separator + 1),
    typ: TICKET_TYPE,
    issuer: service,
    audience: computerId,
  });
  return claims.code === (yield* inviteCodeHash(code)) ? code : null;
});

export const hasTicket = (credential: string): boolean => credential.includes(TICKET_SEPARATOR);
