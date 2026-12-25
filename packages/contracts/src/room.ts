import * as Schema from "effect/Schema";

import {
  MessageId,
  NonNegativeInt,
  RuntimeRequestId,
  ThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";

/**
 * The room is what everyone sharing one computer sees around their threads: who is here, how each
 * person looks, how the agent looks and talks, and the wallpaper.
 */

export const ROOM_COLORS = [
  "red",
  "orange",
  "amber",
  "lime",
  "green",
  "teal",
  "sky",
  "indigo",
  "violet",
  "pink",
] as const;
export const RoomColor = Schema.Literals(ROOM_COLORS);
export type RoomColor = typeof RoomColor.Type;

const ROOM_NAME_MAX_LENGTH = 40;
/** Clients shrink a face to this many pixels a side before they send it. */
export const ROOM_FACE_SIZE = 160;
export const ROOM_FACE_MAX_CHARS = 90_000;
export const ROOM_WALLPAPER_MAX_CHARS = 900_000;

// Only raster images: an SVG could carry scripts or load something else.
const PICTURE = /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
const RoomFacePicture = Schema.String.check(
  Schema.isMaxLength(ROOM_FACE_MAX_CHARS),
  Schema.isPattern(PICTURE),
);
const RoomWallpaperPicture = Schema.String.check(
  Schema.isMaxLength(ROOM_WALLPAPER_MAX_CHARS),
  Schema.isPattern(PICTURE),
);

export const RoomLook = Schema.Struct({
  color: Schema.NullOr(RoomColor),
  picture: Schema.NullOr(RoomFacePicture),
});
export type RoomLook = typeof RoomLook.Type;

export const RoomPerson = Schema.Struct({
  key: TrimmedNonEmptyString,
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(ROOM_NAME_MAX_LENGTH)),
  /** Set for the person whose computer this is. */
  host: Schema.optionalKey(Schema.Literal(true)),
  ...RoomLook.fields,
});
export type RoomPerson = typeof RoomPerson.Type;

/** One person's key. A host can change their name, so the host is not known by it. */
export const roomPersonKey = (person: {
  readonly name: string;
  readonly host?: true | undefined;
}): string => (person.host === true ? "host" : `member:${person.name.toLowerCase()}`);

export const ROOM_AGENT_STYLES = ["butler", "intern", "grump", "hype", "plain"] as const;
export const RoomAgentStyle = Schema.Literals(ROOM_AGENT_STYLES);
export type RoomAgentStyle = typeof RoomAgentStyle.Type;

/** What an agent looks like, with the color its name takes. Its style is how it talks. */
export const ROOM_AGENT_CHARACTER_COLORS = {
  grit: "amber",
  peep: "red",
  huff: "lime",
  snooze: "teal",
  chief: "orange",
  glint: "indigo",
  scrappy: "orange",
  drip: "teal",
  mono: "violet",
  pop: "pink",
  smooch: "teal",
  gloom: "indigo",
  loop: "pink",
  slick: "amber",
  echo: "violet",
  snip: "teal",
  yolk: "orange",
  flint: "sky",
  pip: "red",
  brace: "pink",
  frost: "sky",
  kettle: "red",
  dot: "amber",
  trio: "lime",
} as const satisfies Record<string, RoomColor>;
export type RoomAgentCharacter = keyof typeof ROOM_AGENT_CHARACTER_COLORS;
export const ROOM_AGENT_CHARACTERS = Object.keys(
  ROOM_AGENT_CHARACTER_COLORS,
) as ReadonlyArray<RoomAgentCharacter>;

const STYLE_CHARACTER: Record<RoomAgentStyle, RoomAgentCharacter> = {
  butler: "chief",
  intern: "brace",
  grump: "huff",
  hype: "yolk",
  plain: "grit",
};

/** The look someone picked, or the one that goes with how the agent talks. */
export const roomAgentCharacter = (
  agent: Pick<RoomAgent, "style" | "character">,
): RoomAgentCharacter =>
  ROOM_AGENT_CHARACTERS.find((character) => character === agent.character) ??
  STYLE_CHARACTER[agent.style];

