import {
  DEFAULT_ROOM_AGENT,
  DEFAULT_ROOM_WALLPAPER,
  type MemberMessageAttribution,
  RoomAgent,
  type RoomActivity,
  type RoomAsk,
  RoomBallot,
  type RoomChange,
  RoomError,
  type RoomEvent,
  RoomLook,
  RoomSplit,
  ROOM_AGENT_KEY,
  type RoomMessageContext,
  roomHelper,
  roomHelperId,
  roomThreadAgent,
  roomPersonKey,
  RoomWallpaper,
  spareHelperNames,
  ThreadId,
} from "@t3tools/contracts";
import { writeFileStringAtomically } from "@t3tools/shared/atomicWrite";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as PubSub from "effect/PubSub";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";

import * as ServerConfig from "../config.ts";

const MISSED_MESSAGES_MAX = 40;
const MISSED_TEXT_MAX_CHARS = 2_000;
const HELPERS_MAX = 20;
const BALLOTS_MAX = 100;
const ASKS_MAX = 50;
const SPLITS_MAX = 100;
const HELPER_TASK_MAX_CHARS = 120;

const RoomFile = Schema.Struct({
  version: Schema.Literal(1),
  looks: Schema.Record(Schema.String, RoomLook),
  agent: RoomAgent,
  wallpaper: RoomWallpaper,
  /** Threads the agent is away from, by who sent it away. */
  away: Schema.Record(Schema.String, Schema.Struct({ by: Schema.String })),
  /** What the agent has yet to hear, per thread. */
  missed: Schema.Record(
    Schema.String,
    Schema.Array(Schema.Struct({ name: Schema.String, text: Schema.String })),
  ),
  /** Oldest first. A file from before there were votes has none. */
  ballots: Schema.optionalKey(Schema.Array(RoomBallot)),
  /** Oldest first. */
  splits: Schema.optionalKey(Schema.Array(RoomSplit)),
});
type RoomFile = typeof RoomFile.Type;
const RoomFileJson = Schema.fromJsonString(RoomFile);
const decodeRoomFile = Schema.decodeUnknownEffect(RoomFileJson);
const encodeRoomFile = Schema.encodeEffect(RoomFileJson);

const EMPTY_ROOM: RoomFile = {
  version: 1,
  looks: {},
  agent: DEFAULT_ROOM_AGENT,
  wallpaper: DEFAULT_ROOM_WALLPAPER,
  away: {},
  missed: {},
};

interface Presence {
  readonly person: MemberMessageAttribution;
  readonly activities: Map<
    string,
    { readonly threadId: ThreadId | null; readonly typing: boolean }
  >;
}

type RoomSignal = "look" | "live" | "board" | Extract<RoomEvent, { readonly type: "scene" }>;

const without = <T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([entry]) => entry !== key));

export class Room extends Context.Service<
  Room,
  {
    /** Marks this connection as online until the enclosing scope closes. */
    readonly join: (
      connectionId: string,
      person: MemberMessageAttribution,
    ) => Effect.Effect<void, never, Scope.Scope>;
    /** The room now, then every change. `people` is everyone who may enter, here or not. */
    readonly events: <E, R>(
      you: MemberMessageAttribution,
      people: Effect.Effect<ReadonlyArray<MemberMessageAttribution>, E, R>,
      /** Whether this client knows votes and asks. */
      board?: boolean,
    ) => Stream.Stream<RoomEvent, E, R>;
    /** Tells everyone to read the list of people again. */
    readonly peopleChanged: Effect.Effect<void>;
    readonly change: (
      person: MemberMessageAttribution,
      change: RoomChange,
    ) => Effect.Effect<void, RoomError>;
    readonly setActivity: (connectionId: string, activity: RoomActivity) => Effect.Effect<void>;
    /** What the room adds to a message a person is about to send to `threadId`. */
    readonly messageContext: (
      threadId: string | undefined,
      thread?: {
        readonly isSubagent: boolean;
        readonly title: string;
        /** Oldest first. */
        readonly subagents: ReadonlyArray<
          Parameters<typeof roomHelperId>[0] & {
            readonly title: string | null;
            readonly prompt: string;
          }
        >;
      },
    ) => RoomMessageContext;
    /** Call once the message is accepted: the agent has now heard, or missed, those words. */
    readonly messageSent: (input: {
      readonly threadId: string;
      readonly room: RoomMessageContext;
      readonly name: string;
      readonly text: string;
    }) => Effect.Effect<void>;
  }
