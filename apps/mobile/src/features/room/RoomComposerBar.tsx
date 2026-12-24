import { settlePromise } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import * as Haptics from "expo-haptics";
import { T, useGT, Var } from "gt-react-native";
import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";

import { AppText as Text } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { useAgentAway, useRoomLive, useRoomLook, useThreadAgent } from "../../state/room";
import { AgentFace, PersonFace } from "./RoomFace";
import { useRoomChange } from "./useRoomChange";

/** Above the composer: who is typing, and the clap that calls the agent back. */
export function RoomComposerBar({
  environmentId,
  threadId,
  onClap,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** Runs once the agent is back, to give it something to answer. */
  readonly onClap: () => Promise<void>;
}) {
  const look = useRoomLook(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const live = useRoomLive(environmentId);
  const away = useAgentAway(environmentId, threadId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [clapping, setClapping] = useState(false);
  if (look === null || agent === null || live === null) return null;
  const typing = live.online
    .filter((presence) => presence.key !== look.you && presence.typing.includes(threadId))
    .flatMap((presence) => look.people.find((person) => person.key === presence.key) ?? []);
  const clap = async () => {
    setClapping(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    if (await change({ type: "away", threadId, away: false })) await settlePromise(onClap);
    setClapping(false);
  };
  return (
    <>
      {typing.length > 0 ? (
        <Animated.View
          accessibilityLiveRegion="polite"
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(160)}
          className="mb-1.5 ml-4 max-w-[80%] flex-row items-center gap-1.5 self-start rounded-full border border-border bg-sheet-solid py-1 pl-1 pr-3"
        >
          <View className="flex-row">
            {typing.slice(0, 3).map((person, index) => (
              <View key={person.key} style={index === 0 ? undefined : { marginLeft: -6 }}>
                <PersonFace
                  name={person.name}
                  color={person.color}
                  picture={person.picture}
                  size={22}
                />
              </View>
            ))}
          </View>
          <Text numberOfLines={1} className="shrink text-xs text-foreground-secondary">
            <T>
              <Var>{typing.map((person) => person.name).join(", ")}</Var> typing…
            </T>
          </Text>
        </Animated.View>
      ) : null}
      {away !== null ? (
        <Animated.View
          entering={FadeInDown.duration(220)}
          exiting={FadeOut.duration(140)}
          className="mx-4 mb-2 flex-row items-center gap-3 rounded-[22px] border border-border bg-sheet-solid p-2 pl-3"
        >
          <AgentFace agent={agent} away size={34} />
          <Text numberOfLines={1} className="min-w-0 flex-1 font-t3-medium text-sm">
            <T>
              <Var>{agent.name}</Var> is out of the room
            </T>
          </Text>
          <Button
            tone="primary"
            size="compact"
            label={`👏 ${gt`Clap`}`}
            accessibilityLabel={gt`Clap for ${{ name: agent.name }}`}
            loading={clapping}
            onPress={() => void clap()}
          />
        </Animated.View>
      ) : null}
    </>
  );
}
