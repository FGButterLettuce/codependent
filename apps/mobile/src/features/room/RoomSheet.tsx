import { useNavigation, type StaticScreenProps } from "@react-navigation/native";
import { colorForName } from "@t3tools/client-runtime/room/colors";
import {
  type EnvironmentId,
  MEMBER_NAME_MAX_LENGTH,
  ROOM_AGENT_CHARACTER_COLORS,
  ROOM_AGENT_CHARACTERS,
  ROOM_AGENT_STYLES,
  ROOM_COLORS,
  type RoomAgent,
  roomAgentCharacter,
  roomThreadAgent,
  type RoomColor,
  type RoomLook,
  type RoomWallpaper as Wallpaper,
  type ThreadId,
} from "@t3tools/contracts";
import * as Haptics from "expo-haptics";
import { msg, T, useGT, useMessages, Var } from "gt-react-native";
import { type ReactNode, useState } from "react";
import { Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppBar } from "../../components/ui/AppBar";
import { SymbolView } from "../../components/ui/AppSymbol";
import { AppText as Text } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import * as Dialog from "../../components/ui/Dialog";
import { ScreenContent } from "../../components/ui/ScreenContent";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { SheetHeader } from "../../components/ui/SheetHeader";
import { cn } from "../../lib/cn";
import { saveMobilePreferences } from "../../state/preferences";
import { useAgentAway, useRoomLive, useRoomLook, useThreadAgent } from "../../state/room";
import { useAtomCommand } from "../../state/use-atom-command";
import { AGENT_STYLES } from "./agentStyles";
import { AgentFace, PersonFace, StillFace } from "./RoomFace";
import { useRoomPalette } from "./roomPalette";
import { pickRoomPicture } from "./roomPicture";
import { RoomWallpaper } from "./RoomWallpaper";
import { useAgentReaction } from "./useAgentReaction";
import { useRoomChange } from "./useRoomChange";

type Look = NonNullable<ReturnType<typeof useRoomLook>>;
type RoomView = "here" | "you" | "agent" | "wallpaper";

const COLOR_NAMES: Record<RoomColor, string> = {
  red: msg("Red"),
  orange: msg("Orange"),
  amber: msg("Amber"),
  lime: msg("Lime"),
  green: msg("Green"),
  teal: msg("Teal"),
  sky: msg("Sky"),
  indigo: msg("Indigo"),
  violet: msg("Violet"),
  pink: msg("Pink"),
};

/** Who is here, and how everyone, the agent and the chat look. */
export function RoomSheet({
  route,
}: StaticScreenProps<{ readonly environmentId: EnvironmentId; readonly threadId: ThreadId }>) {
  const { environmentId, threadId } = route.params;
  const gt = useGT();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const room = useRoomLook(environmentId);
  // Until one agent is dressed up for the whole room, you start from the one in this chat.
  const look = room && { ...room, agent: roomThreadAgent(room.agent, threadId) };
  const [view, setView] = useState<RoomView>("here");
  const close = () => navigation.goBack();
  const title = gt`The room`;
  const content = (
    <ScrollView
      nestedScrollEnabled
      className="flex-1"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentInsetAdjustmentBehavior={Platform.OS === "ios" ? "automatic" : "never"}
      contentContainerClassName="gap-6 px-5 pt-3"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
    >
      {look === null ? null : (
        <>
          <SegmentedControl
            selected={view}
            onSelect={setView}
            options={[
              { value: "here", label: gt`Here` },
              { value: "you", label: gt`You` },
              { value: "agent", label: look.agent.name },
              { value: "wallpaper", label: gt`Wallpaper` },
            ]}
          />
          {view === "here" ? (
            <Here environmentId={environmentId} threadId={threadId} look={look} onDone={close} />
          ) : view === "you" ? (
            <YourLook environmentId={environmentId} look={look} onSaved={() => setView("here")} />
          ) : view === "agent" ? (
            <AgentLook environmentId={environmentId} look={look} onSaved={() => setView("here")} />
          ) : (
            <WallpaperChoice environmentId={environmentId} look={look} onSaved={close} />
          )}
        </>
      )}
    </ScrollView>
  );
  return Platform.OS === "ios" ? (
    <View collapsable={false} className="flex-1 bg-sheet">
      <SheetHeader presentation="native" title={title} onClose={close} />
      {content}
    </View>
  ) : (
    <View collapsable={false} className="flex-1 bg-header">
      <AppBar sheet title={title} hideBottomBorder onBack={close} />
      <ScreenContent>{content}</ScreenContent>
    </View>
  );
}

