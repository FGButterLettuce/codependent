import type { AgentReaction } from "./agentReaction.ts";

/** A drawing on the character's sheet, and how long it stays up. */
export type FaceFrame = readonly [index: number, ms: number];

export interface FaceMotion {
  /** From rest into each reaction, first and last drawing included. */
  readonly to: Readonly<Record<Exclude<AgentReaction, "rest">, readonly FaceFrame[]>>;
  readonly thinking: readonly FaceFrame[];
  readonly replying: readonly FaceFrame[];
  readonly blink: readonly FaceFrame[];
}

/** How long a face holds still between moves, so it is not repainting the whole time it works. */
const PAUSE_MS = { thinking: [250, 900], replying: [120, 400], other: [2_500, 6_000] } as const;
/** How far a held mood backs off before it settles again. */
const WIGGLE_FRAMES = 3;

/** There and back, starting and ending on the drawing `at` holds. */
function idleLoop(motion: FaceMotion, at: AgentReaction, lively: boolean): readonly FaceFrame[] {
  if (at === "thinking" || at === "replying") return motion[at];
  if (!lively) return [];
  if (at === "rest") return motion.blink;
  const back = [...motion.to[at]].reverse().slice(0, WIGGLE_FRAMES + 1);
  return [...back, ...[...back].reverse().slice(1)];
}

/**
 * What a face holding `at` plays next on its way to `target`, and where that leaves it. Null once
 * it is there with nothing left to play. One reaction reaches another through rest. A move leaves
 * out its first drawing, which is up already.
 */
export function nextMove(
  motion: FaceMotion,
  at: AgentReaction,
  target: AgentReaction,
  lively: boolean,
  random: () => number = Math.random,
): { readonly frames: readonly FaceFrame[]; readonly at: AgentReaction } | null {
  if (at !== target) {
    return at === "rest"
      ? { frames: motion.to[target as keyof FaceMotion["to"]].slice(1), at: target }
      : { frames: [...motion.to[at]].reverse().slice(1), at: "rest" };
  }
  const [still, ...moves] = idleLoop(motion, at, lively);
  if (still === undefined) return null;
  const [least, most] = PAUSE_MS[at === "thinking" || at === "replying" ? at : "other"];
  return { frames: [[still[0], least + random() * (most - least)], ...moves], at };
}

/**
 * Plays a face, one drawing at a time. `show` gets the index of each. `turnTo` waits for the move
 * under way, but cuts a pause short.
 */
export function playFace(options: {
  readonly motion: FaceMotion;
  readonly from: AgentReaction;
  readonly lively: boolean;
  readonly show: (index: number) => void;
}): { readonly turnTo: (reaction: AgentReaction) => void; readonly stop: () => void } {
  let at = options.from;
  let target = options.from;
  let queue: readonly FaceFrame[] = [];
  let pausing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const step = () => {
    timer = undefined;
    pausing = false;
    if (queue.length === 0) {
      const move = nextMove(options.motion, at, target, options.lively);
      if (move === null) return;
      // A loop opens with its pause.
      pausing = move.at === at;
      at = move.at;
      queue = move.frames;
    }
    const [frame, ...rest] = queue;
    queue = rest;
    if (frame === undefined) return;
    options.show(frame[0]);
    // oxlint-disable-next-line effecttsgo/global-timers -- drives an animation in the interface
    timer = setTimeout(step, frame[1]);
  };

  return {
    turnTo(reaction) {
      target = reaction;
      if (at === target ? timer !== undefined : timer !== undefined && !pausing) return;
      clearTimeout(timer);
      queue = [];
      step();
    },
    stop: () => clearTimeout(timer),
  };
}
