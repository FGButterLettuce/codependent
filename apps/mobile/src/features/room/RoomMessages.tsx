import type { AgentReaction } from "@t3tools/client-runtime/room/agent-reaction";
import { colorForName } from "@t3tools/client-runtime/room/colors";
import {
  type EnvironmentId,
  type MemberMessageAttribution,
  type RoomAgent,
  type RoomColor,
  roomPersonKey,
  type ThreadId,
} from "@t3tools/contracts";
import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText as Text } from "../../components/ui/AppText";
import { useAgentAway, useRoomLook, useThreadAgent } from "../../state/room";
import type { AgentTurnRow } from "./agentTurns";
import { AgentFace, PersonFace } from "./RoomFace";
import { useRoomPalette } from "./roomPalette";
import { useFinishing } from "./useAgentReaction";

/** Space between the edge of the agent's card and what is on it. */
export const AGENT_CARD_PADDING = 10;
/** Everyone's face beside their messages, people and agent alike. */
const SENDER_FACE_SIZE = 30;
/** Room on the left for that face. */
export const SENDER_FACE_GUTTER = 36;
const CARD_RADIUS = 20;
const TAIL_RADIUS = 6;

export interface MessageSender {
  readonly name: string;
  readonly color: RoomColor;
  readonly picture: string | null;
  readonly mine: boolean;
  readonly bubble: string;
  readonly nameColor: string;
}

/** How the people and the agent of a chat look, for its message rows. Null before it is known. */
export function useRoomMessages(environmentId: EnvironmentId, threadId: ThreadId) {
  const look = useRoomLook(environmentId);
  const agent = useThreadAgent(environmentId, threadId);
  const away = useAgentAway(environmentId, threadId) !== null;
  const palette = useRoomPalette();
  if (look === null || agent === null) return null;
  return {
    agent,
    agentBubble: palette.agentBubble,
    paper: palette.wallpaper(look.wallpaper.color, away).paper,
    agentName: palette.of(agent.color).name,
    away,
    /** Null while only one person uses the computer, whose messages keep the theme's color. */
    sender: (
      member: MemberMessageAttribution | undefined,
      /** Written here and not yet back from the server, which adds the name. */
      sending: boolean,
    ): MessageSender | null => {
      const key =
        member !== undefined
          ? roomPersonKey(member)
          : sending && look.people.length > 1
            ? look.you
            : null;
      if (key === null) return null;
      const person = look.people.find((candidate) => candidate.key === key);
      const name = person?.name ?? member?.name;
      if (name === undefined) return null;
      const color = person?.color ?? colorForName(name);
      const { bubble, name: nameColor } = palette.of(color);
      return {
        name,
        color,
        picture: person?.picture ?? null,
        mine: key === look.you,
        bubble,
        nameColor,
      };
    },
  };
}
export type RoomMessages = NonNullable<ReturnType<typeof useRoomMessages>>;

/** The corners of someone's bubble: the one beside their face is nearly square. */
export const bubbleCorners = (sender: MessageSender, startsGroup: boolean) =>
  startsGroup
    ? sender.mine
      ? { borderTopRightRadius: TAIL_RADIUS }
      : { borderTopLeftRadius: TAIL_RADIUS }
    : null;

export function SenderFace({ sender }: { readonly sender: MessageSender }) {
  return (
    <View className="absolute left-0 top-0">
      <PersonFace
        name={sender.name}
        color={sender.color}
        picture={sender.picture}
        size={SENDER_FACE_SIZE}
      />
    </View>
  );
}

export function SenderName({ sender }: { readonly sender: MessageSender }) {
  return (
    <Text numberOfLines={1} className="font-t3-bold text-xs" style={{ color: sender.nameColor }}>
      {sender.name}
    </Text>
  );
}

/** One row of the card that holds a turn of the agent. The rows join into one card. */
export function AgentCardRow({
  room,
  turn,
  children,
}: {
  readonly room: RoomMessages;
  readonly turn: AgentTurnRow;
  readonly children: ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: room.agentBubble,
        marginLeft: SENDER_FACE_GUTTER,
        paddingHorizontal: AGENT_CARD_PADDING,
        borderCurve: "continuous",
        ...(turn.first && {
          paddingTop: 8,
          borderTopLeftRadius: turn.face === null ? CARD_RADIUS : TAIL_RADIUS,
          borderTopRightRadius: CARD_RADIUS,
        }),
        ...(turn.last && {
          paddingBottom: 6,
          marginBottom: 14,
          borderBottomLeftRadius: CARD_RADIUS,
          borderBottomRightRadius: CARD_RADIUS,
        }),
      }}
    >
      {turn.face === null ? null : (
        <AgentTurnHeader
          agent={room.agent}
          nameColor={room.agentName}
          reaction={turn.face.reaction}
          endedAt={turn.face.endedAt}
        />
      )}
      {children}
    </View>
  );
}

function AgentTurnHeader({
  agent,
  nameColor,
  reaction,
  endedAt,
}: {
  readonly agent: RoomAgent;
  readonly nameColor: string;
  readonly reaction: AgentReaction;
  readonly endedAt: string | undefined;
}) {
  return (
    <>
      <View className="absolute top-0" style={{ left: -SENDER_FACE_GUTTER }}>
        <AgentFace
          agent={agent}
          reaction={useFinishing(reaction, endedAt)}
          size={SENDER_FACE_SIZE}
        />
      </View>
      <Text
        numberOfLines={1}
        className="mb-1 px-1 font-t3-bold text-xs"
        style={{ color: nameColor }}
      >
        {agent.name}
      </Text>
    </>
  );
}
