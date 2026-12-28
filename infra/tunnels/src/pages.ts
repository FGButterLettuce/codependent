type Kind = "link" | "join";

const LOGO = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="s1"><path d="M0 50C0 10 10 0 50 0S100 10 100 50 90 100 50 100 0 90 0 50Z"/></clipPath><g clip-path="url(#s1)"><rect x="0" y="0" width="100" height="100" fill="#ffa5bc"/><path d="M52 -4C69 23 43 40 43 56C42 71 56 76 48 104H104V-4Z" fill="#ff493d"/><path d="M52 -4C69 23 43 40 43 56C42 71 56 76 48 104" fill="none" stroke="#211612" stroke-width="3.5" stroke-linecap="round"/><g transform="rotate(-9 26 40)"><ellipse cx="15" cy="34" rx="11.5" ry="15.5" fill="#211612"/><ellipse cx="15" cy="34" rx="8.1" ry="12.1" fill="#fff3df"/><ellipse cx="18.5" cy="35" rx="4.9" ry="6" fill="#211612"/><ellipse cx="35" cy="34" rx="11.5" ry="16" fill="#211612"/><ellipse cx="35" cy="34" rx="8.1" ry="12.6" fill="#fff3df"/><ellipse cx="39" cy="35" rx="4.9" ry="6" fill="#211612"/><path d="M10 64Q14 55 21 62T33 59" fill="none" stroke="#211612" stroke-width="5" stroke-linecap="round"/></g><g transform="rotate(10 72 49)"><path d="M55 44Q60 24 68 42M79 42Q85 21 92 41" fill="none" stroke="#211612" stroke-width="5.5" stroke-linecap="round"/><path d="M52 57C50 46 60 54 72 53S96 44 93 56Q89 80 72 80T52 57" fill="#211612"/><path d="M60 69Q65 62 72 66Q81 61 85 68Q74 84 60 69" fill="#ff95ae"/></g></g></svg>`;

/** `pk_live_<base64 of "host$">`. */
function clerkHost(publishableKey: string): string {
  const host = atob(publishableKey.split("_")[2] ?? "").replace(/\$$/u, "");
  if (!/^[a-z0-9.-]+$/iu.test(host)) throw new Error("CLERK_PUBLISHABLE_KEY is not a Clerk key.");
  return host;
}

const STYLE = `
:root { color-scheme: light dark; --bg: #fffbf4; --ink: #201919; --soft: #665958; --chip: #f3efed; }
@media (prefers-color-scheme: dark) {
  :root { --bg: #1b161b; --ink: #fff8ef; --soft: #d4c4c6; --chip: #493e48; }
}
* { box-sizing: border-box; margin: 0; }
body {
  min-height: 100dvh; display: grid; place-items: center; padding: 24px;
  background: var(--bg); color: var(--ink);
  font: 16px/1.45 ui-rounded, system-ui, sans-serif; text-align: center;
}
main { width: min(100%, 340px); display: grid; gap: 16px; justify-items: center; }
svg { width: 84px; height: 84px; }
h1 { font-size: 22px; line-height: 1.25; text-wrap: balance; }
p { color: var(--soft); text-wrap: balance; }
.code {
  padding: 10px 18px; border-radius: 14px; background: var(--chip); color: var(--ink);
  font: 700 24px/1.2 ui-monospace, monospace; letter-spacing: 0.14em;
}
button {
  width: 100%; min-height: 54px; padding: 0 20px; border: 0; border-radius: 18px;
  background: var(--ink); color: var(--bg); font: inherit; font-size: 17px; font-weight: 700;
  cursor: pointer;
}
button.quiet { background: var(--chip); color: var(--ink); }
button:disabled { opacity: 0.6; cursor: default; }
button:focus-visible { outline: 3px solid #ff5a5f; outline-offset: 2px; }
[hidden] { display: none !important; }
`;

// Runs in the browser. The part after # never leaves it: only its hash is sent.
const SCRIPT = `
const kind = document.body.dataset.kind;
const el = (id) => document.getElementById(id);
const memory = "codependent:" + kind;
const fromLink = location.hash.slice(1);
if (/^[A-Za-z0-9]+$/.test(fromLink)) sessionStorage.setItem(memory, fromLink);
history.replaceState(null, "", location.pathname);
const secret = sessionStorage.getItem(memory);

const show = ({ title, text = "", code = "", action, quiet }) => {
  el("title").textContent = title;
  for (const [id, value] of [["text", text], ["code", code]]) {
    el(id).textContent = value;
    el(id).hidden = value === "";
  }
  for (const [id, button] of [["action", action], ["quiet", quiet]]) {
    el(id).hidden = button === undefined;
    el(id).disabled = false;
    if (button === undefined) continue;
    el(id).textContent = button.label;
    el(id).onclick = async () => {
      el(id).disabled = true;
      try { await button.run(); } catch { failed({ error: "unavailable" }); }
    };
  }
};

const switchAccount = {
  label: "Use another account",
  run: async () => { await Clerk.signOut({ redirectUrl: location.href }); },
};
const failed = (answer) => {
  const says = {
    link_gone: ["This link ran out", "Start again from Codependent on your computer."],
    invite_gone: ["This invite ran out", "Ask your friend for a new one."],
    friends_full: ["Their group is full", "Ask your friend to make room for you."],
    no_verified_email: ["Your account has no confirmed email", "Add one, then try again."],
  };
  if (answer.error === "wrong_account") {
    return show({
      title: "This invite is for someone else",
      text: "It was sent to " + answer.email + ". Sign in with that address.",
      quiet: switchAccount,
    });
  }
  const [title, text] = says[answer.error] ?? ["That didn't work", "Try again in a minute."];
  show({
    title,
    text,
    ...(says[answer.error] ? {} : { action: { label: "Try again", run: async () => location.reload() } }),
  });
};
const call = async (method, path) => {
  const response = await fetch(path, {
    method,
    headers: { authorization: "Bearer " + (await Clerk.session.getToken()) },
  });
  const answer = await response.json();
  if (response.ok) return answer;
  failed(answer);
  return null;
};
const sha256 = async (text) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");

const link = async () => {
  const request = await call("GET", "/v1/links/" + secret);
  if (request === null) return;
  show({
    title: "Link " + request.computerName + "?",
    text: "Check that Codependent shows the same code.",
    code: request.checkCode,
    action: {
      label: "Link it",
      run: async () => {
        if ((await call("POST", "/v1/links/" + secret + "/approve")) === null) return;
        sessionStorage.removeItem(memory);
        show({ title: "Linked", text: "Go back to Codependent." });
      },
    },
    quiet: switchAccount,
  });
};
// Asked for again on each press: a ticket lasts minutes, and this page can sit open for longer.
const accept = async () => {
  const accepted = await call("POST", "/v1/invites/" + (await sha256(secret)) + "/accept");
  return accepted === null
    ? null
    : accepted.pairUrl + "#token=" + encodeURIComponent(secret + "~" + accepted.ticket);
};
const join = async () => {
  if ((await accept()) === null) return;
  show({
    title: "You're in",
    action: { label: "Open in this browser", run: async () => {
      const pair = await accept();
      if (pair !== null) location.href = pair;
    } },
    quiet: { label: "Open in the app", run: async () => {
      const pair = await accept();
      if (pair === null) return;
      location.href = "codependent://pair?pairingUrl=" + encodeURIComponent(pair);
      el("quiet").disabled = false;
    } },
  });
};
const start = async () => {
  if (secret === null) return failed({ error: kind === "link" ? "link_gone" : "invite_gone" });
  await Clerk.load();
  if (Clerk.session) return kind === "link" ? link() : join();
  const back = { signInForceRedirectUrl: location.href, signUpForceRedirectUrl: location.href };
  show({
    title: kind === "link" ? "Link this computer" : "A friend invited you",
    action: { label: "Sign in", run: () => Clerk.redirectToSignIn(back) },
    quiet: { label: "Create an account", run: () => Clerk.redirectToSignUp(back) },
  });
};
start().catch(() => failed({ error: "unavailable" }));
`;

export function page(kind: Kind, publishableKey: string): Response {
  const clerk = clerkHost(publishableKey);
  const nonce = crypto.randomUUID();
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Codependent</title>
<style nonce="${nonce}">${STYLE}</style>
</head>
<body data-kind="${kind}">
<main>
${LOGO}
<h1 id="title" role="status">One moment</h1>
<p id="text" hidden></p>
<p id="code" class="code" hidden></p>
<button id="action" hidden></button>
<button id="quiet" class="quiet" hidden></button>
</main>
<script nonce="${nonce}" data-clerk-publishable-key="${publishableKey}" src="https://${clerk}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
<script nonce="${nonce}" type="module">${SCRIPT}</script>
</body>
</html>`;
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": [
        "default-src 'none'",
        `script-src 'nonce-${nonce}' https://${clerk} https://challenges.cloudflare.com`,
        `connect-src 'self' https://${clerk}`,
        `style-src 'nonce-${nonce}'`,
        "img-src https://img.clerk.com data:",
        "worker-src blob:",
        "frame-src https://challenges.cloudflare.com",
        "base-uri 'none'",
        "frame-ancestors 'none'",
      ].join("; "),
    },
  });
}
