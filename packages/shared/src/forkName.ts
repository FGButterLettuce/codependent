/** What this fork calls itself. */
export const FORK_NAME = "Codependent";
/** The same name where only lowercase fits: the command, tool names, folders. */
export const FORK_ID = "codependent";

/** Reverse-DNS id for the Mac app, its settings and its managed policy. */
export const FORK_APP_ID = "io.github.fgbutterlettuce.codependent";
export const FORK_REPOSITORY = "FGButterLettuce/codependent";
export const FORK_SITE = "https://codependent.niranjanrakesh.me";

/** Our own service that gives a computer an address for friends. Empty until there is one. */
export const FRIEND_TUNNEL_URL = "";

const REPOSITORY_URL = `https://github.com/${FORK_REPOSITORY}`;
const TOOLS =
  "attachment|background|code|environment|feedback|guest|dev_session|mcp|pending|preview|project|queue|session|submit|theme|thread|widget|workflow|worktree";

/** Upstream's addresses, most specific first. */
const LINKS: ReadonlyArray<readonly [RegExp, string]> = [
  [/https:\/\/github\.com\/pingdotgg\/t3code\/blob\/main/g, `${REPOSITORY_URL}/blob/codependent`],
  [
    /https:\/\/raw\.githubusercontent\.com\/pingdotgg\/t3code\/main/g,
    `https://raw.githubusercontent.com/${FORK_REPOSITORY}/codependent`,
  ],
  [/pingdotgg\/t3code/g, FORK_REPOSITORY],
  [/https:\/\/t3\.codes\/download(?:\?channel=nightly)?/g, `${REPOSITORY_URL}/releases/latest`],
  [/https:\/\/t3\.codes\/(?:privacy-policy|terms-of-service#liability)/g, `${FORK_SITE}/#safety`],
  [/https:\/\/t3\.codes\/schema\/t3\.json/g, `${FORK_SITE}/schema/codependent.json`],
  // Upstream's hosted app and its npm package are not ours to send anyone to.
  [/https:\/\/(?:nightly\.)?app\.t3\.codes/g, "https://app.codependent.invalid"],
  [/app\.t3\.codes/g, "the hosted app"],
  [/https:\/\/registry\.npmjs\.org\/t3\//g, "https://npm.codependent.invalid/"],
  // Never a script to pipe into a shell: this fork is installed from its releases.
  [/https:\/\/t3\.codes\/install\.\w+/g, `${REPOSITORY_URL}/releases`],
  [/https:\/\/t3\.codes\/docs\/([\w-]+)/g, `${REPOSITORY_URL}/blob/codependent/docs/user/$1.md`],
  [/https:\/\/t3\.codes(?:\/(?:docs[\w/-]*|mobile))?(?![\w.])/g, FORK_SITE],
  [/noreply@t3\.codes/g, "noreply@codependent.invalid"],
];

/**
 * Upstream's name, in every form a person or an agent reads, and in the identifiers that would
 * otherwise make both apps share something on one computer: settings, cookies, folders, branches,
 * git refs, environment variables and tool names.
 */
const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  ...LINKS,
  [/com\.t3tools\.t3code/gi, FORK_APP_ID],
  [/(?:T3Tools\\{1,2})?(?<![A-Za-z])T3Code(?![a-z])/g, FORK_NAME],
  [/T3 Code/g, FORK_NAME],
  // German and Swedish join the name to the next word: T3-Code-Server, T3-trådar.
  [/(?<![\w.[@/-])T3-Code(?=-\p{L})/gu, FORK_NAME],
  [
    /(?<![\w.[@/-])T3(?=-(?:\p{Ll}|(?:Chat|Connect|Feedback|Home|Konto|Prozess|Server|Team|Threads?|Tools?|Vorg)(?!-Limit)))/gu,
    FORK_NAME,
  ],
  // The same words inside a regular expression literal.
  [/T3\\s\+Code/g, FORK_NAME],
  [/t3-code/g, FORK_ID],
  [/t3_(?:\\\?|\?)?code/g, FORK_ID],
  [/t3\[-_ ?\]\?code/g, FORK_ID],
  // Not a package name, nor a word a stylesheet or a build definition matches.
  [/(?<![@A-Za-z0-9]|data-|__)t3code(?![A-Za-z0-9])/g, FORK_ID],
  [new RegExp(`(?<![A-Za-z0-9])t3_(?=(?:${TOOLS})(?![a-z]))`, "g"), `${FORK_ID}_`],
  [/t3-(?=(?:thread|context|citation)\b)/g, `${FORK_ID}-`],
  [/T3(?=\.workflow\b)/g, FORK_NAME],
  [/refs\/t3\//g, `refs/${FORK_ID}/`],
  [/\.well-known\/t3\//g, `.well-known/${FORK_ID}/`],
  [/(?<![\w./-])t3\.json\b/g, `${FORK_ID}.json`],
  [/(?<![\w.-])\.t3(?=$|[/\\"'`)\s])/g, `.${FORK_ID}`],
  [/\b(?:sudo )?(?:npx|bunx) t3(?:@latest)?(?=[ `]|$)/g, FORK_ID],
  // The command, alone, in a path or with a version.
  [
    /(?<![\w@.\-$])t3(?=\.(?:cmd|exe|mjs)\b|\.(?=[\s`"']|$)|\\\.(?:exe|cmd|mjs)|@|:(?= )|\/(?= )|(?![\w\-./:@\\(]))/g,
    FORK_ID,
  ],
  [/(?<=\]|\/|\\n)t3(?=\(\?:\\\.exe\)|<\\?\/string>)/g, FORK_ID],
  // On its own, but not in a header (T3-Mode-Limit), a dotted name (T3.Env) or the company's name.
  [/(?<![\w.[@/-]|&)(?<!T3 )T3(?![\w-]|\.[A-Za-z]|::| Tools)/g, FORK_NAME],
  [/(?<=\\n)T3(?= )/g, FORK_NAME],
  // After a terminal colour code.
  [/(?<=\\x1b\[[\d;]*m)t3(?:code)?(?=\\x1b)/g, FORK_ID],
  [/\.codex-t3\b/g, `.codex-${FORK_ID}`],
];

const ENVIRONMENT_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?<![A-Za-z0-9_])T3CODE_(?!DESKTOP_UPDATE_REPOSITORY)/g, "CODEPENDENT_"],
  [/(?<![A-Za-z0-9_@])T3_(?=[A-Z])/g, "CODEPENDENT_"],
];

export const MENTIONS_UPSTREAM = /T3|t3|pingdotgg/;

const apply = (text: string, rules: ReadonlyArray<readonly [RegExp, string]>) =>
  rules.reduce((current, [from, to]) => current.replace(from, to), text);

export function forkText(text: string): string {
  if (!MENTIONS_UPSTREAM.test(text)) return text;
  const withEnvironment = apply(text, ENVIRONMENT_RULES);
  // Windows type definitions that a script refers back to by name.
  if (text.includes("Add-Type")) return withEnvironment.replaceAll("T3 Code", FORK_NAME);
  return apply(withEnvironment, RULES);
}
