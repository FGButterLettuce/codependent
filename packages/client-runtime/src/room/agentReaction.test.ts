import { describe, expect, it } from "vite-plus/test";

import { moodOf, threadReaction } from "./agentReaction.ts";

type Projection = Parameters<typeof threadReaction>[0];
const thread = (
  status: string,
  message: { role: string; text: string; streaming?: boolean },
): Projection =>
  ({
    runs: [{ status }],
    messages: [message],
    visibleTurnItems: [
      { item: { type: `${message.role}_message`, streaming: message.streaming ?? false } },
    ],
  }) as unknown as Projection;

describe("moodOf", () => {
  it("reads the tone of a message", () => {
    expect(moodOf("hahaha ok", "person")).toBe("amused");
    expect(moodOf("wow, all of it?!", "person")).toBe("surprised");
    expect(moodOf("Are you sure about that", "person")).toBe("skeptical");
    expect(moodOf("That is unclear to me.", "agent")).toBe("confused");
    expect(moodOf("Fixed the mailer. All 7 tests pass.", "agent")).toBeNull();
  });

  it("looks puzzled only at its own open question", () => {
    expect(moodOf("Which branch should I use?", "agent")).toBe("confused");
    expect(moodOf("Which branch should I use?", "person")).toBeNull();
  });

  it("ignores words buried in a long reply", () => {
    const filler = "The mailer retries once and then reports the error. ".repeat(10);
    expect(moodOf(`${filler}I doubt it matters. ${filler}`, "agent")).toBeNull();
  });
});

describe("threadReaction", () => {
  it("follows the work", () => {
    expect(threadReaction(thread("running", { role: "user", text: "lol fix it" }))).toBe(
      "thinking",
    );
    expect(
      threadReaction(thread("running", { role: "assistant", text: "On", streaming: true })),
    ).toBe("replying");
    expect(threadReaction(thread("failed", { role: "assistant", text: "On it" }))).toBe("error");
  });

  it("reacts to what people say once the work is over", () => {
    expect(threadReaction(thread("completed", { role: "user", text: "lol" }))).toBe("amused");
    expect(threadReaction(thread("failed", { role: "user", text: "ok" }))).toBe("rest");
  });
});
