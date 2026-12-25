import { MessageId, RuntimeRequestId, ThreadId, withMessageSenderNote } from "@t3tools/contracts";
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

  it.effect("counts one pick per person and locks a settled vote", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      const messageId = MessageId.make("pictures");
      const board = room.events(sam, Effect.succeed([priya]), true).pipe(
        Stream.take(3),
        Stream.runCollect,
        Effect.map((events) => events[2]),
      );
      const ballot = {
        type: "ballot",
        threadId,
        messageId,
        pictures: ["little", "unhinged"],
      } as const;
      yield* room.change(sam, { type: "pick", messageId, picture: "little" });
      yield* room.change(sam, { ...ballot, state: "open" });
      yield* room.change(sam, { type: "pick", messageId, picture: "little" });
      yield* room.change(priya, { ...ballot, state: "open" });
      yield* room.change(sam, { type: "pick", messageId, picture: "unhinged" });
      yield* room.change(priya, { type: "pick", messageId, picture: "something else" });
      expect(yield* board).toMatchObject({
        type: "board",
        ballots: [{ messageId, picks: { host: "unhinged" } }],
      });
      yield* room.change(sam, { ...ballot, state: "settled" });
      yield* room.change(priya, { type: "pick", messageId, picture: "little" });
      expect(yield* board).toMatchObject({
        ballots: [{ picks: { host: "unhinged" }, settled: true }],
      });
      yield* room.change(sam, { ...ballot, state: "gone" });
      expect(yield* board).toMatchObject({ ballots: [] });
    }),
  );

  it.effect("shares out a list, and lets nobody take or tick someone else's job", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      const messageId = MessageId.make("message");
      const jobs = Effect.map(
        room.events(sam, Effect.succeed([priya]), true).pipe(Stream.take(3), Stream.runCollect),
        (events) => (events[2]?.type === "board" ? events[2].splits?.[0]?.jobs : undefined),
      );
      const split = { type: "split", threadId, messageId, jobs: ["Chrome", "Safari"] } as const;
      yield* room.change(sam, { ...split, state: "open" });
      yield* room.change(sam, { type: "job", messageId, job: 0, state: "mine" });
      yield* room.change(priya, { ...split, state: "open" });
      yield* room.change(priya, { type: "job", messageId, job: 0, state: "mine" });
      yield* room.change(priya, { type: "job", messageId, job: 0, state: "done" });
      yield* room.change(priya, { type: "job", messageId, job: 1, state: "done" });
      expect(yield* jobs).toEqual([{ text: "Chrome", by: "host" }, { text: "Safari" }]);
      yield* room.change(sam, { ...split, state: "rest" });
      yield* room.change(priya, { type: "job", messageId, job: 1, state: "done" });
      yield* room.change(sam, { type: "job", messageId, job: 0, state: "open" });
      expect(yield* jobs).toEqual([
        { text: "Chrome" },
        { text: "Safari", by: "agent", done: true },
      ]);
      yield* room.change(priya, { ...split, state: "gone" });
      expect(yield* jobs).toBeUndefined();
    }),
  );

  it.effect("keeps one ask per request, and sends none to an older client", () =>
    Effect.gen(function* () {
      const room = yield* Room.Room;
      const requestId = RuntimeRequestId.make("request");
      yield* room.change(priya, { type: "ask", threadId, requestId, to: "host" });
      const read = (board: boolean, count: number) =>
        room
          .events(sam, Effect.succeed([priya]), board)
          .pipe(Stream.take(count), Stream.runCollect);
      expect((yield* read(true, 3))[2]).toMatchObject({
        asks: [{ requestId, from: "member:priya", to: "host" }],
      });
      const older = yield* Effect.forkChild(read(false, 3));
      yield* Effect.yieldNow;
      yield* room.change(sam, { type: "ask", threadId, requestId, to: null });
      yield* room.change(sam, { type: "away", threadId, away: true });
      expect((yield* Fiber.join(older)).map((event) => event.type)).toEqual([
        "look",
        "live",
        "live",
      ]);
      yield* room.change(sam, { type: "away", threadId, away: false });
      expect((yield* read(true, 3))[2]).toMatchObject({ asks: [] });
    }),
  );
});
