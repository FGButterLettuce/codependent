import type { RoomWallpaper } from "@t3tools/contracts";

import { cn } from "~/lib/utils";
import { doodleMask } from "./wallpaperPatterns";

/** Fills its positioned parent. While the agent is away the lights go down. */
export function Wallpaper({
  wallpaper,
  away = false,
  className,
}: {
  readonly wallpaper: RoomWallpaper;
  readonly away?: boolean;
  readonly className?: string;
}) {
  const { pattern, color, picture } = wallpaper;
  const mask = pattern === "doodles" ? doodleMask() : null;
  return (
    <div
      aria-hidden
      data-room-color={color ?? undefined}
      data-room-away={away ? "" : undefined}
      className={cn(
        "room-wallpaper pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      {pattern === "picture" && picture !== null ? (
        <img alt="" src={picture} className="absolute inset-0 size-full object-cover" />
      ) : null}
      {pattern === "picture" ? <div className="room-wallpaper-veil absolute inset-0" /> : null}
      {mask !== null ? (
        <div
          className="room-wallpaper-ink absolute inset-0"
          style={{
            maskImage: mask.image,
            maskSize: `${mask.size}px`,
            WebkitMaskImage: mask.image,
            WebkitMaskSize: `${mask.size}px`,
          }}
        />
      ) : null}
    </div>
  );
}
