import { playFace } from "@t3tools/client-runtime/room/face-motion";
import { type AgentReaction } from "@t3tools/client-runtime/room/agent-reaction";
import { colorForName } from "@t3tools/client-runtime/room/colors";
import {
  type RoomAgent,
  roomAgentCharacter,
  type RoomAgentCharacter,
  type RoomColor,
} from "@t3tools/contracts";
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { AppText as Text } from "../../components/ui/AppText";
import { useAppActive, useReduceMotionEnabled } from "../../lib/appState";
import { FACE_MOTIONS, FACE_SHEET_GRID, FACE_SHEETS, FACE_STILLS } from "./faceAssets";
import { useRoomPalette } from "./roomPalette";

/** A person: their picture, or a speech bubble in their color with their initial. */
export function PersonFace({
  name,
  color,
  picture,
  size,
  dimmed = false,
}: {
  readonly name: string;
  readonly color?: RoomColor | null | undefined;
  readonly picture?: string | null | undefined;
  readonly size: number;
  readonly dimmed?: boolean;
}) {
  const { fill, ink } = useRoomPalette().of(color ?? colorForName(name));
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, opacity: dimmed ? 0.45 : 1 }}
    >
      {picture ? (
        <Image
          source={{ uri: picture }}
          contentFit="cover"
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: size >= 40 ? 3 : 2,
            borderColor: fill,
          }}
        />
      ) : (
        <>
          <Svg width={size} height={size} viewBox="0 0 40 40">
            <Path
              d="M20 2.5a17.2 17.2 0 1 1-8.3 32.3L4 37.5l2.2-7.9A17.2 17.2 0 0 1 20 2.5Z"
              fill={fill}
            />
          </Svg>
          <View className="absolute inset-0 items-center justify-center">
            <Text
              allowFontScaling={false}
              className="font-t3-bold"
              style={{ color: ink, fontSize: size * 0.45, lineHeight: size * 0.58 }}
            >
              {initial}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const squircle = (size: number) =>
  ({
    width: size,
    height: size,
    borderRadius: size * 0.36,
    borderCurve: "continuous",
    overflow: "hidden",
  }) as const;

type AgentLook = Pick<RoomAgent, "style" | "character" | "picture">;

/** The agent: always a squircle, so nobody takes it for a person. */
export function AgentFace({
  agent,
  reaction = "rest",
  from,
  away = false,
  moves = true,
  lively = false,
  size,
}: {
  readonly agent: AgentLook;
  readonly reaction?: AgentReaction;
  /** Appears with this look and turns to `reaction`. Left out, it appears settled. */
  readonly from?: AgentReaction | undefined;
  readonly away?: boolean;
  readonly moves?: boolean;
  /** Blinks, and never holds a mood quite still. For the few faces that are always in view. */
  readonly lively?: boolean;
  readonly size: number;
}) {
  const character = roomAgentCharacter(agent);
  const shown = away ? "done" : reaction;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[squircle(size), away && { opacity: 0.6 }]}
    >
      {agent.picture === null ? (
        <DrawnFace
          key={character}
          character={character}
          reaction={shown}
          from={from ?? shown}
          moves={moves}
          lively={lively}
          size={size}
        />
      ) : (
        <Image
          source={{ uri: agent.picture }}
          contentFit="cover"
          style={{ width: size, height: size }}
        />
      )}
    </View>
  );
}

/** One of many faces to choose from. */
export function StillFace({
  character,
  size,
}: {
  readonly character: RoomAgentCharacter;
  readonly size: number;
}) {
  return (
    <View style={squircle(size)}>
      <Image source={FACE_STILLS[character]} style={{ width: size, height: size }} />
    </View>
  );
}

/** The drawing on the sheet that holds a reaction. */
const drawingOf = (character: RoomAgentCharacter, reaction: AgentReaction): number =>
  reaction === "rest" ? 0 : (FACE_MOTIONS[character].to[reaction].at(-1)?.[0] ?? 0);

/** Slides the character's sheet behind a window that shows one drawing at a time. */
function DrawnFace({
  character,
  reaction,
  from,
  moves,
  lively,
  size,
}: {
  readonly character: RoomAgentCharacter;
  readonly reaction: AgentReaction;
  readonly from: AgentReaction;
  readonly moves: boolean;
  readonly lively: boolean;
  readonly size: number;
}) {
  const active = useAppActive();
  const reducedMotion = useReduceMotionEnabled();
  const playing = moves && active && !reducedMotion;
  const [first] = useState(from);
  const drawing = useSharedValue(drawingOf(character, playing ? first : reaction));
  const player = useRef<ReturnType<typeof playFace>>(undefined);
  const wanted = useRef(reaction);
  const settled = useRef(first);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- runs the player's timer
  useEffect(() => {
    if (!playing) {
      drawing.set(drawingOf(character, wanted.current));
      settled.current = wanted.current;
      return;
    }
    const playback = playFace({
      motion: FACE_MOTIONS[character],
      from: settled.current,
      lively,
      show: (index) => drawing.set(index),
    });
    player.current = playback;
    playback.turnTo(wanted.current);
    return () => {
      playback.stop();
      player.current = undefined;
      settled.current = wanted.current;
    };
  }, [character, drawing, lively, playing]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- tells the player where to go
  useEffect(() => {
    wanted.current = reaction;
    if (player.current) player.current.turnTo(reaction);
    else drawing.set(drawingOf(character, reaction));
  }, [character, drawing, reaction]);

  const style = useAnimatedStyle(() => {
    const index = drawing.get();
    return {
      transform: [
        { translateX: -(index % FACE_SHEET_GRID) * size },
        { translateY: -Math.floor(index / FACE_SHEET_GRID) * size },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ width: size * FACE_SHEET_GRID, height: size * FACE_SHEET_GRID }, style]}
    >
      <Image
        source={FACE_SHEETS[character]}
        contentFit="fill"
        transition={null}
        style={{ width: size * FACE_SHEET_GRID, height: size * FACE_SHEET_GRID }}
      />
    </Animated.View>
  );
}
