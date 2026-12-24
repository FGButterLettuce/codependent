import { msg } from "gt-i18n";
import { describe, expect, it } from "vite-plus/test";

import { m } from "./messages.ts";

describe("m", () => {
  it("names this fork but leaves inserted sites and folders exactly as they are", () => {
    expect(m(msg`${{ origin: "https://t3code.dev" }} wants to open T3 Code`)).toBe(
      "https://t3code.dev wants to open Codependent",
    );
    expect(m(msg`T3 Code cannot read ${{ path: "/Users/sam/.t3/T3 Code" }}`)).toBe(
      "Codependent cannot read /Users/sam/.t3/T3 Code",
    );
  });
});
