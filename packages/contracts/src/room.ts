import * as Schema from "effect/Schema";

import { ThreadId, TrimmedNonEmptyString } from "./baseSchemas.ts";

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

export const RoomAgent = Schema.Struct({
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(ROOM_NAME_MAX_LENGTH)),
  style: RoomAgentStyle,
  color: RoomColor,
  /** Replaces the drawn face. */
  picture: Schema.NullOr(RoomFacePicture),
});
export type RoomAgent = typeof RoomAgent.Type;

export const DEFAULT_ROOM_AGENT: RoomAgent = {
  name: "Jenkins",
  style: "butler",
  color: "pink",
  picture: null,
};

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
