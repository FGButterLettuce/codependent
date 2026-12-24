import type { EnvironmentId, RoomAgent, RoomEvent, ThreadId } from "@t3tools/contracts";
import * as Haptics from "expo-haptics";
import { T, useMessages, Var } from "gt-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppText as Text } from "../../components/ui/AppText";
import { isAppActive, useReduceMotionEnabled } from "../../lib/appState";
import { useRoomScene, useThreadAgent } from "../../state/room";
import { AGENT_STYLES } from "./agentStyles";
import { AgentFace } from "./RoomFace";

const SCENE_MS = 3_200;
const CLAPS = 5;
type Scene = Extract<RoomEvent, { readonly type: "scene" }>;

/** The agent's exits and entrances, played for everyone with the thread open. */
export function RoomScene({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
}) {
  const latest = useRoomScene(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  // Whatever happened before this thread was opened is over.
  const [seen, setSeen] = useState<Scene | null>(latest);
  const [playing, setPlaying] = useState<{ readonly scene: Scene; readonly id: number } | null>(
    null,
  );
  if (latest !== seen) {
    setSeen(latest);
    if (latest?.threadId === threadId) setPlaying({ scene: latest, id: (playing?.id ?? 0) + 1 });
  }
  if (playing === null || agent === null) return null;
  return (
    <Playing
      key={playing.id}
      scene={playing.scene}
      agent={agent}
      onEnd={() => setPlaying((current) => (current?.id === playing.id ? null : current))}
    />
  );
}

function Playing({
  scene,
  agent,
  onEnd,
}: {
  readonly scene: Scene;
  readonly agent: RoomAgent;
  readonly onEnd: () => void;
}) {
  const messages = useMessages();
  const reducedMotion = useReduceMotionEnabled();
  const { width } = useWindowDimensions();
  const clock = useSharedValue(0);
  const returns = scene.scene === "returns";
  const play = useEffectEvent(() => {
    clock.set(withTiming(1, { duration: SCENE_MS, easing: Easing.linear }));
    const claps = returns && isAppActive() ? [0, 180, 360] : [];
    const timers = claps.map((delay) =>
      setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), delay),
    );
    timers.push(setTimeout(onEnd, SCENE_MS));
    return timers;
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- plays the scene once and clears it when it ends
  useEffect(() => {
    const timers = play();
    return () => timers.forEach(clearTimeout);
  }, []);
  const agentStyle = useAnimatedStyle(() => {
    const t = clock.get();
    const shown = Math.min(1, t / 0.08) * Math.min(1, (1 - t) / 0.12);
    if (reducedMotion) return { opacity: shown };
    // It hops in from the side, or says its line and hops out of the door.
    const walk = returns ? Math.max(0, 1 - t / 0.26) : Math.max(0, (t - 0.62) / 0.3);
    const hop = walk > 0 && walk < 1 ? Math.abs(Math.sin(walk * Math.PI * 3)) * 22 : 0;
    return {
      opacity: returns ? Math.min(1, (1 - t) / 0.12) : shown,
      transform: [{ translateX: walk * width * (returns ? -0.8 : 0.9) }, { translateY: -hop }],
    };
  });
  const style = AGENT_STYLES[agent.style];
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" className="mb-3 items-center">
      {returns && !reducedMotion ? (
        <View className="absolute bottom-20 flex-row gap-6">
          {Array.from({ length: CLAPS }, (_, index) => (
            // The hands never change order.
            <Clap key={index} index={index} clock={clock} />
          ))}
        </View>
      ) : null}
      <Animated.View className="max-w-[88%] flex-row items-end gap-2" style={agentStyle}>
        <AgentFace
          agent={agent}
          from="rest"
          reaction={returns ? "amused" : "skeptical"}
          size={60}
        />
        <View className="mb-4 shrink rounded-[18px] rounded-bl-[4px] border border-border bg-sheet-solid px-3.5 py-2">
          <Text className="font-t3-medium text-sm">
            {messages(returns ? style.returns : style.leaves)}
          </Text>
          <Text className="text-2xs text-foreground-muted">
            {returns ? (
              <T>
                <Var>{scene.by}</Var> clapped for <Var>{agent.name}</Var>
              </T>
            ) : (
              <T>
                <Var>{scene.by}</Var> sent <Var>{agent.name}</Var> away
              </T>
            )}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

function Clap({ index, clock }: { readonly index: number; readonly clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    // Each pair of hands rises on its own beat.
    const t = Math.max(0, Math.min(1, (clock.get() - (index % 3) * 0.05) / 0.45));
    return {
      opacity: t === 0 ? 0 : Math.min(1, t * 5) * (1 - t),
      transform: [
        { translateY: 24 - t * 100 },
        { scale: 0.5 + Math.min(1, t * 4) * 0.7 },
        { rotate: `${Math.sin(t * 14 + index) * 12}deg` },
      ],
    };
  });
  return (
    <Animated.Text allowFontScaling={false} style={[{ fontSize: 30 }, style]}>
      👏
    </Animated.Text>
  );
}
