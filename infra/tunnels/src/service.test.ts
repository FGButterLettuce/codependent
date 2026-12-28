import * as NodeFS from "node:fs";
import * as NodeSqlite from "node:sqlite";

import { exportJWK, generateKeyPair, importJWK, jwtVerify } from "jose";
import { describe, expect, it } from "vite-plus/test";

import type { Tunnels } from "./cloudflareTunnels.ts";
import { makeService, maskEmail, sha256 } from "./service.ts";

const ORIGIN = "https://join.example.com";

/** The part of D1 the service uses, on the same database engine. */
function database(): D1Database {
  const sqlite = new NodeSqlite.DatabaseSync(":memory:");
  sqlite.exec(
    NodeFS.readFileSync(new URL("../migrations/0001_start.sql", import.meta.url), "utf8"),
  );
  const prepare = (sql: string) => ({
    bind: (...values: ReadonlyArray<NodeSqlite.SQLInputValue>) => ({
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
    }),
  });
  return { prepare } as unknown as D1Database;
}

async function setUp() {
  const { privateKey } = await generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true });
  const live = new Set<string>();
  const cloudflare = { down: false, routes: [] as Array<number> };
  let made = 0;
  const tunnels: Tunnels = {
    create: async ({ originPort }) => {
      if (cloudflare.down) throw new Error("Cloudflare is down");
      const tunnelId = `tunnel-${++made}`;
      live.add(tunnelId);
      cloudflare.routes.push(originPort);
      return { tunnelId, dnsRecordId: `dns-${made}`, connectorToken: `connector-${made}` };
    },
    route: async ({ originPort }) => void cloudflare.routes.push(originPort),
    remove: async ({ tunnelId }) => void (tunnelId === null ? undefined : live.delete(tunnelId)),
  };
  const clock = { now: 1_800_000_000_000 };
  const service = makeService({
    db: database(),
    tunnels,
    // The page token is the person's name here.
    accounts: {
      whoIs: async (token) =>
        token === "stranger" ? null : { id: `user_${token}`, emails: [`${token}@example.com`] },
    },
    origin: ORIGIN,
    tunnelDomain: "tunnels.example.com",
    ticketKey: await exportJWK(privateKey),
    now: () => clock.now,
  });
  const link = async (owner: string, environmentId = `${owner}-mac`) => {
    const request = await service.startLink({ environmentId, name: `${owner}'s Mac`, port: 3883 });
    await service.approveLink(owner, request.id);
    return (await service.claimLink(request.id, { secret: request.secret }))!;
  };
  const invite = async (computerToken: string, friend: string, code = `CODE${friend}`) => {
    const codeHash = await sha256(code);
    await service.invite(computerToken, {
      codeHash,
      email: `${friend}@example.com`,
      name: friend,
    });
    return codeHash;
  };
  return { service, link, invite, live, cloudflare, clock };
}

describe("linking a computer", () => {
  it("waits for the owner, then hands the tunnel to the computer that asked", async () => {
    const { service } = await setUp();
    const request = await service.startLink({ environmentId: "mac", name: "Sam's Mac", port: 1 });
    const claim = () => service.claimLink(request.id, { secret: request.secret });

    expect(await claim()).toBeNull();
    expect(await service.describeLink("sam", request.id)).toEqual({
      computerName: "Sam's Mac",
      checkCode: request.checkCode,
    });
    await service.approveLink("sam", request.id);
    await expect(service.approveLink("mallory", request.id)).rejects.toMatchObject({
      code: "link_gone",
    });
    await expect(service.claimLink(request.id, { secret: "wrong" })).rejects.toMatchObject({
      code: "link_gone",
    });

    const linked = (await claim())!;
    expect(linked.accountEmail).toBe("sam@example.com");
    expect(linked.hostname).toMatch(/^[0-9a-f]{12}\.tunnels\.example\.com$/u);
    expect(linked.ticketKey).not.toHaveProperty("d");
    await expect(claim()).rejects.toMatchObject({ code: "link_gone" });
  });

  it("keeps the address and replaces the tunnel when the same computer links again", async () => {
    const { link, live, service } = await setUp();
    const first = await link("sam");
    const second = await link("sam");
    expect(second.hostname).toBe(first.hostname);
    expect([...live]).toEqual([second.tunnel.id]);
    await expect(service.describeComputer(first.token)).rejects.toMatchObject({
      code: "not_linked",
    });
  });

  it("stops at the number of computers an account may have, and frees one on unlink", async () => {
    const { link, live, service } = await setUp();
    const first = await link("sam", "a");
    await link("sam", "b");
    await link("sam", "c");
    await expect(link("sam", "d")).rejects.toMatchObject({ code: "computers_full" });
    await service.unlinkComputer(first.token);
    expect(live.size).toBe(2);
    await link("sam", "d");
  });

  it("can be claimed again after Cloudflare fails", async () => {
    const { service, cloudflare } = await setUp();
    const request = await service.startLink({ environmentId: "mac", name: "Mac", port: 3883 });
    await service.approveLink("sam", request.id);
    cloudflare.down = true;
    await expect(service.claimLink(request.id, { secret: request.secret })).rejects.toThrow("down");
    cloudflare.down = false;
    expect(await service.claimLink(request.id, { secret: request.secret })).not.toBeNull();
  });
});

