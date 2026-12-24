import { roomAgentCharacter, type RoomAgent, type RoomColor } from "@t3tools/contracts";

import { cn } from "~/lib/utils";
import { Character } from "./Character";
import { colorForName } from "./roomColors";

/** A person: their picture, or a speech bubble in their color with their initial. */
export function PersonFace({
  name,
  color,
  picture,
  className,
}: {
  readonly name: string;
  readonly color?: RoomColor | null | undefined;
  readonly picture?: string | null | undefined;
  readonly className?: string;
}) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden
      data-room-color={color ?? colorForName(name)}
      className={cn("relative inline-block size-6 shrink-0 select-none", className)}
    >
      {picture ? (
        <img
          alt=""
          src={picture}
          draggable={false}
          className="size-full rounded-full border-2 border-(--room-fill) object-cover"
        />
      ) : (
        <svg viewBox="0 0 40 40" className="size-full">
          <path
            d="M20 2.5a17.2 17.2 0 1 1-8.3 32.3L4 37.5l2.2-7.9A17.2 17.2 0 0 1 20 2.5Z"
            fill="var(--room-fill)"
          />
          <text
            x="20"
            y="20"
            dy="0.36em"
            textAnchor="middle"
            fontSize="18"
            fontWeight="700"
            fill="var(--room-ink)"
          >
            {initial}
          </text>
        </svg>
      )}
    </span>
  );
}

/** The agent: always a squircle, so nobody takes it for a person. */
export function AgentFace({
  agent,
  away = false,
  className,
}: {
  readonly agent: Pick<RoomAgent, "style" | "character" | "color" | "picture">;
  readonly away?: boolean;
  readonly className?: string;
}) {
  return (
    <span
      aria-hidden
      data-room-color={agent.color}
      className={cn(
        "room-squircle relative inline-block size-6 shrink-0 select-none bg-(--room-fill)",
        away && "opacity-60 grayscale-50",
        className,
      )}
    >
      {agent.picture !== null ? (
        <img alt="" src={agent.picture} draggable={false} className="size-full object-cover" />
      ) : (
        <Character character={roomAgentCharacter(agent)} away={away} />
      )}
    </span>
  );
}
