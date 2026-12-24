import type { ThreadFeedEntry } from "@t3tools/client-runtime/work-log/thread-feed";
import { describe, expect, it } from "vite-plus/test";

import { agentTurnRows } from "./agentTurns";

const AT = "2026-12-24T10:00:00.000Z";
const said = (role: "user" | "assistant", text: string, streaming = false) =>
  ({
    type: "message",
    id: text,
    createdAt: AT,
    message: { id: text, role, text, streaming, createdAt: AT, updatedAt: AT, runId: null },
  }) as unknown as ThreadFeedEntry;
const thinking = { type: "thinking", id: "live", createdAt: AT, runId: null } as ThreadFeedEntry;

describe("agentTurnRows", () => {
  it("puts everything the agent does between two people on one card", () => {
    const rows = agentTurnRows([
      said("user", "hi"),
      said("assistant", "Looking."),
      said("assistant", "Fixed it, haha."),
      said("user", "thanks"),
      said("assistant", "Sure."),
    ]);
    expect(rows.map((row) => row && [row.first, row.last, row.face?.reaction ?? null])).toEqual([
      null,
      [true, false, "amused"],
      [false, true, null],
      null,
      [true, true, "rest"],
    ]);
  });

  it("shows what the agent is doing until its turn ends", () => {
    const face = (...rows: ThreadFeedEntry[]) =>
      agentTurnRows([said("user", "hi"), ...rows])[1]?.face?.reaction;
    expect(face(thinking)).toBe("thinking");
    expect(face(said("assistant", "Well", true))).toBe("replying");
    expect(face(said("assistant", "Which one?"))).toBe("confused");
  });

  it("splits the card around a divider and shows the face once", () => {
    const [, before, divider, after] = agentTurnRows([
      said("user", "hi"),
      said("assistant", "One."),
      said("user", "/compact"),
      said("assistant", "Two."),
    ]);
    expect(before?.face).not.toBeNull();
    expect(divider).toBeNull();
    expect([after?.first, after?.last, after?.face]).toEqual([true, true, null]);
  });
});
