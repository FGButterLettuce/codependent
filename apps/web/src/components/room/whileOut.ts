import type { MemberMessageAttribution, MessageId, RunId } from "@t3tools/contracts";
import { roomPersonKey } from "@t3tools/contracts";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const SEEN_KEY = "codependent:last-seen";
const SEEN_MAX = 300;
const MIN_MESSAGES = 3;
const LONG_ABSENCE_MS = 10 * 60_000;
const decodeSeen = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Number)),
);

const readAll = (): Readonly<Record<string, number>> => {
  try {
    return Option.getOrElse(decodeSeen(window.localStorage.getItem(SEEN_KEY)), () => ({}));
  } catch {
    return {};
  }
};

/** When this person last had a thread in front of them on this device. */
export const readLastSeen = (threadKey: string): number | null => readAll()[threadKey] ?? null;

export function writeLastSeen(threadKey: string, at: number): void {
  const newest = Object.entries({ ...readAll(), [threadKey]: at })
    .sort(([, a], [, b]) => b - a)
    .slice(0, SEEN_MAX);
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(Object.fromEntries(newest)));
  } catch {
    // Without storage nothing is remembered, and nothing is shown.
  }
}

interface SaidEntry {
  readonly kind: string;
  readonly message?: {
    readonly id: MessageId;
    readonly role: "user" | "assistant" | "system";
    readonly text: string;
    readonly runId: RunId | null;
    readonly streaming: boolean;
    readonly createdAt: string;
    readonly context?: { readonly member?: MemberMessageAttribution | undefined } | undefined;
  };
}

/** What one person, or the agent, said while this person was out. */
export interface MissedVoice {
  /** Null for the agent. */
  readonly person: string | null;
  /** The newest thing they said, on one line. */
  readonly text: string;
  /** The first thing they said, where reading starts. */
  readonly firstMessageId: MessageId;
  readonly count: number;
}

export interface Missed {
  readonly count: number;
  readonly voices: ReadonlyArray<MissedVoice>;
  readonly files: number;
}

const oneLine = (text: string) =>
  text
    .replace(/```[\s\S]*?(?:```|$)/g, " ")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** What happened between two moments. Null when it is too little to mention, or answered since. */
export function missedBetween(input: {
  readonly entries: ReadonlyArray<SaidEntry>;
  readonly changes: ReadonlyArray<{
    readonly runId: RunId;
    readonly files: ReadonlyArray<{ readonly path: string }>;
  }>;
  readonly you: string;
  readonly since: number;
  readonly until: number;
}): Missed | null {
  const { since, until, you } = input;
  const voices = new Map<string | null, { text: string; ids: MessageId[] }>();
  const runs = new Set<RunId>();
  // The agent writes several messages in one run. Together they are one answer: its last.
  const answers = new Map<string, NonNullable<SaidEntry["message"]>>();
  const said: Array<NonNullable<SaidEntry["message"]>> = [];
  for (const { kind, message } of input.entries) {
    if (kind !== "message" || message === undefined || message.streaming) continue;
    const at = Date.parse(message.createdAt);
    const member = message.context?.member;
    if (at > until) {
      if (message.role === "user" && (member === undefined || roomPersonKey(member) === you))
        return null;
      continue;
    }
    if (!(at > since)) continue;
    if (message.role === "assistant") {
      if (message.runId !== null) runs.add(message.runId);
      // An answer without words says nothing to catch up on.
      if (oneLine(message.text) !== "") answers.set(message.runId ?? message.id, message);
    } else if (message.role === "user") {
      if (member === undefined) continue;
      if (roomPersonKey(member) === you) {
        // They wrote from another device, so they saw everything before it.
        voices.clear();
        runs.clear();
        answers.clear();
        said.length = 0;
      } else said.push(message);
    }
  }
  const all = [...said, ...answers.values()].sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0,
  );
  if (all.length === 0) return null;
  if (all.length < MIN_MESSAGES && until - since < LONG_ABSENCE_MS) return null;
  for (const message of all) {
    const key = message.role === "assistant" ? null : roomPersonKey(message.context!.member!);
    const voice = voices.get(key) ?? { text: "", ids: [] };
    voices.set(key, { text: oneLine(message.text), ids: [...voice.ids, message.id] });
  }
  const paths = new Set(
    input.changes.flatMap(({ runId, files }) =>
      runs.has(runId) ? files.map((file) => file.path) : [],
    ),
  );
  return {
    count: all.length,
    voices: [...voices].map(([person, { text, ids }]) => ({
      person,
      text,
      firstMessageId: ids[0]!,
      count: ids.length,
    })),
    files: paths.size,
  };
}
