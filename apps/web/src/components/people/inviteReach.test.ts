import type { AdvertisedEndpoint } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { inviteMessage, resolveInviteReach } from "./inviteReach";

const endpoint = (id: string, httpBaseUrl: string, status: AdvertisedEndpoint["status"]) =>
  ({ id, httpBaseUrl, status }) as AdvertisedEndpoint;

describe("resolveInviteReach", () => {
  it("invites over Tailscale's HTTPS name once it is shared", () => {
    const reach = resolveInviteReach({
      desktopEndpoints: [
        endpoint("desktop-loopback:3883", "http://127.0.0.1:3883/", "available"),
        endpoint(
          "tailscale-magicdns:https://mac.tail.ts.net:8444",
          "https://mac.tail.ts.net:8444/",
          "available",
        ),
      ],
      sharing: false,
      directEndpoints: undefined,
      currentHref: "http://127.0.0.1:3883/",
    });
    expect(reach.kind).toBe("ready");
    if (reach.kind !== "ready") return;
    expect(reach.address).toBe("mac.tail.ts.net:8444");
    expect(reach.link("CODE")).toBe("https://mac.tail.ts.net:8444/pair#token=CODE");
  });

  it("never hands out an address only this computer can open", () => {
    const loopback = [endpoint("desktop-loopback:3883", "http://127.0.0.1:3883/", "available")];
    expect(
      resolveInviteReach({
        desktopEndpoints: loopback,
        sharing: false,
        directEndpoints: undefined,
        currentHref: "http://127.0.0.1:3883/",
      }).kind,
    ).toBe("no-tailscale");
    expect(
      resolveInviteReach({
        desktopEndpoints: null,
        sharing: false,
        directEndpoints: undefined,
        currentHref: "http://localhost:3883/",
      }).kind,
    ).toBe("no-tailscale");
  });

  it("says when Tailscale runs but sharing is off", () => {
    expect(
      resolveInviteReach({
        desktopEndpoints: [
          endpoint(
            "tailscale-magicdns:https://mac.tail.ts.net:8444",
            "https://mac.tail.ts.net:8444/",
            "unavailable",
          ),
        ],
        sharing: false,
        directEndpoints: undefined,
        currentHref: "http://127.0.0.1:3883/",
      }).kind,
    ).toBe("tailscale-off");
  });

  it("puts the link on its own line, so a chat app does not join it to other words", () => {
    const link = "https://mac.tail.ts.net:8444/pair#token=CODE";
    expect(inviteMessage({ link, downloadUrl: "https://example.com" }).split("\n")).toContain(link);
  });
});
