import { MessageId, RunId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { missedBetween } from "./whileOut";

const minute = 60_000;
const said = (
  id: string,
  at: number,
  from: string | null,
  options: { run?: string; text?: string; streaming?: boolean } = {},
) => ({
  kind: "message",
  message: {
    id: MessageId.make(id),
    role: from === null ? ("assistant" as const) : ("user" as const),
    text: options.text ?? id,
    runId: options.run === undefined ? null : RunId.make(options.run),
    streaming: options.streaming ?? false,
    createdAt: new Date(at * minute).toISOString(),
    ...(from === null
      ? {}
      : {
          context: {
            member: from === "host" ? { name: "Sam", host: true as const } : { name: from },
          },
        }),
  },
});
const between = (entries: ReadonlyArray<ReturnType<typeof said>>, since: number, until: number) =>
  missedBetween({
    entries,
    changes: [
      { runId: RunId.make("one"), files: [{ path: "a.ts" }, { path: "b.ts" }] },
      { runId: RunId.make("old"), files: [{ path: "c.ts" }] },
    ],
    you: "host",
    since: since * minute,
    until: until * minute,
  });

describe("missedBetween", () => {
  it("groups what was said by who said it, and counts a run of the agent once", () => {
    expect(
      between(
        [
          said("before", 1, "Priya"),
          said("first", 11, "Priya"),
          said("working", 12, null, { run: "one" }),
          said("answer", 13, null, { run: "one", text: "**Done.**\n\n```ts\ncode\n```" }),
          said("silent", 13.5, null, { run: "three", text: " " }),
          said("second", 14, "Priya"),
          said("live", 15, null, { run: "two", streaming: true }),
          said("after", 40, "Priya"),
        ],
        10,
        30,
      ),
    ).toEqual({
      count: 3,
      files: 2,
      voices: [
        { person: "member:priya", text: "second", firstMessageId: "first", count: 2 },
        { person: null, text: "Done.", firstMessageId: "answer", count: 1 },
      ],
    });
  });

  it("keeps quiet about one message after a short time away", () => {
    const entries = [said("one", 11, "Priya")];
    expect(between(entries, 10, 12)).toBeNull();
    expect(between(entries, 10, 30)?.count).toBe(1);
  });

  it("goes away once you say something", () => {
    const entries = [said("one", 11, "Priya"), said("mine", 31, "host")];
    expect(between(entries, 10, 30)).toBeNull();
  });

  it("starts after the last thing you wrote yourself on another device", () => {
    const entries = [said("a", 11, "Priya"), said("mine", 12, "host"), said("b", 13, "Priya")];
    expect(between(entries, 10, 30)?.voices).toMatchObject([{ firstMessageId: "b", count: 1 }]);
  });
});
