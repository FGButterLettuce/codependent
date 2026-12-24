import { describe, expect, it } from "vite-plus/test";

import { roomHelper, roomHelperTitle, spareHelperNames } from "./room.ts";

describe("roomHelper", () => {
  it("takes the name the agent gave from the start of a title", () => {
    expect(roomHelper("a", "Waffle: read the tests")).toMatchObject({
      name: "Waffle",
      task: "read the tests",
    });
    expect(roomHelper("a", "/root/waffle_read_tests")).toMatchObject({
      name: "Waffle",
      task: "Read Tests",
    });
    expect(roomHelperTitle("a", "/root/waffle")).toBe("Waffle");
  });

  it("gives any other title a name that stays with the id", () => {
    const helper = roomHelper("a", "Waffle recipes page");
    expect(helper.task).toBe("Waffle recipes page");
    expect(helper.name).toBe(roomHelper("a").name);
    expect(roomHelper("a", "fix: read the tests").task).toBe("fix: read the tests");
  });

  it("keeps the face when the agent gives a name", () => {
    const { color, style } = roomHelper("a");
    expect(roomHelper("a", "Waffle: read the tests")).toMatchObject({ color, style });
  });
});

it("offers names nobody in the thread has", () => {
  const first = spareHelperNames("thread", []);
  expect(new Set(first).size).toBe(8);
  expect(spareHelperNames("thread", first)).not.toEqual(expect.arrayContaining([first[0]]));
});