export const RoomAgent = Schema.Struct({
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(ROOM_NAME_MAX_LENGTH)),
  style: RoomAgentStyle,
  /** Any name, so a computer on another version with other characters can still be joined. */
  character: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(20))),
  color: RoomColor,
  /** Replaces the drawn face. */
  picture: Schema.NullOr(RoomFacePicture),
});
export type RoomAgent = typeof RoomAgent.Type;

export const DEFAULT_ROOM_AGENT: RoomAgent = {
  name: "Jenkins",
  style: "butler",
  color: "orange",
  picture: null,
};

// Things rather than people's names, so a helper is never mistaken for someone in the room.
const HELPER_NAMES = [
  "Acorn",
  "Almond",
  "Anchovy",
  "Apricot",
  "Badger",
  "Bagel",
  "Bamboo",
  "Banjo",
  "Basil",
  "Beanie",
  "Beetroot",
  "Biscuit",
  "Bobbin",
  "Bongo",
  "Bonsai",
  "Bramble",
  "Brioche",
  "Bumble",
  "Cabbage",
  "Cactus",
  "Caramel",
  "Cashew",
  "Chai",
  "Cheddar",
  "Chestnut",
  "Chutney",
  "Cinnamon",
  "Cobble",
  "Coconut",
  "Cosmo",
  "Cricket",
  "Crouton",
  "Crumble",
  "Crumpet",
  "Cumin",
  "Cupcake",
  "Custard",
  "Dandelion",
  "Dimple",
  "Dingo",
  "Dizzy",
  "Dumpling",
  "Eclair",
  "Falafel",
  "Fern",
  "Fiddle",
  "Fidget",
  "Fizz",
  "Flapjack",
  "Fondue",
  "Fudge",
  "Fuzzy",
  "Gecko",
  "Gherkin",
  "Gizmo",
  "Gnocchi",
  "Goose",
  "Granola",
  "Gravy",
  "Guava",
  "Gumbo",
  "Hashbrown",
  "Hazelnut",
  "Hiccup",
  "Honeycomb",
  "Hopscotch",
  "Hotpot",
  "Hummus",
  "Iggy",
  "Jalapeno",
  "Jellybean",
  "Jinx",
  "Juniper",
  "Kazoo",
  "Kebab",
  "Kelp",
  "Kettle",
  "Kimchi",
  "Kiwi",
  "Koala",
  "Lemur",
  "Lentil",
  "Lychee",
  "Macaron",
  "Mango",
  "Maple",
  "Marmalade",
  "Marzipan",
  "Matcha",
  "Meatball",
  "Meringue",
  "Mittens",
  "Mocha",
  "Mochi",
  "Moss",
  "Muffin",
  "Mustard",
  "Nacho",
  "Narwhal",
  "Newt",
  "Nibbles",
  "Noodle",
  "Nougat",
  "Nugget",
  "Nutmeg",
  "Oatmeal",
  "Olive",
  "Omelette",
  "Onion",
  "Origami",
  "Otter",
  "Pancake",
  "Papaya",
  "Paprika",
  "Parsnip",
  "Pebble",
  "Pecan",
  "Peanut",
  "Penguin",
  "Pepper",
  "Peppermint",
  "Pickle",
  "Pierogi",
  "Pigeon",
  "Pistachio",
  "Plum",
  "Pogo",
  "Popcorn",
  "Porridge",
  "Potato",
  "Pretzel",
  "Pudding",
  "Puffin",
  "Pumpkin",
  "Quiche",
  "Quokka",
  "Rabbit",
  "Radish",
  "Raisin",
  "Ravioli",
  "Relish",
  "Rhubarb",
  "Risotto",
  "Saffron",
  "Samosa",
  "Sardine",
  "Scone",
  "Scooter",
  "Sesame",
  "Sherbet",
  "Shortcake",
  "Snorkel",
  "Sorbet",
  "Spatula",
  "Sprocket",
  "Sprout",
  "Spud",
  "Squid",
  "Squiggle",
  "Strudel",
  "Sushi",
  "Taco",
  "Tadpole",
  "Tamarind",
  "Teacup",
  "Thistle",
  "Tiramisu",
  "Toffee",
  "Tofu",
  "Tomato",
  "Toucan",
  "Tricycle",
  "Truffle",
  "Tugboat",
  "Tumbleweed",
  "Turnip",
  "Twiglet",
  "Ukulele",
  "Velcro",
  "Waffle",
  "Walnut",
  "Wasabi",
  "Wobble",
  "Wombat",
  "Wonton",
  "Yam",
  "Yodel",
  "Yoyo",
  "Zigzag",
  "Zucchini",
] as const;
const SPARE_HELPER_NAMES = 8;
// A step that shares no factor with the length visits every name, and not in alphabetical order.
const HELPER_NAME_ORDER: ReadonlyArray<string> = HELPER_NAMES.map(
  (_, index) => HELPER_NAMES[(index * 83) % HELPER_NAMES.length]!,
);

