import type { JWK } from "jose";

import { clerkAccounts } from "./clerkAccounts.ts";
import { cloudflareTunnels } from "./cloudflareTunnels.ts";
import { page } from "./pages.ts";
import { makeService, Refusal, type Service } from "./service.ts";

export interface Env {
  readonly DB: D1Database;
  readonly LINKS_LIMIT: RateLimit;
  readonly ORIGIN: string;
  readonly TUNNEL_DOMAIN: string;
  readonly CLOUDFLARE_ACCOUNT_ID: string;
  readonly CLOUDFLARE_ZONE_ID: string;
  readonly CLOUDFLARE_API_TOKEN: string;
  readonly CLERK_PUBLISHABLE_KEY: string;
  readonly CLERK_SECRET_KEY: string;
  readonly TICKET_KEY: string;
}

const MAX_BODY = 4_096;
const SITE = "https://codependent.niranjanrakesh.me";

const bearer = (request: Request) =>
  /^Bearer (\S+)$/u.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;

async function body(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new Refusal(400, "bad_request");
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) return parsed as Record<string, unknown>;
  } catch {
    // Answered below like any other body that is not an object.
  }
  throw new Refusal(400, "bad_request");
}

export async function route(
  service: Service,
  request: Request,
  allowAnonymous: () => Promise<boolean>,
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  const token = bearer(request);
  const [, version, kind, id, action] = pathname.split("/");
  if (version !== "v1") return null;
  switch (
    `${request.method} ${kind}${id === undefined ? "" : "/:id"}${action ? `/${action}` : ""}`
  ) {
    case "POST links":
      if (!(await allowAnonymous())) throw new Refusal(429, "too_many_requests");
      return Response.json(await service.startLink(await body(request)));
    case "GET links/:id":
      return Response.json(await service.describeLink(token, id!));
    case "POST links/:id/approve":
      return Response.json(await service.approveLink(token, id!));
    case "POST links/:id/claim": {
      const linked = await service.claimLink(id!, await body(request));
      return linked === null
        ? Response.json({ pending: true }, { status: 202 })
        : Response.json(linked);
    }
    case "GET computer":
      return Response.json(await service.describeComputer(token));
    case "PUT computer":
      return Response.json(await service.moveComputer(token, await body(request)));
    case "DELETE computer":
      return Response.json(await service.unlinkComputer(token));
    case "POST invites":
      return Response.json(await service.invite(token, await body(request)));
    case "POST invites/:id/accept":
      return Response.json(await service.acceptInvite(token, id!));
    case "DELETE friends/:id":
      return Response.json(await service.removeFriend(token, id!));
    default:
      return null;
  }
}

const answer = async (request: Request, env: Env): Promise<Response> => {
  const { pathname } = new URL(request.url);
  if (request.method === "GET" && pathname === "/") return Response.redirect(SITE);
  if (request.method === "GET" && (pathname === "/link" || pathname === "/join")) {
    return page(pathname === "/link" ? "link" : "join", env.CLERK_PUBLISHABLE_KEY);
  }
  const service = makeService({
    db: env.DB,
    accounts: clerkAccounts({ secretKey: env.CLERK_SECRET_KEY, origin: env.ORIGIN }),
    tunnels: cloudflareTunnels({
      accountId: env.CLOUDFLARE_ACCOUNT_ID,
      zoneId: env.CLOUDFLARE_ZONE_ID,
      apiToken: env.CLOUDFLARE_API_TOKEN,
    }),
    origin: env.ORIGIN,
    tunnelDomain: env.TUNNEL_DOMAIN,
    ticketKey: JSON.parse(env.TICKET_KEY) as JWK,
  });
  try {
    const response = await route(service, request, async () => {
      const key = request.headers.get("cf-connecting-ip") ?? "unknown";
      return (await env.LINKS_LIMIT.limit({ key })).success;
    });
    return response ?? Response.json({ error: "not_found" }, { status: 404 });
  } catch (cause) {
    if (cause instanceof Refusal) {
      return Response.json({ error: cause.code, ...cause.detail }, { status: cause.status });
    }
    console.error("Request failed", cause);
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
};

export default {
  fetch: async (request, env) => {
    const response = await answer(request, env);
    const headers = new Headers(response.headers);
    headers.set("cache-control", "no-store");
    headers.set("referrer-policy", "no-referrer");
    headers.set("x-content-type-options", "nosniff");
    return new Response(response.body, { status: response.status, headers });
  },
} satisfies ExportedHandler<Env>;
