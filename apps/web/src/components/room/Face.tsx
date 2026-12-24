import {
  roomAgentCharacter,
  type RoomAgent,
  type RoomAgentCharacter,
  type RoomColor,
} from "@t3tools/contracts";
import { useEffect, useRef, useState } from "react";

import { useMediaQuery } from "~/hooks/useMediaQuery";
import { cn } from "~/lib/utils";
import { agentFaceUrl, FACE_SHEET_GRID, loadFaceMotion } from "./agentFaces";
import { type AgentReaction, isBusyReaction } from "@t3tools/client-runtime/room/agent-reaction";
import { playFace } from "@t3tools/client-runtime/room/face-motion";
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
  reaction = "rest",
  from,
  away = false,
  moves = true,
  lively = false,
  className,
}: {
  readonly agent: Pick<RoomAgent, "style" | "character" | "picture">;
  readonly reaction?: AgentReaction;
  /** Appears with this look and turns to `reaction`. Left out, it appears settled. */
  readonly from?: AgentReaction | undefined;
  readonly away?: boolean;
  /** False where faces are tiny or many. */
  readonly moves?: boolean;
  /** Blinks, and never holds a mood quite still. For the few faces that are always in view. */
  readonly lively?: boolean;
  readonly className?: string;
}) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const character = roomAgentCharacter(agent);
  const shown = away ? "done" : reaction;
  const look = cn(
    "room-squircle inline-block size-6 shrink-0 select-none object-cover",
    away && "opacity-60 grayscale-50",
    className,
  );
  return agent.picture === null && moves && !reducedMotion ? (
    <MovingFace
      key={character}
      character={character}
      reaction={shown}
      from={from ?? shown}
      lively={lively}
      className={look}
    />
  ) : (
    <img
      alt=""
      src={agent.picture ?? agentFaceUrl(character, shown)}
      draggable={false}
      data-reaction={shown}
      className={look}
    />
  );
}

/** A still until it has to move, then drawn from the character's sheet. */
function MovingFace({
  character,
  reaction,
  from,
  lively,
  className,
}: {
  readonly character: RoomAgentCharacter;
  readonly reaction: AgentReaction;
  readonly from: AgentReaction;
  readonly lively: boolean;
  readonly className: string;
}) {
  const [first] = useState(from);
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadFaceMotion>> | "failed">();
  const face = useRef<HTMLSpanElement>(null);
  const player = useRef<ReturnType<typeof playFace>>(undefined);
  const wanted = useRef(reaction);
  const needed = lively || reaction !== first || isBusyReaction(reaction);
  const [everNeeded, setEverNeeded] = useState(needed);
  if (needed && !everNeeded) setEverNeeded(true);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the drawings
  useEffect(() => {
    if (!everNeeded) return;
    let gone = false;
    loadFaceMotion(character).then(
      (result) => gone || setLoaded(result),
      () => gone || setLoaded("failed"),
    );
    return () => {
      gone = true;
    };
  }, [character, everNeeded]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- runs the player's timer
  useEffect(() => {
    if (loaded === undefined || loaded === "failed") return;
    const playing = playFace({
      motion: loaded.motion,
      from: first,
      lively,
      show: (index) => {
        if (face.current === null) return;
        const step = 100 / (FACE_SHEET_GRID - 1);
        const row = Math.floor(index / FACE_SHEET_GRID);
        face.current.style.backgroundImage = `url("${loaded.sheet}")`;
        face.current.style.backgroundPosition = `${(index % FACE_SHEET_GRID) * step}% ${row * step}%`;
      },
    });
    player.current = playing;
    playing.turnTo(wanted.current);
    return playing.stop;
  }, [loaded, first, lively]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- tells the player where to go
  useEffect(() => {
    wanted.current = reaction;
    player.current?.turnTo(reaction);
  }, [reaction]);

  return (
    <span data-reaction={reaction} className={cn("relative", className)}>
      <img
        alt=""
        src={agentFaceUrl(character, loaded === "failed" ? reaction : first)}
        draggable={false}
        className="size-full"
      />
      <span
        ref={face}
        className="absolute inset-0"
        style={{ backgroundSize: `${FACE_SHEET_GRID * 100}%` }}
      />
    </span>
  );
}