describe("inviting friends", () => {
  it("signs a ticket for the invited account only, tied to that computer and code", async () => {
    const { service, link, invite, clock } = await setUp();
    const mac = await link("sam");
    const code = await invite(mac.token, "priya");

    await expect(service.acceptInvite("stranger", code)).rejects.toMatchObject({ code: "sign_in" });
    await expect(service.acceptInvite("mallory", code)).rejects.toMatchObject({
      code: "wrong_account",
      detail: { email: "p…@example.com" },
    });
    const accepted = await service.acceptInvite("priya", code);
    expect(accepted.pairUrl).toBe(`https://${mac.hostname}/pair`);
    const { payload } = await jwtVerify(accepted.ticket, await importJWK(mac.ticketKey, "EdDSA"), {
      issuer: ORIGIN,
      audience: mac.computerId,
      currentDate: new Date(clock.now),
    });
    expect(payload).toMatchObject({ code, sub: "user_priya" });

    clock.now += 61 * 60_000;
    await expect(service.acceptInvite("priya", code)).rejects.toMatchObject({
      code: "invite_gone",
    });
  });

  it("holds three friends, however the invites overlap", async () => {
    const { service, link, invite } = await setUp();
    const mac = await link("sam");
    const codes = [];
    for (const friend of ["ana", "bo", "cy", "di"]) codes.push(await invite(mac.token, friend));
    await service.acceptInvite("ana", codes[0]!);
    await service.acceptInvite("bo", codes[1]!);
    await service.acceptInvite("cy", codes[2]!);
    await expect(service.acceptInvite("di", codes[3]!)).rejects.toMatchObject({
      code: "friends_full",
    });
    await expect(invite(mac.token, "ed")).rejects.toMatchObject({ code: "friends_full" });

    // A friend's second device is still the same friend.
    await service.acceptInvite("ana", await invite(mac.token, "ana", "PHONE"));

    const { friends, maxFriends } = await service.describeComputer(mac.token);
    expect([friends.map((friend) => friend.name), maxFriends]).toEqual([["ana", "bo", "cy"], 3]);
    await service.removeFriend(mac.token, friends[0]!.id);
    await service.acceptInvite("di", codes[3]!);
  });

  it("does not let a removed friend back in with an old invite, or touch another's friends", async () => {
    const { service, link, invite } = await setUp();
    const sams = await link("sam");
    const kits = await link("kit");
    const code = await invite(sams.token, "priya");
    await service.acceptInvite("priya", code);
    const [priya] = (await service.describeComputer(sams.token)).friends;

    await service.removeFriend(kits.token, priya!.id);
    expect((await service.describeComputer(sams.token)).friends).toHaveLength(1);
    await service.removeFriend(sams.token, priya!.id);
    await expect(service.acceptInvite("priya", code)).rejects.toMatchObject({
      code: "invite_gone",
    });
  });

  it("does not count your own second device", async () => {
    const { service, link, invite } = await setUp();
    const mac = await link("sam");
    await service.acceptInvite("sam", await invite(mac.token, "sam"));
    expect((await service.describeComputer(mac.token)).friends).toEqual([]);
  });
});

it("masks an address without hiding which one it is", () => {
  expect(maskEmail("priya@example.com")).toBe("p…@example.com");
});