/** What names a subagent everywhere: its own thread once it has one. */
export const roomHelperId = (subagent: {
  readonly id: string;
  readonly childThreadId: string | null;
  readonly remoteChild?: { readonly threadId: string } | undefined;
}): string => subagent.childThreadId ?? subagent.remoteChild?.threadId ?? subagent.id;

const HELPER_NAME_BY_WORD = new Map(HELPER_NAMES.map((name) => [name.toLowerCase(), name]));

/**
 * A subagent's title as people read it. Codex titles are task paths, so `/root/waffle_read_tests`
 * becomes "Waffle: Read Tests".
 */
export function subagentDisplayTitle(title: string): string {
  const displayTitle = title.replace(/^Subagent:\s*/i, "");
  const path = /^\/root\/(?:[^/]+\/)*([^/]+)\/?$/u.exec(displayTitle);
  if (path === null) return displayTitle;
  const words = path[1]!
    .replace(/[_\s]+/gu, " ")
    .trim()
    .replace(/(^|\s)\S/gu, (letter) => letter.toUpperCase());
  const [first = "", ...rest] = words.split(" ");
  const name = HELPER_NAME_BY_WORD.get(first.toLowerCase());
  if (name !== undefined && rest.length > 0) return `${name}: ${rest.join(" ")}`;
  return words || displayTitle;
}

/** Splits "Waffle: read the tests", or "Waffle · read the tests", into the name the agent gave and the task. */
function splitHelperTitle(title: string | null | undefined): {
  readonly name: string | null;
  readonly task: string;
} {
  const shown = subagentDisplayTitle(title ?? "").trim();
  const match = /^([A-Za-z]+)(?:\s*[:·]\s*(.*))?$/su.exec(shown);
  const name = match === null ? undefined : HELPER_NAME_BY_WORD.get(match[1]!.toLowerCase());
  return name === undefined ? { name: null, task: shown } : { name, task: match![2] ?? "" };
}

function helperHash(id: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index++) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 0x01000193);
  }
  // Ids can share all but their last characters; this spreads such a small change over every bit.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * A subagent's name, face and task. The agent names it at the start of its title; one it did not
 * name gets a name from its id. The face belongs to the name, so everyone sees the same one.
 */
export function roomHelper(
  id: string,
  title?: string | null,
): RoomAgent & { readonly character: RoomAgentCharacter; readonly task: string } {
  const given = splitHelperTitle(title);
  const name = given.name ?? HELPER_NAMES[helperHash(id) % HELPER_NAMES.length]!;
  // Names offered one after another get different characters until all have been used.
  const place = HELPER_NAME_ORDER.indexOf(name);
  const character = ROOM_AGENT_CHARACTERS[place % ROOM_AGENT_CHARACTERS.length]!;
  return {
    name,
    character,
    color: ROOM_AGENT_CHARACTER_COLORS[character],
    style: "plain",
    picture: null,
    task: given.task,
  };
}

