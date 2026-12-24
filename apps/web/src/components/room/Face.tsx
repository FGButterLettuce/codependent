import type { RoomAgent, RoomAgentStyle, RoomColor } from "@t3tools/contracts";
import { useId } from "react";

import { cn } from "~/lib/utils";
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

function Accessory({ style }: { readonly style: RoomAgentStyle }) {
  switch (style) {
    case "butler":
      return (
        <>
          <circle cx="26.5" cy="16.5" r="5.6" fill="none" strokeWidth="1.5" />
          <path d="M31.4 19.4c1.4 2.7 1.3 5.3.2 7.8" fill="none" strokeWidth="1.2" />
          <path
            d="M20 34.6l-6.4-3.4v6.8l6.4-3.4 6.4 3.4v-6.8Z"
            fill="var(--room-ink)"
            strokeWidth="1.4"
          />
        </>
      );
    case "intern":
      return (
        <>
          <path d="M9.5 8.5C11 3 29 3 30.5 8.5Z" fill="var(--room-ink)" strokeWidth="1.4" />
          <path d="M20 4V1.2M14.5 1.4h11" fill="none" strokeWidth="1.8" />
        </>
      );
    case "grump":
      return <path d="M8.5 9.5l8 3M31.5 9.5l-8 3" fill="none" strokeWidth="2.6" />;
    case "hype":
      return (
        <path
          d="M20 .8l1.9 3.6 4 .5-2.9 2.8.7 4L20 9.8l-3.7 1.9.7-4-2.9-2.8 4-.5Z"
          fill="var(--room-ink)"
          strokeWidth="1"
        />
      );
    case "plain":
      return null;
  }
}

/** The agent: a square tile with a face, dressed for its style. */
export function AgentFace({
  agent,
  away = false,
  className,
}: {
  readonly agent: Pick<RoomAgent, "style" | "color" | "picture">;
  readonly away?: boolean;
  readonly className?: string;
}) {
  const clip = useId();
  const mouth =
    agent.style === "grump"
      ? "M15 27.5h10"
      : agent.style === "hype"
        ? "M13.5 23.5c1.2 6.4 11.8 6.4 13 0Z"
        : "M14.5 25c2.4 3.4 8.6 3.4 11 0";
  return (
    <span
      aria-hidden
      data-room-color={agent.color}
      className={cn(
        "relative inline-block size-6 shrink-0 select-none",
        away && "opacity-60 grayscale-50",
        className,
      )}
    >
      {agent.picture !== null ? (
        <img
          alt=""
          src={agent.picture}
          draggable={false}
          className="size-full rounded-md border-2 border-(--room-fill) object-cover"
        />
      ) : (
        <svg viewBox="0 0 40 40" className="size-full">
          <clipPath id={clip}>
            <rect width="40" height="40" rx="11" />
          </clipPath>
          <g
            clipPath={`url(#${clip})`}
            stroke="var(--room-ink)"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="40" height="40" fill="var(--room-fill)" stroke="none" />
            {away ? (
              <path
                d="M10 17.5c1.6 1.8 4.6 1.8 6.2 0M23.8 17.5c1.6 1.8 4.6 1.8 6.2 0"
                fill="none"
                strokeWidth="2.6"
              />
            ) : (
              <g fill="var(--room-ink)" stroke="none">
                <ellipse cx="13.5" cy="17" rx="2.5" ry="3" />
                <ellipse cx="26.5" cy="17" rx="2.5" ry="3" />
              </g>
            )}
            <path
              d={mouth}
              fill={agent.style === "hype" ? "var(--room-ink)" : "none"}
              strokeWidth="2.4"
            />
            <Accessory style={agent.style} />
          </g>
        </svg>
      )}
    </span>
  );
}
