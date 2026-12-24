const { forkText, MENTIONS_UPSTREAM } = require("../../packages/shared/src/forkName.ts");

const OWN_SOURCE = /[/\\](?:apps|packages)[/\\][^/\\]+[/\\](?:src|test)[/\\]/;
const SKIPPED_SOURCE = /[/\\](?:node_modules|_generated)[/\\]|[/\\]forkName\.ts$/;
/** `env.T3CODE_HOME` and `{ t3_thread_read: … }`: names that exist outside this code. */
const OUTSIDE_NAME = /^(?:t3_[a-z_]+|T3(?:CODE)?_[A-Z0-9_]+)$/;

/**
 * `forkNamePlugin` in scripts/lib/fork-name.ts, for Metro. The server and web app are built with
 * those names, and some are part of how a phone talks to them.
 */
module.exports = function forkName({ types: t }) {
  const rename = (node, key) => {
    if (typeof node[key] === "string") node[key] = forkText(node[key]);
  };
  const isModuleName = (path) =>
    path.key === "source" ||
    (path.key === 0 &&
      path.listKey === "arguments" &&
      (path.parentPath.get("callee").isIdentifier({ name: "require" }) ||
        path.parentPath.get("callee").isImport()));
  const renameKey = (path, key) => {
    const { node } = path;
    if (node.computed || !t.isIdentifier(node[key]) || !OUTSIDE_NAME.test(node[key].name)) return;
    const name = forkText(node[key].name);
    if (name === node[key].name) return;
    node[key] = t.identifier(name);
    // `{ T3CODE_HOME }` names a variable as well, which keeps its own name.
    if (node.shorthand) node.shorthand = false;
  };
  const visitor = {
    StringLiteral(path) {
      if (isModuleName(path) || !MENTIONS_UPSTREAM.test(path.node.value)) return;
      rename(path.node, "value");
      delete path.node.extra;
    },
    TemplateElement(path) {
      rename(path.node.value, "raw");
      rename(path.node.value, "cooked");
    },
    JSXText(path) {
      rename(path.node, "value");
      delete path.node.extra;
    },
    RegExpLiteral(path) {
      rename(path.node, "pattern");
      delete path.node.extra;
    },
    "MemberExpression|OptionalMemberExpression"(path) {
      renameKey(path, "property");
    },
    "ObjectProperty|ObjectMethod|ClassProperty"(path) {
      renameKey(path, "key");
    },
  };
  return {
    name: "codependent-name",
    visitor: {
      // Translations are looked up by a hash of upstream's words, which GT's plugin takes when it
      // enters the program. Worklets and compiled components are made after this.
      Program(program, { filename }) {
        if (!filename || !OWN_SOURCE.test(filename) || SKIPPED_SOURCE.test(filename)) return;
        if (!MENTIONS_UPSTREAM.test(program.hub.file.code)) return;
        program.traverse(visitor);
      },
    },
  };
};
