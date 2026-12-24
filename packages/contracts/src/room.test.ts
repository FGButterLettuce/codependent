import { describe, expect, it } from "vite-plus/test";

import { roomAgentCharacter, roomHelper, roomHelperTitle, spareHelperNames } from "./room.ts";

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

  it("ties the face to the name", () => {
    const { character, color } = roomHelper("a", "Waffle: read the tests");
    expect(roomHelper("b", "Waffle · write the docs")).toMatchObject({ character, color });
  });
});

it("reads a room saved before agents had characters", () => {
  expect(roomAgentCharacter({ style: "grump" })).toBe("huff");
  expect(roomAgentCharacter({ style: "grump", character: "yolk" })).toBe("yolk");
  // One this version does not have.
  expect(roomAgentCharacter({ style: "grump", character: "toast" })).toBe("huff");
});

it("offers names nobody in the thread has", () => {
  const first = spareHelperNames("thread", []);
  expect(new Set(first).size).toBe(8);
  expect(spareHelperNames("thread", first)).not.toEqual(expect.arrayContaining([first[0]]));
});

it("gives subagents of one thread different characters", () => {
  for (let thread = 0; thread < 200; thread++) {
    const names = [...spareHelperNames(`thread-${thread}`, [])];
    names.push(...spareHelperNames(`thread-${thread}`, names));
    expect(new Set(names.map((name) => roomHelper("a", name).character)).size).toBe(16);
  }
});
