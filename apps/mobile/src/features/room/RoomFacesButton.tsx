import { useAtomValue } from "@effect/atom-react";
import { useNavigation } from "@react-navigation/native";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { useGT } from "gt-react-native";
import { AsyncResult } from "effect/reactivity";
import { useEffect, useRef } from "react";
import { Keyboard, Pressable, View } from "react-native";

import { mobilePreferencesAtom } from "../../state/preferences";
import { isOnline, useAgentAway, useRoomLive, useRoomLook, useThreadAgent } from "../../state/room";
import { AgentFace, PersonFace } from "./RoomFace";
import { useAgentReaction } from "./useAgentReaction";
import { useRoomChange } from "./useRoomChange";

const FACES = 2;

/** The agent and the others who are online, at the top of a thread. Opens the room. */
export function RoomFacesButton({
  environmentId,
  threadId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
}) {
  const gt = useGT();
  const navigation = useNavigation();
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const away = useAgentAway(environmentId, threadId) !== null;
  const reaction = useAgentReaction(environmentId, threadId);
  useOwnLook(environmentId);
  if (look === null || agent === null) return null;
  const others = look.people.filter(
    (person) => person.key !== look.you && isOnline(live?.online ?? [], person.key),
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={gt`The room`}
      hitSlop={6}
      onPress={() => {
        Keyboard.dismiss();
        navigation.navigate("Room", { environmentId, threadId });
      }}
      className="h-9 flex-row items-center px-1 active:opacity-70"
    >
      {others.slice(0, FACES).map((person, index) => (
        <View key={person.key} style={index === 0 ? undefined : { marginLeft: -10 }}>
          <PersonFace name={person.name} color={person.color} picture={person.picture} size={28} />
        </View>
      ))}
      <View style={others.length === 0 ? undefined : { marginLeft: -4 }}>
        <AgentFace agent={agent} reaction={reaction} away={away} lively size={32} />
      </View>
    </Pressable>
  );
}

/** Brings the look you already picked on this phone to a computer you just joined. */
function useOwnLook(environmentId: EnvironmentId) {
  const look = useRoomLook(environmentId);
  const change = useRoomChange(environmentId);
  const saved = useAtomValue(mobilePreferencesAtom, (preferences) =>
    AsyncResult.isSuccess(preferences) ? preferences.value.roomLook : undefined,
  );
  const settled = useRef<EnvironmentId | null>(null);
  const you = look?.people.find((person) => person.key === look.you);
  const picked = you !== undefined && (you.color !== null || you.picture !== null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- sends this phone's saved look to a computer that has none, once per computer
  useEffect(() => {
    if (you === undefined || settled.current === environmentId) return;
    if (!picked && saved === undefined) return;
    settled.current = environmentId;
    if (!picked && saved !== undefined) void change({ type: "look", look: saved });
  }, [you, picked, saved, environmentId, change]);
}
