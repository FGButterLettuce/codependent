import { expect, it } from "vite-plus/test";

import { nextRoomTint, shownRoomColor } from "./roomTintChoice";

it("lets the last pick win between the wallpaper color and the theme", () => {
  const first = nextRoomTint(null, "teal", "ocean");
  expect(shownRoomColor(first)).toBe("teal");
  const themed = nextRoomTint(first, "teal", "ember");
  expect(shownRoomColor(themed)).toBeNull();
  expect(nextRoomTint(themed, "teal", "ember")).toBe(themed);
  expect(shownRoomColor(nextRoomTint(themed, "violet", "ember"))).toBe("violet");
});
