import { ThreadId, withMessageSenderNote } from "@t3tools/contracts";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import * as ServerConfig from "../config.ts";
import * as Room from "./Room.ts";

const threadId = ThreadId.make("thread");
const sam = { name: "Sam", host: true } as const;
const priya = { name: "Priya" };

const layerTest = Room.layer.pipe(
  Layer.provideMerge(ServerConfig.layerTest(process.cwd(), { prefix: "room-test-" })),
  Layer.provideMerge(NodeServices.layer),
);

it.layer(layerTest)("Room", (it) => {
  it.effect("keeps words said while the agent is away until it hears them", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      yield* room.change(sam, { type: "away", threadId, away: true });
      const aside = room.messageContext(threadId);
      expect(aside).toEqual({ aside: true });
      yield* room.messageSent({ threadId, room: aside, name: "Priya", text: "it was me" });
      yield* room.change(priya, { type: "away", threadId, away: false });

      const called = room.messageContext(threadId);
      expect(called.missed).toEqual([{ name: "Priya", text: "it was me" }]);
      const read = withMessageSenderNote(
        { createdBy: "user", creationSource: "web", context: { member: sam, room: called } },
        "👏",
      );
      expect(read).toContain('"Priya": "it was me"');
      expect(read.endsWith('[Codependent group chat: "Sam" sent this message.]\n\n👏')).toBe(true);

      yield* room.messageSent({ threadId, room: called, name: "Sam", text: "👏" });
      expect(room.messageContext(threadId).missed).toBeUndefined();
    }),
  );

  it.effect("starts again from what it saved", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      yield* room.change(priya, { type: "look", look: { color: "teal", picture: null } });
      const restarted = yield* Room.make;
      const [look] = yield* restarted
        .events(sam, Effect.succeed([priya]))
        .pipe(Stream.take(1), Stream.runCollect);
      expect(look).toMatchObject({
        you: "host",
        people: [
          { key: "host", color: null },
          { key: "member:priya", color: "teal" },
        ],
      });
    }),
  );

  it.effect("shows who types, and forgets them when they disconnect", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      const live = yield* room.events(sam, Effect.succeed([])).pipe(
        Stream.filter((event) => event.type === "live"),
        Stream.take(4),
        Stream.runCollect,
        Effect.forkChild({ startImmediately: true }),
      );
      yield* Effect.yieldNow;
      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* room.join("connection", priya);
          yield* room.setActivity("connection", { clientId: "tab", threadId, typing: true });
        }),
      );
      const events = yield* Fiber.join(live);
      expect(events.map((event) => event.online.map((person) => person.typing))).toEqual([
        [],
        [[]],
        [[threadId]],
        [],
      ]);
    }),
  );

  it.effect("tells the agent its subagents by name, and a subagent its own", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      const child = {
        id: "node:1",
        childThreadId: "thread:child",
        title: "Gherkin: read it",
        prompt: "",
      };
      const { helpers, helperNames } = room.messageContext(threadId, {
        isSubagent: false,
        title: "Main",
        subagents: [child],
      });
      const own = room.messageContext("thread:child", {
        isSubagent: true,
        title: "Gherkin: read it",
        subagents: [],
      });
      expect(helpers).toEqual([{ name: "Gherkin", task: "read it" }]);
      expect(own.agent?.name).toBe("Gherkin");
      expect(helperNames).not.toContain("Gherkin");
    }),
  );
});