/** Who answers in a thread: someone of its own, until the room dresses up one agent for them all. */
export function roomThreadAgent(agent: RoomAgent, threadId: string): RoomAgent {
  const dressed =
    agent.name !== DEFAULT_ROOM_AGENT.name ||
    agent.style !== DEFAULT_ROOM_AGENT.style ||
    agent.character !== undefined ||
    agent.picture !== null;
  if (dressed) return agent;
  const { name, character, color } = roomHelper(threadId);
  return { name, character, color, style: agent.style, picture: null };
}

/** One line for places that only take text. */
export function roomHelperTitle(id: string, title: string | null | undefined): string {
  const { name, task } = roomHelper(id, title);
  return task === "" ? name : `${name} · ${task}`;
}

/** Names the agent can give the next subagents of a thread. */
export function spareHelperNames(threadId: string, taken: ReadonlyArray<string>): string[] {
  const start = helperHash(threadId) % HELPER_NAME_ORDER.length;
  return [...HELPER_NAME_ORDER.slice(start), ...HELPER_NAME_ORDER.slice(0, start)]
    .filter((name) => !taken.includes(name))
    .slice(0, SPARE_HELPER_NAMES);
}

export const ROOM_WALLPAPERS = ["doodles", "plain", "picture"] as const;
export const RoomWallpaper = Schema.Struct({
  pattern: Schema.Literals(ROOM_WALLPAPERS),
  color: Schema.NullOr(RoomColor),
  picture: Schema.NullOr(RoomWallpaperPicture),
});
export type RoomWallpaper = typeof RoomWallpaper.Type;

export const DEFAULT_ROOM_WALLPAPER: RoomWallpaper = {
  pattern: "doodles",
  color: null,
  picture: null,
};

export const RoomAway = Schema.Struct({
  threadId: ThreadId,
  /** Who sent the agent away. */
  by: Schema.String,
});
export type RoomAway = typeof RoomAway.Type;

export const RoomPresence = Schema.Struct({
  key: TrimmedNonEmptyString,
  name: TrimmedNonEmptyString,
  /** The threads this person has open, on any of their devices. */
  viewing: Schema.Array(ThreadId),
  typing: Schema.Array(ThreadId),
});
export type RoomPresence = typeof RoomPresence.Type;

export const ROOM_BALLOT_MIN_PICTURES = 2;
export const ROOM_BALLOT_MAX_PICTURES = 4;
const RoomPictureId = TrimmedNonEmptyString.check(Schema.isMaxLength(200));

/** A vote between the pictures of one message. */
export const RoomBallot = Schema.Struct({
  threadId: ThreadId,
  messageId: MessageId,
  /** Picture ids, in the order the message shows them. */
  pictures: Schema.Array(RoomPictureId).check(
    Schema.isMinLength(ROOM_BALLOT_MIN_PICTURES),
    Schema.isMaxLength(ROOM_BALLOT_MAX_PICTURES),
  ),
  /** The picture each person picked, by their key. */
  picks: Schema.Record(Schema.String, RoomPictureId),
  /** The agent was told the result, so nobody can change it. */
  settled: Schema.optionalKey(Schema.Literal(true)),
});
export type RoomBallot = typeof RoomBallot.Type;

/** Someone wants one person to look at what the agent asks before it is answered. */
export const RoomAsk = Schema.Struct({
  threadId: ThreadId,
  requestId: RuntimeRequestId,
  /** Keys of who asked and who is asked. */
  from: TrimmedNonEmptyString,
  to: TrimmedNonEmptyString,
});
export type RoomAsk = typeof RoomAsk.Type;

export const ROOM_SPLIT_MIN_JOBS = 2;
export const ROOM_SPLIT_MAX_JOBS = 12;
export const ROOM_JOB_MAX_CHARS = 300;
const RoomJobText = TrimmedNonEmptyString.check(Schema.isMaxLength(ROOM_JOB_MAX_CHARS));

/** Who has a job when it is the agent. People's keys never look like this. */
export const ROOM_AGENT_KEY = "agent";

