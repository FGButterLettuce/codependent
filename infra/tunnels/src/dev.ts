// The whole service on this machine, with made-up accounts and no real tunnels:
//   node infra/tunnels/src/dev.ts <port> <app port>
// Pages sign in as whoever was named last: curl -X POST localhost:<port>/dev/as/priya@example.com
import * as NodeFS from "node:fs";
import * as NodeHttp from "node:http";

import { exportJWK, generateKeyPair } from "jose";

import { page } from "./pages.ts";
import { makeService, Refusal } from "./service.ts";
import { sqliteD1 } from "./sqliteD1.testkit.ts";
import { route } from "./worker.ts";

const [port = "3990", appPort = "3883"] = process.argv.slice(2);
const origin = `http://localhost:${port}`;
const { privateKey } = await generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true });
let made = 0;
const service = makeService({
  db: sqliteD1(
    NodeFS.readFileSync(new URL("../migrations/0001_start.sql", import.meta.url), "utf8"),
  ),
  accounts: { whoIs: async (email) => ({ id: `user_${email}`, emails: [email] }) },
  tunnels: {
    create: async () => ({
      tunnelId: `tunnel-${++made}`,
      dnsRecordId: `dns-${made}`,
      connectorToken: "not-a-real-tunnel",
    }),
    route: async () => undefined,
    remove: async () => undefined,
  },
  origin,
  tunnelDomain: "tunnels.localhost",
  ticketKey: await exportJWK(privateKey),
});

let person = "sam@example.com";
// Stands in for Clerk.
const clerk = () => `window.Clerk = {
  load: async () => {
    Clerk.session = sessionStorage.getItem("dev-in") ? { getToken: async () => "${person}" } : null;
  },
  redirectToSignIn: async () => { sessionStorage.setItem("dev-in", "1"); location.reload(); },
  redirectToSignUp: () => Clerk.redirectToSignIn(),
  signOut: async () => { sessionStorage.removeItem("dev-in"); location.reload(); },
};`;

async function answer(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === "/clerk.js") {
    return new Response(clerk(), { headers: { "content-type": "text/javascript" } });
  }
  if (request.method === "POST" && pathname.startsWith("/dev/as/")) {
    person = decodeURIComponent(pathname.slice("/dev/as/".length));
    return new Response(person);
  }
  if (pathname === "/link" || pathname === "/join") {
    const html = await page(
      pathname === "/link" ? "link" : "join",
      `pk_test_${btoa("dev$")}`,
    ).text();
    return new Response(html.replace(/src="[^"]+"/u, 'src="/clerk.js"'), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
  try {
    const response = await route(service, request, async () => true);
    // The host's app opens at 127.0.0.1, so the friend's cookie does not replace the host's.
    const text = (await response?.text())?.replace(
      /https:\/\/[0-9a-f]+\.tunnels\.localhost\/pair/u,
      `http://localhost:${appPort}/pair`,
    );
    return new Response(text ?? "{}", { status: response?.status ?? 404 });
  } catch (cause) {
    if (!(cause instanceof Refusal)) throw cause;
    return Response.json({ error: cause.code, ...cause.detail }, { status: cause.status });
  }
}

NodeHttp.createServer(async (incoming, outgoing) => {
  const chunks: Array<Buffer> = [];
  for await (const chunk of incoming) chunks.push(chunk as Buffer);
  const response = await answer(
    new Request(new URL(incoming.url ?? "/", origin), {
      method: incoming.method ?? "GET",
      headers: incoming.headers as Record<string, string>,
      ...(chunks.length === 0 ? {} : { body: Buffer.concat(chunks) }),
    }),
  );
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(Number(port), "127.0.0.1", () => console.log(`Tunnel service at ${origin}`));