>()("t3/room/Room") {}

export const make = Effect.gen(function* () {
  const config = yield* ServerConfig.ServerConfig;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const filePath = path.join(config.stateDir, "room.json");
  const signals = yield* PubSub.unbounded<RoomSignal>();
  const saving = yield* Semaphore.make(1);
  const present = new Map<string, Presence>();
  // A request does not outlive the server that holds it, so neither does an ask about it.
  let asks: ReadonlyArray<RoomAsk> = [];

  let room: RoomFile = yield* fs.exists(filePath).pipe(
    Effect.flatMap((exists) =>
      exists
        ? fs.readFileString(filePath).pipe(Effect.flatMap(decodeRoomFile))
        : Effect.succeed(EMPTY_ROOM),
    ),
    Effect.tapError((cause) =>
      Effect.logWarning("Could not read the room; starting fresh.", cause),
    ),
    Effect.orElseSucceed(() => EMPTY_ROOM),
  );

  const save = (update: (current: RoomFile) => RoomFile) =>
    saving.withPermits(1)(
      Effect.gen(function* () {
        const next = update(room);
        if (next === room) return;
        yield* writeFileStringAtomically({ filePath, contents: yield* encodeRoomFile(next) }).pipe(
          Effect.provideService(FileSystem.FileSystem, fs),
          Effect.provideService(Path.Path, path),
        );
        room = next;
      }),
    );

  const signal = (value: RoomSignal) => PubSub.publish(signals, value).pipe(Effect.asVoid);

  const liveEvent = (): RoomEvent => {
    const online = new Map<
      string,
      { name: string; viewing: Set<ThreadId>; typing: Set<ThreadId> }
    >();
    for (const { person, activities } of present.values()) {
      const key = roomPersonKey(person);
      const entry = online.get(key) ?? {
        name: person.name,
        viewing: new Set<ThreadId>(),
        typing: new Set<ThreadId>(),
      };
      online.set(key, entry);
      for (const { threadId, typing } of activities.values()) {
        if (threadId === null) continue;
        entry.viewing.add(threadId);
        if (typing) entry.typing.add(threadId);
      }
    }
    return {
      type: "live",
      online: [...online].map(([key, { name, viewing, typing }]) => ({
        key,
        name,
        viewing: [...viewing],
        typing: [...typing],
      })),
      away: Object.entries(room.away).map(([threadId, { by }]) => ({
        threadId: ThreadId.make(threadId),
        by,
      })),
    };
  };

  const lookEvent = (
    you: MemberMessageAttribution,
    people: ReadonlyArray<MemberMessageAttribution>,
  ): RoomEvent => {
    const everyone = new Map(
      [you, ...people].map((person) => [roomPersonKey(person), person] as const),
    );
    return {
      type: "look",
      you: roomPersonKey(you),
      people: [...everyone].map(([key, person]) => ({
        key,
        ...person,
        ...(room.looks[key] ?? { color: null, picture: null }),
      })),
      agent: room.agent,
      wallpaper: room.wallpaper,
    };
  };

  return Room.of({
    join: Effect.fn("Room.join")((connectionId, person) =>
      Effect.acquireRelease(
        Effect.suspend(() => {
          present.set(connectionId, { person, activities: new Map() });
          return signal("live");
        }),
        () =>
          Effect.suspend(() => {
            present.delete(connectionId);
            return signal("live");
          }),
      ).pipe(Effect.asVoid),
    ),
    events: <E, R>(
      you: MemberMessageAttribution,
      people: Effect.Effect<ReadonlyArray<MemberMessageAttribution>, E, R>,
      board = false,
    ) =>
      Stream.unwrap(
        Effect.gen(function* () {
          const changes = yield* PubSub.subscribe(signals);
          const read = (value: RoomSignal): Effect.Effect<RoomEvent, E, R> =>
            value === "look"
              ? people.pipe(Effect.map((list) => lookEvent(you, list)))
              : Effect.sync(() =>
                  value === "live"
                    ? liveEvent()
                    : value === "board"
                      ? {
                          type: "board",
                          ballots: room.ballots ?? [],
                          asks,
                          splits: room.splits ?? [],
                        }
                      : value,
                );
          // Pictures are large, so a look that did not change is not sent again.
          let sentLook = "";
          return Stream.fromIterable<RoomSignal>(["look", "live", "board"]).pipe(
            Stream.concat(Stream.fromSubscription(changes)),
            Stream.filter((value) => board || value !== "board"),
            Stream.mapEffect(read),
            Stream.filter((event) => {
              if (event.type !== "look") return true;
              const next = JSON.stringify(event);
              if (next === sentLook) return false;
              sentLook = next;
              return true;
            }),
          );
        }),
      ),
    peopleChanged: signal("look"),
    change: Effect.fn("Room.change")(
      function* (person, change) {
        if (change.type === "away") {
          const { threadId, away } = change;
          if (away === (room.away[threadId] !== undefined)) return;
          yield* save((current) => ({
            ...current,
            away: away
              ? { ...current.away, [threadId]: { by: person.name } }
              : without(current.away, threadId),
          }));
          yield* signal("live");
          return yield* signal({
            type: "scene",
            scene: away ? "leaves" : "returns",
            threadId,
            by: person.name,
          });
        }
        if (change.type === "ask") {
          const { threadId, requestId, to } = change;
          const others = asks.filter((ask) => ask.requestId !== requestId);
          if (to === null && others.length === asks.length) return;
          asks =
            to === null
              ? others
              : [...others, { threadId, requestId, from: roomPersonKey(person), to }].slice(
                  -ASKS_MAX,
                );
          return yield* signal("board");
        }
        if (change.type === "ballot" || change.type === "pick") {
          yield* save((current) => {
            const ballots = current.ballots ?? [];
            const known = ballots.find((ballot) => ballot.messageId === change.messageId);
            const replace = (next: RoomBallot): RoomFile => ({
              ...current,
              ballots: ballots.map((ballot) => (ballot === known ? next : ballot)),
            });
            if (change.type === "ballot") {
              const { threadId, messageId, pictures, state } = change;
              if (state === "gone") {
                return known === undefined
                  ? current
                  : { ...current, ballots: ballots.filter((ballot) => ballot !== known) };
              }
              if (state === "settled") {
                return known === undefined ? current : replace({ ...known, settled: true });
              }
              // Two people can open the same vote at once.
              if (known !== undefined) return current;
              const opened = { threadId, messageId, pictures, picks: {} };
              return { ...current, ballots: [...ballots, opened].slice(-BALLOTS_MAX) };
            }
            const { picture } = change;
            if (known === undefined || known.settled) return current;
            if (picture !== null && !known.pictures.includes(picture)) return current;
            const picks = without(known.picks, roomPersonKey(person));
            if (picture !== null) picks[roomPersonKey(person)] = picture;
            return replace({ ...known, picks });
          });
          return yield* signal("board");
        }
        if (change.type === "split" || change.type === "job") {
          yield* save((current) => {
            const splits = current.splits ?? [];
            const known = splits.find((split) => split.messageId === change.messageId);
            const withJobs = (jobs: RoomSplit["jobs"]): RoomFile => ({
              ...current,
              splits: splits.map((split) => (split === known ? { ...split, jobs } : split)),
            });
            if (change.type === "split") {
              const { threadId, messageId, jobs, state } = change;
              if (state === "open") {
                // Two people can split the same list at once.
                if (known !== undefined) return current;
                const opened = { threadId, messageId, jobs: jobs.map((text) => ({ text })) };
                return { ...current, splits: [...splits, opened].slice(-SPLITS_MAX) };
              }
              if (known === undefined) return current;
              return state === "gone"
                ? { ...current, splits: splits.filter((split) => split !== known) }
                : withJobs(
                    known.jobs.map((job) =>
                      job.by === undefined ? { ...job, by: ROOM_AGENT_KEY } : job,
                    ),
                  );
            }
            const job = known?.jobs[change.job];
            if (known === undefined || job === undefined) return current;
            const you = roomPersonKey(person);
            const free = job.by === undefined;
            // The agent cannot tick a box, so anyone does that for it.
            const yours = job.by === you || job.by === ROOM_AGENT_KEY;
            if (change.state === "mine" ? !free && job.by !== you : !yours) return current;
            const { text } = job;
            const next =
              change.state === "open"
                ? { text }
                : change.state === "mine"
                  ? { text, by: you }
                  : { ...job, done: true as const };
            return withJobs(known.jobs.map((entry) => (entry === job ? next : entry)));
          });
          return yield* signal("board");
        }
        yield* save((current) =>
          change.type === "look"
            ? { ...current, looks: { ...current.looks, [roomPersonKey(person)]: change.look } }
            : change.type === "agent"
              ? { ...current, agent: change.agent }
              : { ...current, wallpaper: change.wallpaper },
        );
        yield* signal("look");
      },
      Effect.mapError(
        (cause) => new RoomError({ message: "The change could not be saved.", cause }),
      ),
    ),
    // Runs on every pause in typing, so it has no span of its own.
    setActivity: Effect.fnUntraced(function* (connectionId, { clientId, threadId, typing }) {
      const presence = present.get(connectionId);
      if (presence === undefined) return;
      const known = presence.activities.get(clientId);
      if (known?.threadId === threadId && known.typing === typing) return;
      if (threadId === null) presence.activities.delete(clientId);
      else presence.activities.set(clientId, { threadId, typing });
      yield* signal("live");
    }),
    messageContext: (threadId, thread) => {
      if (threadId !== undefined && room.away[threadId] !== undefined) return { aside: true };
      const missed = threadId === undefined ? undefined : room.missed[threadId];
      const { name, style } =
        threadId !== undefined && thread?.isSubagent
          ? roomHelper(threadId, thread.title)
          : threadId === undefined
            ? room.agent
            : roomThreadAgent(room.agent, threadId);
      const helpers = (thread?.subagents ?? []).map((subagent) => {
        const helper = roomHelper(roomHelperId(subagent), subagent.title);
        const task = helper.task || subagent.prompt.trim();
        return { name: helper.name, task: task.slice(0, HELPER_TASK_MAX_CHARS) };
      });
      const helperNames = spareHelperNames(threadId ?? "", [
        name,
        ...helpers.map((helper) => helper.name),
      ]);
      return {
        agent: { name, style },
        helperNames,
        ...(helpers.length === 0 ? {} : { helpers: helpers.slice(-HELPERS_MAX) }),
        ...(missed === undefined ? {} : { missed }),
      };
    },
    messageSent: Effect.fn("Room.messageSent")(
      function* ({ threadId, room: sent, name, text }) {
        if (sent.aside) {
          const said = { name, text: text.slice(0, MISSED_TEXT_MAX_CHARS) };
          yield* save((current) => ({
            ...current,
            missed: {
              ...current.missed,
              [threadId]: [...(current.missed[threadId] ?? []), said].slice(-MISSED_MESSAGES_MAX),
            },
          }));
        } else if (sent.missed !== undefined) {
          const heard = sent.missed;
          yield* save((current) => {
            // Someone may have said more since this message was put together.
            const left = (current.missed[threadId] ?? []).filter((said) => !heard.includes(said));
            const rest = without(current.missed, threadId);
            return { ...current, missed: left.length === 0 ? rest : { ...rest, [threadId]: left } };
          });
        }
      },
      Effect.catchCause((cause) => Effect.logWarning("Could not save the room.", cause)),
    ),
  });
});

export const layer = Layer.effect(Room, make);
