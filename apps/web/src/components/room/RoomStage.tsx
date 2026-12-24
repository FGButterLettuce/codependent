import {
  DEFAULT_ROOM_WALLPAPER,
  type EnvironmentId,
  type RoomEvent,
  type ThreadId,
} from "@t3tools/contracts";
import { T, useMessages, Var } from "gt-react";
import { useEffect, useState } from "react";

import { useAgentAway, useRoomLook, useThreadAgent, useRoomScene } from "~/state/room";
import { AGENT_STYLES } from "./agentStyles";
import { playClap } from "./clapSound";
import { AgentFace } from "./Face";
import { useShownRoomColor } from "./RoomTint";
import { Wallpaper } from "./Wallpaper";

const SCENE_MS = 3_200;
type Scene = Extract<RoomEvent, { readonly type: "scene" }>;

/** Behind the messages of a thread. */
export function RoomBackdrop({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId | null;
}) {
  const look = useRoomLook(environmentId);
  const away = useAgentAway(environmentId, threadId);
  const color = useShownRoomColor();
  const wallpaper = look?.wallpaper ?? DEFAULT_ROOM_WALLPAPER;
  return <Wallpaper wallpaper={{ ...wallpaper, color }} away={away !== null} />;
}

/** The agent's exits and entrances, played for everyone with the thread open. */
export function RoomScene({
  environmentId,
  threadId,
  bottom,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** Height the composer covers, so the agent walks on top of it. */
  readonly bottom: number;
}) {
  const latest = useRoomScene(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const messages = useMessages();
  // Whatever happened before this thread was opened is over.
  const [seen, setSeen] = useState<Scene | null>(latest);
  const [playing, setPlaying] = useState<Scene | null>(null);
  if (latest !== seen) {
    setSeen(latest);
    if (latest?.threadId === threadId) setPlaying(latest);
  }
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- plays the clap and clears the scene when it ends
  useEffect(() => {
    if (playing === null) return;
    if (playing.scene === "returns" && document.visibilityState === "visible") playClap();
    const timer = window.setTimeout(() => setPlaying(null), SCENE_MS);
    return () => window.clearTimeout(timer);
  }, [playing]);
  if (playing === null || agent === null) return null;
  const style = AGENT_STYLES[agent.style];
  return (
    <div
      role="status"
      data-scene={playing.scene}
      className="room-scene pointer-events-none absolute inset-x-0 z-10 flex justify-center overflow-x-clip pt-24"
      style={{ bottom: bottom + 12 }}
    >
      {playing.scene === "returns" ? (
        <div aria-hidden className="room-scene-claps">
          {["👏", "👏", "👏", "👏", "👏"].map((clap, index) => (
            // The five hands never change order.
            // oxlint-disable-next-line react/no-array-index-key
            <span key={index}>{clap}</span>
          ))}
        </div>
      ) : null}
      <div className="room-scene-agent flex items-end gap-2">
        <AgentFace
          agent={agent}
          from="rest"
          reaction={playing.scene === "returns" ? "amused" : "skeptical"}
          className="size-14"
        />
        <div className="mb-4 max-w-72 rounded-2xl rounded-bl-sm border bg-popover px-3 py-2 shadow-md">
          <p className="text-sm font-medium" dir="auto">
            {messages(playing.scene === "returns" ? style.returns : style.leaves)}
          </p>
          <p className="text-2xs text-muted-foreground" dir="auto">
            {playing.scene === "returns" ? (
              <T>
                <Var>{playing.by}</Var> clapped for <Var>{agent.name}</Var>
              </T>
            ) : (
              <T>
                <Var>{playing.by}</Var> sent <Var>{agent.name}</Var> away
              </T>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
