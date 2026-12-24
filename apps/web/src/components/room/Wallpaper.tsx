import type { RoomWallpaper } from "@t3tools/contracts";

import { cn } from "~/lib/utils";
import doodles from "./doodles.svg?url";
import nightDoodles from "./nightDoodles.svg?url";

/** Fills its positioned parent. While the agent is away the lights go down and the night drawing shows. */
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
      {pattern === "doodles" ? (
        <>
          <Doodles drawing={doodles} shown={!away} />
          <Doodles drawing={nightDoodles} shown={away} />
          <div className="room-wallpaper-fade absolute inset-0" />
        </>
      ) : null}
    </div>
  );
}

/** Black line art used as a mask, so the theme decides its color. */
function Doodles({ drawing, shown }: { readonly drawing: string; readonly shown: boolean }) {
  const image = `url("${drawing}")`;
  return (
    <div
      data-shown={shown ? "" : undefined}
      className="room-wallpaper-ink absolute inset-0"
      style={{ maskImage: image, WebkitMaskImage: image }}
    />
  );
}