/** A list in one message, shared out between the people in the room and the agent. */
export const RoomSplit = Schema.Struct({
  threadId: ThreadId,
  messageId: MessageId,
  /** In the order the message lists them. */
  jobs: Schema.Array(
    Schema.Struct({
      text: RoomJobText,
      /** The key of who took it. */
      by: Schema.optionalKey(TrimmedNonEmptyString),
      done: Schema.optionalKey(Schema.Literal(true)),
    }),
  ).check(Schema.isMinLength(ROOM_SPLIT_MIN_JOBS), Schema.isMaxLength(ROOM_SPLIT_MAX_JOBS)),
});
export type RoomSplit = typeof RoomSplit.Type;
export type RoomJob = RoomSplit["jobs"][number];

/** The pictures with the most picks. More than one is a tie, none means nobody picked. */
export function roomBallotLeaders(ballot: Pick<RoomBallot, "pictures" | "picks">): string[] {
  const picks = Object.values(ballot.picks);
  const count = (picture: string) => picks.filter((pick) => pick === picture).length;
  const most = Math.max(...ballot.pictures.map(count));
  return most === 0 ? [] : ballot.pictures.filter((picture) => count(picture) === most);
}

/** Pictures travel only in `look`, which changes rarely; `live` follows every keystroke pause. */
export const RoomEvent = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("look"),
    you: TrimmedNonEmptyString,
    people: Schema.Array(RoomPerson),
    agent: RoomAgent,
    wallpaper: RoomWallpaper,
  }),
  Schema.Struct({
    type: Schema.Literal("live"),
    online: Schema.Array(RoomPresence),
    away: Schema.Array(RoomAway),
  }),
  /** Sent only to a client that says it knows this event. */
  Schema.Struct({
    type: Schema.Literal("board"),
    ballots: Schema.Array(RoomBallot),
    asks: Schema.Array(RoomAsk),
    /** Left out by a computer whose version cannot split lists. */
    splits: Schema.optionalKey(Schema.Array(RoomSplit)),
  }),
  Schema.Struct({
    type: Schema.Literal("scene"),
    scene: Schema.Literals(["leaves", "returns"]),
    threadId: ThreadId,
    by: Schema.String,
  }),
]);
export type RoomEvent = typeof RoomEvent.Type;

export const RoomChange = Schema.Union([
  /** Always the caller's own look. */
  Schema.Struct({ type: Schema.Literal("look"), look: RoomLook }),
  Schema.Struct({ type: Schema.Literal("agent"), agent: RoomAgent }),
  Schema.Struct({ type: Schema.Literal("wallpaper"), wallpaper: RoomWallpaper }),
  Schema.Struct({ type: Schema.Literal("away"), threadId: ThreadId, away: Schema.Boolean }),
  Schema.Struct({
    type: Schema.Literal("ballot"),
    threadId: ThreadId,
    messageId: MessageId,
    pictures: RoomBallot.fields.pictures,
    state: Schema.Literals(["open", "settled", "gone"]),
  }),
  /** Always the caller's own pick. Null takes it back. */
  Schema.Struct({
    type: Schema.Literal("pick"),
    messageId: MessageId,
    picture: Schema.NullOr(RoomPictureId),
  }),
  Schema.Struct({
    type: Schema.Literal("split"),
    threadId: ThreadId,
    messageId: MessageId,
    jobs: Schema.Array(RoomJobText).check(
      Schema.isMinLength(ROOM_SPLIT_MIN_JOBS),
      Schema.isMaxLength(ROOM_SPLIT_MAX_JOBS),
    ),
    /** `rest` hands the agent every job nobody took. */
    state: Schema.Literals(["open", "rest", "gone"]),
  }),
  /** The caller takes a free job, puts one back, or finishes one. Someone else's stays theirs. */
  Schema.Struct({
    type: Schema.Literal("job"),
    messageId: MessageId,
    job: NonNegativeInt,
    state: Schema.Literals(["mine", "open", "done"]),
  }),
  /** The caller asks `to`. Null once the request is answered or no longer needs them. */
  Schema.Struct({
    type: Schema.Literal("ask"),
    threadId: ThreadId,
    requestId: RuntimeRequestId,
    to: Schema.NullOr(TrimmedNonEmptyString),
  }),
]);
export type RoomChange = typeof RoomChange.Type;

