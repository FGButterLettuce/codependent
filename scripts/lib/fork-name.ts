import type { Plugin } from "vite-plus";
import { parseSync } from "oxc-parser";

import { FORK_ID, forkText, MENTIONS_UPSTREAM } from "../../packages/shared/src/forkName.ts";

export * from "../../packages/shared/src/forkName.ts";

interface Node {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly [key: string]: unknown;
}

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && typeof (value as Node).type === "string";

/** Import paths name files, not the product. */
const MODULE_REFERENCES = new Set([
  "ImportDeclaration",
  "ExportAllDeclaration",
  "ExportNamedDeclaration",
  "ImportExpression",
  "TSImportType",
]);
const TEXT_NODES = new Set(["Literal", "TemplateElement", "JSXText"]);

/** `env.T3CODE_HOME` and `{ t3_thread_read: … }`: names that exist outside this code. */
const isPropertyName = (parent: Node | null, key: string | null) =>
  parent !== null &&
  parent.computed !== true &&
  (parent.type === "MemberExpression" ? key === "property" : key === "key");

/** `msg("…")` and msg`…`, which the desktop app looks up by a hash of upstream's words. */
const isMessage = (node: Node) => {
  const callee = node.type === "CallExpression" ? node.callee : node.tag;
  return isNode(callee) && callee.type === "Identifier" && callee.name === "msg";
};

/** Renames upstream inside the text of one module, leaving its code and comments alone. */
export function forkModule(
  code: string,
  fileName: string,
  options: { readonly keepMessages?: boolean } = {},
): string | null {
  if (!MENTIONS_UPSTREAM.test(code)) return null;
  const { program } = parseSync(fileName, code, { sourceType: "module" });
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const visit = (node: Node, parent: Node | null, key: string | null) => {
    if (options.keepMessages === true && isMessage(node)) return;
    if (key === "source" && parent !== null && MODULE_REFERENCES.has(parent.type)) return;
    if (TEXT_NODES.has(node.type)) {
      const before = code.slice(node.start, node.end);
      const text = forkText(before);
      if (text !== before) edits.push({ start: node.start, end: node.end, text });
      return;
    }
    if (node.type === "Identifier") {
      const before = code.slice(node.start, node.end);
      if (isPropertyName(parent, key) && /^(?:t3_[a-z_]+|T3(?:CODE)?_[A-Z0-9_]+)$/.test(before)) {
        const text = forkText(before);
        // `{ T3CODE_HOME }` names a variable as well, which keeps its own name.
        const suffix = parent?.shorthand === true ? `: ${before}` : "";
        if (text !== before) {
          edits.push({ start: node.start, end: node.end, text: text + suffix });
        }
      }
      return;
    }
    for (const [childKey, value] of Object.entries(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (isNode(child)) visit(child, node, childKey);
      } else if (isNode(value)) visit(value, node, childKey);
    }
  };
  visit(program as unknown as Node, null, null);
  if (edits.length === 0) return null;
  edits.sort((left, right) => right.start - left.start);
  let output = code;
  // A shorthand property is visited as key and value over the same range.
  let previousStart = Number.POSITIVE_INFINITY;
  for (const edit of edits) {
    if (edit.start === previousStart) continue;
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
    previousStart = edit.start;
  }
  return output;
}

const OWN_SOURCE = /[/\\](?:apps|packages)[/\\][^/\\]+[/\\](?:src|test)[/\\]/;
const SKIPPED_SOURCE = /[/\\](?:node_modules|_generated)[/\\]|[/\\]forkName\.ts$/;

/**
 * Makes the finished app call itself Codependent everywhere, to people and to the agents it runs.
 * The source keeps upstream's words, so its updates still merge.
 */
export function forkNamePlugin(options: { readonly keepMessages?: boolean } = {}): Plugin {
  return {
    name: "codependent:name",
    // The page reads the saved theme before the app loads, under the same renamed keys.
    transformIndexHtml: (html) => html.replaceAll('"t3code:', `"${FORK_ID}:`),
    transform: {
      // Translations are looked up by a hash of upstream's words, taken before this runs.
      order: null,
      handler(code, id) {
        const file = id.split("?", 1)[0]!;
        if (!OWN_SOURCE.test(file) || SKIPPED_SOURCE.test(file)) return null;
        if (/[/\\]translations[/\\][^/\\]+\.json$/.test(file)) {
          const renamed = forkText(code);
          return renamed === code ? null : { code: renamed, map: null };
        }
        if (!/\.[cm]?[jt]sx?$/.test(file)) return null;
        const renamed = forkModule(code, file, options);
        return renamed === null ? null : { code: renamed, map: null };
      },
    },
  };
}
