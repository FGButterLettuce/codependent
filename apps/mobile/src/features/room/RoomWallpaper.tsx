import type { RoomWallpaper as Wallpaper } from "@t3tools/contracts";
import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { useRoomPalette } from "./roomPalette";

const DAY = require("../../../assets/room/doodles.webp");
const NIGHT = require("../../../assets/room/nightDoodles.webp");
const TILE = 560;
const FADE_MS = 700;

/** Fills its parent. While the agent is away the lights go down and the night drawing shows. */
export function RoomWallpaper({
  wallpaper,
  away = false,
  tile = TILE,
}: {
  readonly wallpaper: Wallpaper;
  readonly away?: boolean;
  readonly tile?: number;
}) {
  const palette = useRoomPalette();
  const { paper, line } = palette.wallpaper(wallpaper.color, away);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { pattern, picture } = wallpaper;
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      className="absolute inset-0 overflow-hidden"
      style={{ backgroundColor: paper }}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {pattern === "picture" && picture !== null ? (
        <>
          <Image source={{ uri: picture }} contentFit="cover" style={{ flex: 1 }} />
          <View
            className="absolute inset-0"
            style={{ backgroundColor: paper, opacity: away ? 0.7 : 0.35 }}
          />
        </>
      ) : null}
      {pattern === "doodles" ? (
        <Animated.View
          key={away ? "night" : "day"}
          entering={FadeIn.duration(FADE_MS)}
          exiting={FadeOut.duration(FADE_MS)}
          className="absolute inset-0"
        >
          <View
            className="flex-row flex-wrap"
            style={{
              width: Math.ceil(size.width / tile) * tile,
              opacity: palette.scheme === "dark" ? 0.08 : 0.11,
            }}
          >
            {Array.from(
              { length: Math.ceil(size.width / tile) * Math.ceil(size.height / tile) },
              (_, index) => (
                <Image
                  // Tiles never change order.
                  key={index}
                  source={away ? NIGHT : DAY}
                  tintColor={line}
                  transition={null}
                  style={{ width: tile, height: tile }}
                />
              ),
            )}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