export const RoomActivity = Schema.Struct({
  /** One browser tab or window, so two of them do not overwrite each other. */
  clientId: TrimmedNonEmptyString.check(Schema.isMaxLength(64)),
  threadId: Schema.NullOr(ThreadId),
  typing: Schema.Boolean,
});
export type RoomActivity = typeof RoomActivity.Type;

export class RoomError extends Schema.TaggedError<RoomError>()("RoomError", {
  message: Schema.String,
  cause: Schema.optional(Schema.Defect()),
}) {}

/** What the room adds to a message. Only the server sets it. */
export const RoomMessageContext = Schema.Struct({
  /** Said between people while the agent was away. No run answers it. */
  aside: Schema.optionalKey(Schema.Literal(true)),
  agent: Schema.optionalKey(Schema.Struct({ name: Schema.String, style: RoomAgentStyle })),
  /** The subagents of this thread, by the names people here see. */
  helpers: Schema.optionalKey(
    Schema.Array(Schema.Struct({ name: Schema.String, task: Schema.String })),
  ),
  /** Names for the next subagents. */
  helperNames: Schema.optionalKey(Schema.Array(Schema.String)),
  /** What people said while the agent was away, oldest first. */
  missed: Schema.optionalKey(
    Schema.Array(Schema.Struct({ name: Schema.String, text: Schema.String })),
  ),
});
export type RoomMessageContext = typeof RoomMessageContext.Type;

const STYLE_NOTES: Record<RoomAgentStyle, string> = {
  butler: "You are the household butler: courteous, unflappable and dryly funny.",
  intern: "You are the eager new intern: keen, quick to help and a little too honest.",
  grump: "You are the grumpy senior engineer: short sentences, the odd sigh, secretly kind.",
  hype: "You are the friend who is thrilled by every bit of progress.",
  plain: "Talk the way you normally do.",
};

/** The lines a model reads before a message, telling it who it is here and what it missed. */
export function roomMessageNotes(room: RoomMessageContext | undefined): ReadonlyArray<string> {
  if (room === undefined) return [];
  if (room.aside) {
    return ["[Codependent group chat: said to the people here while you were away.]"];
  }
  const notes: string[] = [];
  if (room.agent !== undefined) {
    const voice =
      room.agent.style === "plain"
        ? ""
        : " Keep that voice light and only in what you say to the people here. Code, commits, files and commands stay in your normal style, and facts come first.";
    notes.push(
      `[Codependent group chat: people here call you ${JSON.stringify(room.agent.name)}. ${STYLE_NOTES[room.agent.style]}${voice} A lone 👏 calls you back into the room: take up what they need from what they said, or ask.]`,
    );
  }
  if (room.helperNames !== undefined && room.helperNames.length > 0) {
    notes.push(
      `[Codependent group chat: every subagent here has a name. If you start one, begin its title, description or task name with an unused name from this list, then the task, like "${room.helperNames[0]}: read the tests" or ${room.helperNames[0]!.toLowerCase()}_read_tests. Call it by that name when you talk about it. Unused: ${room.helperNames.join(", ")}.]`,
    );
  }
  if (room.helpers !== undefined && room.helpers.length > 0) {
    notes.push(
      [
        "[Codependent group chat: people here know your subagents by these names. Use them when you talk about a subagent.",
        ...room.helpers.map(({ name, task }) => `${name}: ${JSON.stringify(task)}`),
        "End of subagents.]",
      ].join("\n"),
    );
  }
  if (room.missed !== undefined && room.missed.length > 0) {
    notes.push(
      [
        "[Codependent group chat: while you were away, people said this to each other.",
        ...room.missed.map((said) => `${JSON.stringify(said.name)}: ${JSON.stringify(said.text)}`),
        "End of what you missed.]",
      ].join("\n"),
    );
  }
  return notes;
}
