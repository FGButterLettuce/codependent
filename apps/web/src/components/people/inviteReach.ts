import type { AdvertisedEndpoint, ServerDirectEndpoint } from "@t3tools/contracts";

import { resolveCurrentOriginPairingUrl } from "../settings/ConnectionsSettings.logic";
import { resolveDesktopPairingUrl } from "../settings/pairingUrls";

/** Whether other people's computers can reach this one, and what is missing when they cannot. */
export type InviteReach =
  | { readonly kind: "ready"; readonly address: string; readonly link: (code: string) => string }
  /** Tailscale runs here, and Codependent is not shared on it yet. */
  | { readonly kind: "tailscale-off" }
  /** Sharing is on, and the address does not answer. */
  | { readonly kind: "tailscale-blocked" }
  | { readonly kind: "no-tailscale" }
  | { readonly kind: "loading" };

const ready = (httpBaseUrl: string): InviteReach => ({
  kind: "ready",
  address: new URL(httpBaseUrl).host,
  link: (code) => resolveDesktopPairingUrl(httpBaseUrl, code),
});

export function resolveInviteReach(input: {
  /** Null outside the desktop app; undefined while it is still looking. */
  readonly desktopEndpoints: ReadonlyArray<AdvertisedEndpoint> | null | undefined;
  readonly sharing: boolean;
  readonly directEndpoints: ReadonlyArray<ServerDirectEndpoint> | undefined;
  readonly currentHref: string;
}): InviteReach {
  // Tailscale's HTTPS name is the one address that works from another network.
  const served = input.desktopEndpoints?.find((endpoint) =>
    endpoint.id.startsWith("tailscale-magicdns:"),
  );
  if (served?.status === "available") return ready(served.httpBaseUrl);
  const direct = input.directEndpoints?.find((endpoint) => endpoint.kind === "tailnet");
  if (direct) return ready(direct.httpBaseUrl);
  if (input.desktopEndpoints === undefined) return { kind: "loading" };
  if (served) return { kind: input.sharing ? "tailscale-blocked" : "tailscale-off" };
  if (input.desktopEndpoints === null) {
    // A browser that opened this computer over the network already has an address that works.
    const probe = resolveCurrentOriginPairingUrl("code", input.currentHref);
    if (probe !== null) return ready(new URL(probe).origin);
  }
  return { kind: "no-tailscale" };
}

/** What the host pastes to their friend. It has to make sense to someone who has nothing yet. */
export function inviteMessage(input: { readonly link: string; readonly downloadUrl: string }) {
  return [
    "Join me on Codependent. This link works once, for the next hour.",
    "",
    "1. Install Tailscale and sign in: https://tailscale.com/download",
    "2. Accept the Tailscale invite I sent you, so your computer can reach mine.",
    "3. Open this link in your browser:",
    input.link,
    "",
    `To run threads on your computer too, get the app and paste the link there instead: ${input.downloadUrl}`,
  ].join("\n");
}

/** The same, for someone who comes in through the tunnel. They need nothing but a browser. */
export function tunnelInviteMessage(input: {
  readonly link: string;
  readonly email: string;
  readonly downloadUrl: string;
}) {
  return [
    `Join me on Codependent. Open this link in the next hour and sign in as ${input.email}:`,
    input.link,
    "",
    `To run threads on your computer too, get the app first: ${input.downloadUrl}`,
  ].join("\n");
}
