import { describe, expect, it } from "vite-plus/test";

import { listJobs, textWithoutJobs } from "./listJobs";

describe("listJobs", () => {
  it("reads the items people see, and leaves out what is nested or in code", () => {
    expect(
      listJobs(
        [
          "who's testing what?",
          "- **Chrome** on [staging](https://example.com)",
          "  - log in first",
          "- [ ] `Safari`",
          "```",
          "- not this",
          "```",
          "1. Mobile",
        ].join("\n"),
      ),
    ).toEqual(["Chrome on staging", "Safari", "Mobile"]);
  });

  it("finds nothing to share in one item, or in a very long list", () => {
    expect(listJobs("- only this")).toBeNull();
    expect(listJobs(Array.from({ length: 13 }, (_, i) => `- job ${i}`).join("\n"))).toBeNull();
  });
});

describe("textWithoutJobs", () => {
  it("takes the list out, and keeps a message whose items say more than their first line", () => {
    expect(textWithoutJobs("who does what?\n- Chrome\n\n- Safari\nby friday pls")).toBe(
      "who does what?\n\nby friday pls",
    );
    expect(textWithoutJobs("who?\n- Chrome\n  - log in first\n- Safari")).toBeNull();
    expect(textWithoutJobs("- Chrome\n- Safari")).toBeNull();
  });
});
