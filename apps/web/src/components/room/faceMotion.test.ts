import { ROOM_AGENT_CHARACTERS } from "@t3tools/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { type FaceMotion, nextMove, playFace } from "@t3tools/client-runtime/room/face-motion";
import motions from "./faces/motion.json";

const into = (still: number) =>
  [
    [0, 40],
    [still + 10, 40],
    [still, 40],
  ] as const;
const MOTION: FaceMotion = {
  to: {
    thinking: into(1),
    replying: into(2),
    done: into(3),
    error: into(4),
    amused: into(5),
    surprised: into(6),
    skeptical: into(7),
    confused: into(8),
  },
  thinking: [
    [1, 100],
    [21, 100],
    [1, 100],
  ],
  replying: [
    [2, 100],
    [22, 100],
    [2, 100],
  ],
  blink: [
    [0, 40],
    [30, 40],
    [0, 40],
  ],
};

describe("playFace", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const start = (from: "rest" | "thinking" | "replying") => {
    const shown: number[] = [];
    const player = playFace({
      motion: MOTION,
      from,
      lively: false,
      show: (index) => void shown.push(index),
    });
    return { shown, player };
  };

  it("moves into a reaction, then has nothing left to do", () => {
    const { shown, player } = start("rest");
    player.turnTo("amused");
    vi.advanceTimersByTime(10_000);
    expect(shown).toEqual([15, 5]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes from one reaction to another through rest", () => {
    const { shown, player } = start("replying");
    player.turnTo("done");
    vi.advanceTimersByTime(10_000);
    expect(shown).toEqual([12, 0, 13, 3]);
  });

  it("finishes the move under way before it turns", () => {
    const { shown, player } = start("rest");
    player.turnTo("amused");
    player.turnTo("error");
    vi.advanceTimersByTime(10_000);
    expect(shown).toEqual([15, 5, 15, 0, 14, 4]);
  });

  it("does not wait for a pause to end", () => {
    const { shown, player } = start("thinking");
    player.turnTo("thinking");
    expect(shown).toEqual([1]);
    player.turnTo("rest");
    vi.advanceTimersByTime(200);
    expect(shown).toEqual([1, 11, 0]);
  });

  it("stops", () => {
    const { shown, player } = start("thinking");
    player.turnTo("thinking");
    player.stop();
    vi.advanceTimersByTime(10_000);
    expect(shown).toEqual([1]);
  });
});

describe("nextMove", () => {
  it("holds still between loops", () => {
    expect(nextMove(MOTION, "thinking", "thinking", false, () => 0)?.frames[0]).toEqual([1, 250]);
    expect(nextMove(MOTION, "rest", "rest", true, () => 0)?.frames[0]).toEqual([0, 2_500]);
    expect(nextMove(MOTION, "rest", "rest", false)).toBeNull();
  });

  it("wiggles a held mood where it is always in view", () => {
    const move = nextMove(MOTION, "amused", "amused", true, () => 0);
    expect(move?.frames.map(([index]) => index)).toEqual([5, 15, 0, 15, 5]);
    expect(nextMove(MOTION, "amused", "amused", false)).toBeNull();
  });
});

it("has drawings for every character", () => {
  for (const character of ROOM_AGENT_CHARACTERS) {
    const motion = motions[character] as unknown as FaceMotion;
    const moves = [...Object.values(motion.to), motion.thinking, motion.replying, motion.blink];
    expect(Object.keys(motion.to)).toHaveLength(8);
    for (const frames of moves) {
      expect(frames.length).toBeGreaterThanOrEqual(3);
      for (const [index, ms] of frames) {
        expect(index).toBeLessThan(64);
        expect(ms).toBeGreaterThanOrEqual(30);
      }
    }
  }
});
