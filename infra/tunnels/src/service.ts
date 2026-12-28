import { importJWK, type JWK, SignJWT } from "jose";

import type { Account, Accounts } from "./clerkAccounts.ts";
import type { Tunnels } from "./cloudflareTunnels.ts";

const LINK_MINUTES = 15;
const INVITE_MINUTES = 60;
const TICKET_MINUTES = 5;

const minutes = (count: number) => count * 60_000;

export type RefusalCode =
  | "bad_request"
  | "sign_in"
  | "not_linked"
  | "link_gone"
  | "invite_gone"
  | "wrong_account"
  | "friends_full"
  | "computers_full"
  | "no_verified_email"
  | "too_many_requests";

export class Refusal extends Error {
  readonly status: number;
  readonly code: RefusalCode;
  readonly detail: Readonly<Record<string, string | number>>;
  constructor(
    status: number,
    code: RefusalCode,
    detail: Readonly<Record<string, string | number>> = {},
  ) {
    super(code);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export interface ServiceConfig {
  readonly db: D1Database;
  readonly accounts: Accounts;
  readonly tunnels: Tunnels;
  readonly origin: string;
  readonly tunnelDomain: string;
  /** Private Ed25519 key, as a JWK. Computers keep the public half from when they were linked. */
  readonly ticketKey: JWK;
  readonly now?: () => number;
}

interface ComputerRow {
  readonly id: string;
  readonly account_id: string;
  readonly account_email: string;
  readonly name: string;
  readonly hostname: string;
  readonly origin_port: number;
  readonly tunnel_id: string | null;
  readonly dns_record_id: string | null;
}

interface InviteRow {
  readonly code_hash: string;
  readonly computer_id: string;
  readonly email: string;
  readonly name: string;
  readonly accepted_by: string | null;
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const random = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
export const sha256 = async (text: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));

const CODE_LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
const checkCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(6)),
    (value) => CODE_LETTERS[value % CODE_LETTERS.length],
  ).join("");

export function text(value: unknown, max: number): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed === "" || trimmed.length > max) throw new Refusal(400, "bad_request");
  return trimmed;
}

function port(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 65_535) {
    throw new Refusal(400, "bad_request");
  }
  return value;
}

