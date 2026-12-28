# Tunnels

Gives a computer running Codependent a web address that invited friends can open. A Cloudflare
Worker with a D1 database, Clerk for accounts, and one Cloudflare Tunnel per computer.

Traffic to a shared computer passes through Cloudflare. It does not pass through this service, which
only knows who may come in.

## Why a leaked link is not enough

An invite link carries a code that this service never sees: it stores only a hash. After the friend
signs in with the invited email address, the service signs a ticket that lasts five minutes. The
computer lets someone in only with both the code and the ticket, so neither the link nor this
service can do it alone.

The number of friends is limited here (`accounts.max_friends`), not in the app, which anyone can
change.

## Try it without any accounts

```sh
node infra/tunnels/src/dev.ts 3990 <app port>
CODEPENDENT_TUNNEL_URL=http://localhost:3990 vp run dev
```

People are made up and no tunnel is opened. `curl -X POST localhost:3990/dev/as/priya@example.com`
chooses who the pages sign in as.

## Deploy

`codependent.dev` also serves the website in `site/`, so deploying publishes both. Keep anything with
its own sign-in off the domain: friends' computers serve their own pages on its subdomains.

Each linked computer takes one DNS record, and Cloudflare's free plan allows 200 per domain.

1. Fill in `wrangler.jsonc`: the domain, the account and zone ids, Clerk's publishable key, and the
   database id from `pnpm dlx wrangler@4 d1 create codependent-tunnels`.
2. Apply the database: `pnpm dlx wrangler@4 d1 migrations apply codependent-tunnels --remote`.
3. Set each secret with `pnpm dlx wrangler@4 secret put <name>`:
   - `CLOUDFLARE_API_TOKEN`: may edit Cloudflare Tunnel on the account and DNS on that zone only.
     Cloudflare cannot narrow the first to some tunnels, so it covers every tunnel on the account.
   - `CLERK_SECRET_KEY`
   - `TICKET_KEY`: an Ed25519 private key as JSON. Changing it signs every linked computer out of
     its invites, so each has to be linked again.
4. `pnpm dlx wrangler@4 deploy`.
5. Set `FRIEND_TUNNEL_URL` in `packages/shared/src/forkName.ts`. While it is empty, the app does not
   show any of this.
