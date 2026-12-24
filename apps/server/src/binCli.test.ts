import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as NetService from "@t3tools/shared/Net";
import * as Effect from "effect/Effect";
import type { Command } from "effect/cli";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as TestConsole from "effect/testing/TestConsole";

import { makeCli, runCliWith } from "./binCli.ts";

const CliTestLayer = Layer.mergeAll(
  NodeServices.layer,
  NodeCrypto.layer,
  NetService.layer,
  FetchHttpClient.layer,
);

it.effect("root help stubs describe each subcommand like the subcommand itself", () =>
  Effect.gen(function* () {
    const describe = (cli: Command.Command.Any) =>
      cli.subcommands
        .flatMap((group) => group.commands)
        .map(({ name, description, shortDescription }) => ({
          name,
          description,
          shortDescription,
        }));
    const stubs = describe(yield* makeCli({ args: [], cloudEnabled: true }));
    const loaded = describe(yield* makeCli({ cloudEnabled: true }));
    assert.deepStrictEqual(stubs, loaded);
  }),
);

it.effect("makeCli eagerly loads real subcommands for --wizard=true", () =>
  Effect.gen(function* () {
    const cli = yield* makeCli({ args: ["--wizard=true"] });
    const projectSubcommand = cli.subcommands
      .flatMap((group) => group.commands)
      .find((command) => command.name === "project");
    assert.isDefined(projectSubcommand);
    const nestedNames = projectSubcommand.subcommands.flatMap((group) =>
      group.commands.map((command) => command.name),
    );
    assert.include(nestedNames, "rename");
    assert.include(nestedNames, "remove");
  }),
);

it.effect("runCliWith renders full subcommand help for `t3 --help true project`", () =>
  Effect.gen(function* () {
    yield* runCliWith(["--help", "true", "project"], { version: "0.0.0" });
    const output = (yield* TestConsole.logLines).map(String).join("\n");

    assert.include(output, "t3 project");
    assert.include(output, "remove");
    assert.include(output, "rename");
  }).pipe(Effect.provide(Layer.merge(CliTestLayer, Layer.fresh(TestConsole.layer)))),
);

it.effect("has no command that installs upstream's release or reports to its team", () =>
  Effect.gen(function* () {
    const names = (yield* makeCli()).subcommands.flatMap((group) =>
      group.commands.map((command) => command.name),
    );
    for (const name of ["up", "update", "install", "uninstall", "service", "feedback", "triage"]) {
      assert.notInclude(names, name);
    }
  }),
);