/** Enough to recognise your own address, and not enough to learn someone else's. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return `${email.slice(0, 1)}…${email.slice(at)}`;
}

export function makeService(config: ServiceConfig) {
  const { db, tunnels } = config;
  const now = config.now ?? Date.now;
  const one = <Row>(sql: string, ...values: ReadonlyArray<unknown>) =>
    db
      .prepare(sql)
      .bind(...values)
      .first<Row>();
  const run = (sql: string, ...values: ReadonlyArray<unknown>) =>
    db
      .prepare(sql)
      .bind(...values)
      .run();

  const signedIn = async (token: string | null): Promise<Account> => {
    const account = token === null ? null : await config.accounts.whoIs(token);
    if (account === null) throw new Refusal(401, "sign_in");
    return account;
  };
  const linkedComputer = async (token: string | null): Promise<ComputerRow> => {
    const row =
      token === null
        ? null
        : await one<ComputerRow>(
            "SELECT * FROM computers WHERE token_hash = ?",
            await sha256(token),
          );
    if (row === null) throw new Refusal(401, "not_linked");
    return row;
  };
  const friendsOf = async (accountId: string) => {
    const { results } = await db
      .prepare("SELECT id, name, email FROM friends WHERE account_id = ? ORDER BY rowid")
      .bind(accountId)
      .all<{ readonly id: string; readonly name: string; readonly email: string }>();
    return results;
  };
  const maxFriends = async (accountId: string) =>
    (await one<{ readonly max_friends: number }>(
      "SELECT max_friends FROM accounts WHERE id = ?",
      accountId,
    ))!.max_friends;

  const provision = async (input: {
    readonly computerId: string;
    readonly hostname: string;
    readonly originPort: number;
  }) => {
    const tunnel = await tunnels.create({
      name: `codependent-${input.computerId}`,
      hostname: input.hostname,
      originPort: input.originPort,
    });
    await run(
      "UPDATE computers SET tunnel_id = ?, dns_record_id = ? WHERE id = ?",
      tunnel.tunnelId,
      tunnel.dnsRecordId,
      input.computerId,
    );
    return tunnel;
  };

  return {
    /** A computer asks to be linked. Its owner approves on our page, signed in. */
    startLink: async (input: {
      readonly environmentId?: unknown;
      readonly name?: unknown;
      readonly port?: unknown;
    }) => {
      const environmentId = text(input.environmentId, 191);
      const name = text(input.name, 80);
      const originPort = port(input.port);
      const id = random(16);
      const secret = random(32);
      const code = checkCode();
      await run("DELETE FROM link_requests WHERE expires_at < ?", now());
      await run(
        `INSERT INTO link_requests
           (id, secret_hash, environment_id, computer_name, origin_port, check_code, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        id,
        await sha256(secret),
        environmentId,
        name,
        originPort,
        code,
        now() + minutes(LINK_MINUTES),
      );
      return { id, secret, checkCode: code, url: `${config.origin}/link#${id}` };
    },

    describeLink: async (token: string | null, id: string) => {
      await signedIn(token);
      const request = await one<{ readonly computer_name: string; readonly check_code: string }>(
        "SELECT computer_name, check_code FROM link_requests WHERE id = ? AND expires_at > ?",
        id,
        now(),
      );
      if (request === null) throw new Refusal(404, "link_gone");
      return { computerName: request.computer_name, checkCode: request.check_code };
    },

    approveLink: async (token: string | null, id: string) => {
      const account = await signedIn(token);
      const email = account.emails[0];
      if (email === undefined) throw new Refusal(403, "no_verified_email");
      const approved = await run(
        `UPDATE link_requests SET account_id = ?, account_email = ?
         WHERE id = ? AND expires_at > ? AND account_id IS NULL`,
        account.id,
        email,
        id,
        now(),
      );
      if (approved.meta.changes === 0) throw new Refusal(404, "link_gone");
      return { ok: true };
    },

    /** Null until the owner has approved. */
    claimLink: async (id: string, input: { readonly secret?: unknown }) => {
      const request = await one<{
        readonly environment_id: string;
        readonly computer_name: string;
        readonly origin_port: number;
        readonly account_id: string | null;
        readonly account_email: string | null;
      }>(
        "SELECT * FROM link_requests WHERE id = ? AND secret_hash = ? AND expires_at > ?",
        id,
        await sha256(text(input.secret, 128)),
        now(),
      );
      if (request === null) throw new Refusal(404, "link_gone");
      if (request.account_id === null || request.account_email === null) return null;

      await run("INSERT INTO accounts (id) VALUES (?) ON CONFLICT DO NOTHING", request.account_id);
      const token = random(32);
      const tokenHash = await sha256(token);
      const newId = random(8);
      // One statement, so two computers linking at once cannot both take the last place.
      await run(
        `INSERT INTO computers
           (id, account_id, account_email, environment_id, name, token_hash, hostname, origin_port)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
         WHERE EXISTS (SELECT 1 FROM computers WHERE account_id = ?2 AND environment_id = ?4)
            OR (SELECT count(*) FROM computers WHERE account_id = ?2)
               < (SELECT max_computers FROM accounts WHERE id = ?2)
         ON CONFLICT (account_id, environment_id) DO UPDATE SET
           account_email = excluded.account_email, name = excluded.name,
           token_hash = excluded.token_hash, origin_port = excluded.origin_port`,
        newId,
        request.account_id,
        request.account_email,
        request.environment_id,
        request.computer_name,
        tokenHash,
        `${random(6)}.${config.tunnelDomain}`,
        request.origin_port,
      );
      const computer = await one<ComputerRow>(
        "SELECT * FROM computers WHERE token_hash = ?",
        tokenHash,
      );
      if (computer === null) throw new Refusal(403, "computers_full");
      await tunnels.remove({
        tunnelId: computer.tunnel_id,
        dnsRecordId: computer.dns_record_id,
      });
      const tunnel = await provision({
        computerId: computer.id,
        hostname: computer.hostname,
        originPort: computer.origin_port,
      }).catch(async (cause: unknown) => {
        // The approval stands, so the computer's next attempt tries again.
        await run("DELETE FROM computers WHERE id = ?", computer.id);
        throw cause;
      });
      await run("DELETE FROM link_requests WHERE id = ?", id);
      const { d: _private, ...ticketKey } = config.ticketKey;
      return {
        computerId: computer.id,
        token,
        hostname: computer.hostname,
        accountEmail: computer.account_email,
        ticketKey,
        tunnel: { id: tunnel.tunnelId, connectorToken: tunnel.connectorToken },
      };
    },

    describeComputer: async (token: string | null) => {
      const computer = await linkedComputer(token);
      return {
        accountEmail: computer.account_email,
        hostname: computer.hostname,
        friends: await friendsOf(computer.account_id),
        maxFriends: await maxFriends(computer.account_id),
      };
    },

    moveComputer: async (token: string | null, input: { readonly port?: unknown }) => {
      const computer = await linkedComputer(token);
      const originPort = port(input.port);
      if (computer.tunnel_id !== null && originPort !== computer.origin_port) {
        await tunnels.route({
          tunnelId: computer.tunnel_id,
          hostname: computer.hostname,
          originPort,
        });
        await run("UPDATE computers SET origin_port = ? WHERE id = ?", originPort, computer.id);
      }
      return { ok: true };
    },

    unlinkComputer: async (token: string | null) => {
      const computer = await linkedComputer(token);
      await tunnels.remove({
        tunnelId: computer.tunnel_id,
        dnsRecordId: computer.dns_record_id,
      });
      await run("DELETE FROM computers WHERE id = ?", computer.id);
      return { ok: true };
    },

    /** The computer sends only a hash of the code, so this service can never use an invite itself. */
    invite: async (
      token: string | null,
      input: { readonly codeHash?: unknown; readonly email?: unknown; readonly name?: unknown },
    ) => {
      const computer = await linkedComputer(token);
      const codeHash = text(input.codeHash, 64);
      const email = text(input.email, 254).toLowerCase();
      const name = text(input.name, 80);
      if (!/^[0-9a-f]{64}$/u.test(codeHash) || !/^[^\s@]+@[^\s@]+$/u.test(email)) {
        throw new Refusal(400, "bad_request");
      }
      const friends = await friendsOf(computer.account_id);
      const max = await maxFriends(computer.account_id);
      if (friends.length >= max && !friends.some((friend) => friend.email === email)) {
        throw new Refusal(403, "friends_full", { max });
      }
      await run("DELETE FROM invites WHERE expires_at < ?", now());
      await run(
        "INSERT INTO invites (code_hash, computer_id, email, name, expires_at) VALUES (?, ?, ?, ?, ?)",
        codeHash,
        computer.id,
        email,
        name,
        now() + minutes(INVITE_MINUTES),
      );
      return { url: `${config.origin}/join` };
    },

    acceptInvite: async (token: string | null, codeHash: string) => {
      const account = await signedIn(token);
      const invite = await one<InviteRow>(
        "SELECT * FROM invites WHERE code_hash = ? AND expires_at > ?",
        codeHash,
        now(),
      );
      if (invite === null) throw new Refusal(404, "invite_gone");
      if (!account.emails.includes(invite.email)) {
        throw new Refusal(403, "wrong_account", { email: maskEmail(invite.email) });
      }
      const claimed = await run(
        `UPDATE invites SET accepted_by = ?1
         WHERE code_hash = ?2 AND (accepted_by IS NULL OR accepted_by = ?1)`,
        account.id,
        codeHash,
      );
      if (claimed.meta.changes === 0) throw new Refusal(404, "invite_gone");
      const computer = (await one<ComputerRow>(
        "SELECT * FROM computers WHERE id = ?",
        invite.computer_id,
      ))!;
      if (account.id !== computer.account_id) {
        // Counted in the same statement that adds them: two people cannot both be the third.
        await run(
          `INSERT INTO friends (id, account_id, friend_account_id, email, name)
           SELECT ?1, ?2, ?3, ?4, ?5
           WHERE (SELECT count(*) FROM friends WHERE account_id = ?2)
                 < (SELECT max_friends FROM accounts WHERE id = ?2)
              OR EXISTS (SELECT 1 FROM friends WHERE account_id = ?2 AND friend_account_id = ?3)
           ON CONFLICT (account_id, friend_account_id) DO UPDATE SET
             email = excluded.email, name = excluded.name`,
          random(8),
          computer.account_id,
          account.id,
          invite.email,
          invite.name,
        );
        const friend = await one(
          "SELECT id FROM friends WHERE account_id = ? AND friend_account_id = ?",
          computer.account_id,
          account.id,
        );
        if (friend === null) throw new Refusal(403, "friends_full");
      }
      const issuedAt = Math.floor(now() / 1000);
      const ticket = await new SignJWT({ code: codeHash })
        .setProtectedHeader({ alg: "EdDSA", typ: "codependent-ticket+jwt" })
        .setIssuer(config.origin)
        .setAudience(computer.id)
        .setSubject(account.id)
        .setIssuedAt(issuedAt)
        .setExpirationTime(issuedAt + TICKET_MINUTES * 60)
        .sign(await importJWK(config.ticketKey, "EdDSA"));
      return { pairUrl: `https://${computer.hostname}/pair`, ticket };
    },

    removeFriend: async (token: string | null, friendId: string) => {
      const computer = await linkedComputer(token);
      const friend = await one<{ readonly email: string; readonly name: string }>(
        "SELECT email, name FROM friends WHERE id = ? AND account_id = ?",
        friendId,
        computer.account_id,
      );
      if (friend === null) return { ok: true };
      // An invite they have not opened yet would let them straight back in.
      await run(
        `DELETE FROM invites WHERE email = ?
           AND computer_id IN (SELECT id FROM computers WHERE account_id = ?)`,
        friend.email,
        computer.account_id,
      );
      await run("DELETE FROM friends WHERE id = ?", friendId);
      return { ok: true };
    },
  };
}

export type Service = ReturnType<typeof makeService>;