function Here({
  environmentId,
  threadId,
  look,
  onDone,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly look: Look;
  readonly onDone: () => void;
}) {
  const live = useRoomLive(environmentId);
  const away = useAgentAway(environmentId, threadId);
  const agent = useThreadAgent(environmentId, threadId) ?? look.agent;
  const reaction = useAgentReaction(environmentId, threadId);
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [busy, setBusy] = useState(false);
  const people = look.people
    .map((person) => {
      const presence = live?.online.find((entry) => entry.key === person.key);
      return {
        ...person,
        online: presence !== undefined,
        here: presence?.viewing.includes(threadId) === true,
      };
    })
    .sort((a, b) => Number(b.here) - Number(a.here) || Number(b.online) - Number(a.online));
  const toggle = async () => {
    setBusy(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const changed = await change({ type: "away", threadId, away: away === null });
    setBusy(false);
    // The exit plays in the chat underneath.
    if (changed) onDone();
  };
  return (
    <>
      <View className="items-center gap-3 rounded-[28px] border border-border bg-card px-5 py-6">
        <AgentFace agent={agent} reaction={reaction} away={away !== null} lively size={104} />
        <View className="items-center">
          <Text className="text-xl font-t3-bold">{agent.name}</Text>
          {away === null ? null : (
            <Text className="text-sm text-foreground-muted">
              <T>
                Sent away by <Var>{away.by}</Var>
              </T>
            </Text>
          )}
        </View>
        <Button
          fullWidth
          tone={away === null ? "secondary" : "primary"}
          label={away === null ? gt`Send away` : `👏 ${gt`Call back`}`}
          loading={busy}
          onPress={() => void toggle()}
        />
      </View>
      <View className="gap-1">
        {people.map((person) => (
          <View key={person.key} className="flex-row items-center gap-3 py-1.5">
            <PersonFace
              name={person.name}
              color={person.color}
              picture={person.picture}
              dimmed={!person.online}
              size={42}
            />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="font-t3-medium text-base">
                {person.key === look.you ? (
                  <T>
                    <Var>{person.name}</Var> (you)
                  </T>
                ) : (
                  person.name
                )}
              </Text>
              <Text className="text-sm text-foreground-muted">
                {person.here
                  ? gt`In this thread`
                  : person.online
                    ? gt`Online`
                    : gt`Not here right now`}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

function Field({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <View className="gap-2.5">
      <Text className="text-sm text-foreground-muted">{label}</Text>
      {children}
    </View>
  );
}

function ColorChoice({
  value,
  onChange,
  none,
}: {
  readonly value: RoomColor | null;
  readonly onChange: (color: RoomColor | null) => void;
  /** Label of the choice for no color. Left out where a color is required. */
  readonly none?: string;
}) {
  const messages = useMessages();
  const palette = useRoomPalette();
  const choices: ReadonlyArray<RoomColor | null> = [...(none ? [null] : []), ...ROOM_COLORS];
  return (
    <View className="flex-row flex-wrap gap-3">
      {choices.map((color) => (
        <Pressable
          key={color ?? "none"}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === color }}
          accessibilityLabel={color === null ? none : messages(COLOR_NAMES[color])}
          onPress={() => {
            void Haptics.selectionAsync();
            onChange(color);
          }}
          className="size-11 items-center justify-center rounded-full border border-border active:opacity-70"
          style={color === null ? undefined : { backgroundColor: palette.of(color).fill }}
        >
          {value === color ? (
            <SymbolView
              name="checkmark"
              size={17}
              weight="bold"
              {...(color === null
                ? { tintColorClassName: "accent-foreground" }
                : { tintColor: palette.of(color).ink })}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

function PictureButton({
  label,
  use,
  onPicture,
}: {
  readonly label: string;
  readonly use: "face" | "wallpaper";
  readonly onPicture: (picture: string) => void;
}) {
  const [reading, setReading] = useState(false);
  const gt = useGT();
  const choose = async () => {
    setReading(true);
    const picture = await pickRoomPicture(use).catch(() => "too-big" as const);
    setReading(false);
    if (picture === "too-big") {
      Dialog.alert(gt`That picture could not be used`, gt`Try another one.`);
    } else if (picture !== null) onPicture(picture);
  };
  return <Button label={label} icon="photo" loading={reading} onPress={() => void choose()} />;
}

function SaveButton({
  onSave,
  disabled = false,
}: {
  readonly onSave: () => Promise<void>;
  readonly disabled?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const gt = useGT();
  return (
    <Button
      fullWidth
      tone="primary"
      label={gt`Save`}
      disabled={disabled}
      loading={saving}
      onPress={() => {
        setSaving(true);
        void onSave().finally(() => setSaving(false));
      }}
    />
  );
}

interface EditorProps {
  readonly environmentId: EnvironmentId;
  readonly look: Look;
  readonly onSaved: () => void;
}

function YourLook({ environmentId, look, onSaved }: EditorProps) {
  const change = useRoomChange(environmentId);
  const savePreferences = useAtomCommand(saveMobilePreferences);
  const gt = useGT();
  const palette = useRoomPalette();
  const you = look.people.find((person) => person.key === look.you);
  const name = you?.name ?? "";
  const [color, setColor] = useState<RoomColor>(you?.color ?? colorForName(name));
  const [picture, setPicture] = useState(you?.picture ?? null);
  const { bubble, name: nameColor } = palette.of(color);
  return (
    <>
      <View className="flex-row items-center gap-3">
        <PersonFace name={name} color={color} picture={picture} size={72} />
        <View
          className="shrink rounded-[20px] rounded-tl-[6px] px-3.5 py-2.5"
          style={{ backgroundColor: bubble }}
        >
          <Text className="font-t3-bold text-xs" style={{ color: nameColor }}>
            {name}
          </Text>
          <Text className="text-base">
            <T>who touched the config</T>
          </Text>
        </View>
      </View>
      <Field label={gt`Your color`}>
        <ColorChoice value={color} onChange={(next) => next && setColor(next)} />
      </Field>
      <Field label={gt`Your picture`}>
        <View className="flex-row gap-2">
          <PictureButton
            use="face"
            label={picture === null ? gt`Add a picture` : gt`Change picture`}
            onPicture={setPicture}
          />
          {picture === null ? null : (
            <Button tone="text" label={gt`Remove`} onPress={() => setPicture(null)} />
          )}
        </View>
      </Field>
      <SaveButton
        onSave={async () => {
          const next: RoomLook = { color, picture };
          if (!(await change({ type: "look", look: next }))) return;
          void savePreferences({ roomLook: next });
          onSaved();
        }}
      />
    </>
  );
}

const OFFERED_NAMES = new Set(Object.values(AGENT_STYLES).map((style) => style.name));

function AgentLook({ environmentId, look, onSaved }: EditorProps) {
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const messages = useMessages();
  const [agent, setAgent] = useState<RoomAgent>(look.agent);
  const [greeting, setGreeting] = useState(false);
  const edit = (next: Partial<RoomAgent>) => setAgent((current) => ({ ...current, ...next }));
  return (
    <>
      <View className="flex-row items-center gap-4">
        <AgentFace
          agent={agent}
          from="rest"
          reaction={greeting ? "amused" : "rest"}
          lively
          size={84}
        />
        <TextInput
          accessibilityLabel={gt`Name`}
          value={agent.name}
          maxLength={MEMBER_NAME_MAX_LENGTH}
          onChangeText={(name) => edit({ name })}
          className="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-input-border bg-input px-3.5 font-sans text-lg text-foreground"
        />
      </View>
      <Field label={gt`Look`}>
        <View className="flex-row flex-wrap justify-between gap-y-2">
          {ROOM_AGENT_CHARACTERS.map((character) => {
            const selected = agent.picture === null && roomAgentCharacter(agent) === character;
            return (
              <Pressable
                key={character}
                accessibilityRole="radio"
                accessibilityLabel={character}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setGreeting(true);
                  edit({
                    character,
                    color: ROOM_AGENT_CHARACTER_COLORS[character],
                    picture: null,
                  });
                }}
                className={cn(
                  "items-center justify-center rounded-[18px] border-2 p-1 active:opacity-70",
                  selected ? "border-foreground" : "border-transparent",
                )}
              >
                <StillFace character={character} size={42} />
              </Pressable>
            );
          })}
        </View>
      </Field>
      <Field label={gt`Personality`}>
        <View className="flex-row flex-wrap gap-2">
          {ROOM_AGENT_STYLES.map((style) => (
            <Button
              key={style}
              size="compact"
              tone={agent.style === style ? "contrast" : "secondary"}
              label={messages(AGENT_STYLES[style].label)}
              onPress={() =>
                edit({
                  style,
                  // A name someone typed stays.
                  ...(OFFERED_NAMES.has(agent.name) ? { name: AGENT_STYLES[style].name } : {}),
                })
              }
            />
          ))}
        </View>
      </Field>
      <Field label={gt`Name color`}>
        <ColorChoice value={agent.color} onChange={(color) => color && edit({ color })} />
      </Field>
      <Field label={gt`Picture`}>
        <View className="flex-row gap-2">
          <PictureButton
            use="face"
            label={agent.picture === null ? gt`Use a picture instead` : gt`Change picture`}
            onPicture={(picture) => edit({ picture })}
          />
          {agent.picture === null ? null : (
            <Button tone="text" label={gt`Remove`} onPress={() => edit({ picture: null })} />
          )}
        </View>
      </Field>
      <SaveButton
        disabled={agent.name.trim() === ""}
        onSave={async () => {
          const next = { ...agent, name: agent.name.trim() };
          if (await change({ type: "agent", agent: next })) onSaved();
        }}
      />
    </>
  );
}

function WallpaperChoice({ environmentId, look, onSaved }: EditorProps) {
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [wallpaper, setWallpaper] = useState<Wallpaper>(look.wallpaper);
  const patterns = [
    { pattern: "doodles", label: gt`Doodles` },
    { pattern: "plain", label: gt`Plain` },
  ] as const;
  return (
    <>
      <View className="flex-row gap-3">
        <Preview wallpaper={wallpaper} caption={gt`Everyone's here`} />
        <Preview wallpaper={wallpaper} away caption={gt`${{ name: look.agent.name }} is out`} />
      </View>
      <Field label={gt`Pattern`}>
        <View className="flex-row flex-wrap gap-2">
          {patterns.map(({ pattern, label }) => (
            <Button
              key={pattern}
              tone={wallpaper.pattern === pattern ? "contrast" : "secondary"}
              label={label}
              onPress={() => setWallpaper({ ...wallpaper, pattern, picture: null })}
            />
          ))}
          <PictureButton
            use="wallpaper"
            label={wallpaper.pattern === "picture" ? gt`Change picture` : gt`Your own picture`}
            onPicture={(picture) => setWallpaper({ ...wallpaper, pattern: "picture", picture })}
          />
        </View>
      </Field>
      <Field label={gt`Color`}>
        <ColorChoice
          none={gt`No color`}
          value={wallpaper.color}
          onChange={(color) => setWallpaper({ ...wallpaper, color })}
        />
      </Field>
      <SaveButton
        onSave={async () => {
          if (await change({ type: "wallpaper", wallpaper })) onSaved();
        }}
      />
    </>
  );
}

function Preview({
  wallpaper,
  away = false,
  caption,
}: {
  readonly wallpaper: Wallpaper;
  readonly away?: boolean;
  readonly caption: string;
}) {
  return (
    <View className="flex-1 gap-1.5">
      <View className="h-40 overflow-hidden rounded-[20px] border border-border">
        <RoomWallpaper wallpaper={wallpaper} away={away} tile={320} />
      </View>
      <Text numberOfLines={1} className="text-center text-xs text-foreground-muted">
        {caption}
      </Text>
    </View>
  );
}
