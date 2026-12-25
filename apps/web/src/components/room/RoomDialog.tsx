import { useAtomValue } from "@effect/atom-react";
import {
  type EnvironmentId,
  MEMBER_NAME_MAX_LENGTH,
  ROOM_AGENT_CHARACTER_COLORS,
  ROOM_AGENT_CHARACTERS,
  ROOM_AGENT_STYLES,
  roomAgentCharacter,
  roomThreadAgent,
  ROOM_COLORS,
  type RoomAgent,
  type RoomColor,
  type RoomLook,
  type RoomWallpaper,
} from "@t3tools/contracts";
import { useParams } from "@tanstack/react-router";
import { CheckIcon, ImagePlusIcon } from "lucide-react";
import { T, useGT, useMessages, Var } from "gt-react";
import { type ReactNode, useRef, useState } from "react";

import { cn } from "~/lib/utils";
import { useRoomLook } from "~/state/room";
import { resolveThreadRouteTarget } from "~/threadRoutes";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { toastManager } from "../ui/toast";
import { Toggle, ToggleGroup } from "../ui/toggle-group";
import { AGENT_STYLES } from "./agentStyles";
import { AgentFace, PersonFace } from "./Face";
import { faceFromFile, wallpaperFromFile } from "./faceImage";
import { saveOwnLook } from "./ownLook";
import { closeRoomDialog, openRoomDialog, roomDialogAtom } from "./roomDialogStore";
import { colorForName, ROOM_COLOR_NAMES } from "./roomColors";
import { useRoomChange } from "./useRoomChange";
import { Wallpaper } from "./Wallpaper";

type LookEvent = NonNullable<ReturnType<typeof useRoomLook>>;

export function RoomDialog() {
  const open = useAtomValue(roomDialogAtom);
  const room = useRoomLook(open?.environmentId);
  const route = resolveThreadRouteTarget(useParams({ strict: false }));
  const gt = useGT();
  if (open === null || room === null) return null;
  // Until one agent is dressed up for the whole room, you start from the one in this chat.
  const look =
    route?.kind === "server"
      ? { ...room, agent: roomThreadAgent(room.agent, route.threadRef.threadId) }
      : room;
  const { environmentId, view } = open;
  return (
    <Dialog open onOpenChange={(next) => (next ? undefined : closeRoomDialog())}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            <T>Make it yours</T>
          </DialogTitle>
          <ToggleGroup
            className="mt-2"
            value={[view]}
            onValueChange={([next]) => {
              if (next === "you" || next === "agent" || next === "wallpaper") {
                openRoomDialog(environmentId, next);
              }
            }}
          >
            <Toggle value="you">{gt`You`}</Toggle>
            <Toggle value="agent">{look.agent.name}</Toggle>
            <Toggle value="wallpaper">{gt`Wallpaper`}</Toggle>
          </ToggleGroup>
        </DialogHeader>
        {view === "you" ? (
          <YourLook environmentId={environmentId} look={look} />
        ) : view === "agent" ? (
          <AgentLook environmentId={environmentId} look={look} />
        ) : (
          <WallpaperChoice environmentId={environmentId} look={look} />
        )}
      </DialogPopup>
    </Dialog>
  );
}

function Field({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-xs text-muted-foreground">{label}</legend>
      {children}
    </fieldset>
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
  const choices: ReadonlyArray<RoomColor | null> = [...(none ? [null] : []), ...ROOM_COLORS];
  return (
    <div className="flex flex-wrap gap-2">
      {choices.map((color) => (
        <button
          key={color ?? "none"}
          type="button"
          aria-pressed={value === color}
          aria-label={color === null ? none : messages(ROOM_COLOR_NAMES[color])}
          data-room-color={color ?? undefined}
          onClick={() => onChange(color)}
          className={cn(
            "grid size-8 cursor-pointer place-items-center rounded-full border focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground",
            color === null
              ? "bg-(--theme-background) text-foreground"
              : "bg-(--room-fill) text-(--room-ink)",
          )}
        >
          {value === color ? <CheckIcon aria-hidden className="size-4" /> : null}
        </button>
      ))}
    </div>
  );
}

function PictureButton({
  label,
  read,
  onPicture,
}: {
  readonly label: string;
  readonly read: (file: Blob) => Promise<string | null>;
  readonly onPicture: (picture: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const gt = useGT();
  const choose = async (file: File) => {
    setReading(true);
    const picture = await read(file).catch(() => null);
    setReading(false);
    if (picture !== null) return onPicture(picture);
    toastManager.add({
      type: "error",
      title: gt`That picture could not be used`,
      description: gt`Try a PNG or a JPEG.`,
    });
  };
  return (
    <>
      <Button size="sm" variant="outline" disabled={reading} onClick={() => input.current?.click()}>
        <ImagePlusIcon aria-hidden />
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Choosing the same file again has to count as a change.
          event.target.value = "";
          if (file) void choose(file);
        }}
      />
    </>
  );
}

function SaveFooter({
  onSave,
  disabled = false,
}: {
  readonly onSave: () => Promise<boolean>;
  readonly disabled?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <DialogFooter>
      <Button variant="ghost" onClick={closeRoomDialog}>
        <T>Cancel</T>
      </Button>
      <Button
        disabled={disabled || saving}
        onClick={() => {
          setSaving(true);
          void onSave().then((saved) => {
            setSaving(false);
            if (saved) closeRoomDialog();
          });
        }}
      >
        <T>Save</T>
      </Button>
    </DialogFooter>
  );
}

function YourLook({
  environmentId,
  look,
}: {
  readonly environmentId: EnvironmentId;
  readonly look: LookEvent;
}) {
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const you = look.people.find((person) => person.key === look.you);
  const name = you?.name ?? "";
  const [color, setColor] = useState<RoomColor>(you?.color ?? colorForName(name));
  const [picture, setPicture] = useState(you?.picture ?? null);
  return (
    <>
      <DialogPanel>
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <PersonFace name={name} color={color} picture={picture} className="size-16" />
            <div className="min-w-0" data-room-color={color}>
              <p className="mb-1 text-xs font-medium text-(--room-name)" dir="auto">
                {name}
              </p>
              <p className="rounded-2xl rounded-tl-md bg-(--room-bubble) px-3 py-2 text-sm">
                <T>who touched the config</T>
              </p>
            </div>
          </div>
          <Field label={gt`Your color`}>
            <ColorChoice value={color} onChange={(next) => next && setColor(next)} />
          </Field>
          <Field label={gt`Your picture`}>
            <div className="flex gap-2">
              <PictureButton
                label={picture === null ? gt`Add a picture` : gt`Change picture`}
                read={faceFromFile}
                onPicture={setPicture}
              />
              {picture === null ? null : (
                <Button size="sm" variant="ghost" onClick={() => setPicture(null)}>
                  <T>Remove</T>
                </Button>
              )}
            </div>
          </Field>
        </div>
      </DialogPanel>
      <SaveFooter
        onSave={async () => {
          const next: RoomLook = { color, picture };
          const saved = await change({ type: "look", look: next });
          if (saved) saveOwnLook(next);
          return saved;
        }}
      />
    </>
  );
}

const OFFERED_NAMES = new Set(Object.values(AGENT_STYLES).map((style) => style.name));

function AgentLook({
  environmentId,
  look,
}: {
  readonly environmentId: EnvironmentId;
  readonly look: LookEvent;
}) {
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const messages = useMessages();
  const [agent, setAgent] = useState<RoomAgent>(look.agent);
  const [hovered, setHovered] = useState<string | null>(null);
  const edit = (next: Partial<RoomAgent>) => setAgent((current) => ({ ...current, ...next }));
  return (
    <>
      <DialogPanel>
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <AgentFace agent={agent} lively className="size-16" />
            <label className="min-w-0 flex-1 space-y-1 text-xs text-muted-foreground">
              <T>Name</T>
              <Input
                value={agent.name}
                maxLength={MEMBER_NAME_MAX_LENGTH}
                dir="auto"
                onChange={(event) => edit({ name: event.target.value })}
              />
            </label>
          </div>
          <Field label={gt`Look`}>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {ROOM_AGENT_CHARACTERS.map((character) => (
                <button
                  key={character}
                  type="button"
                  aria-label={character}
                  onPointerEnter={() => setHovered(character)}
                  onPointerLeave={() => setHovered(null)}
                  aria-pressed={agent.picture === null && roomAgentCharacter(agent) === character}
                  onClick={() =>
                    edit({
                      character,
                      color: ROOM_AGENT_CHARACTER_COLORS[character],
                      picture: null,
                    })
                  }
                  className="flex aspect-square cursor-pointer items-center justify-center rounded-xl hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-foreground/60"
                >
                  <AgentFace
                    agent={{ style: agent.style, character, picture: null }}
                    reaction={hovered === character ? "amused" : "rest"}
                    className="size-10"
                  />
                </button>
              ))}
            </div>
          </Field>
          <Field label={gt`Personality`}>
            <div className="flex flex-wrap gap-2">
              {ROOM_AGENT_STYLES.map((style) => (
                <Button
                  key={style}
                  size="sm"
                  variant={agent.style === style ? "default" : "outline"}
                  aria-pressed={agent.style === style}
                  onClick={() =>
                    edit({
                      style,
                      // A name someone typed stays.
                      ...(OFFERED_NAMES.has(agent.name) ? { name: AGENT_STYLES[style].name } : {}),
                    })
                  }
                >
                  {messages(AGENT_STYLES[style].label)}
                </Button>
              ))}
            </div>
          </Field>
          <Field label={gt`Name color`}>
            <ColorChoice value={agent.color} onChange={(color) => color && edit({ color })} />
          </Field>
          <Field label={gt`Picture`}>
            <div className="flex gap-2">
              <PictureButton
                label={agent.picture === null ? gt`Use a picture instead` : gt`Change picture`}
                read={faceFromFile}
                onPicture={(picture) => edit({ picture })}
              />
              {agent.picture === null ? null : (
                <Button size="sm" variant="ghost" onClick={() => edit({ picture: null })}>
                  <T>Back to the drawn face</T>
                </Button>
              )}
            </div>
          </Field>
        </div>
      </DialogPanel>
      <SaveFooter
        disabled={agent.name.trim() === ""}
        onSave={() => change({ type: "agent", agent: { ...agent, name: agent.name.trim() } })}
      />
    </>
  );
}

function WallpaperChoice({
  environmentId,
  look,
}: {
  readonly environmentId: EnvironmentId;
  readonly look: LookEvent;
}) {
  const change = useRoomChange(environmentId);
  const gt = useGT();
  const [wallpaper, setWallpaper] = useState<RoomWallpaper>(look.wallpaper);
  const patterns = [
    { pattern: "doodles", label: gt`Doodles` },
    { pattern: "plain", label: gt`Plain` },
  ] as const;
  return (
    <>
      <DialogPanel>
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Preview wallpaper={wallpaper} caption={gt`Everyone's here`} />
            <Preview wallpaper={wallpaper} away caption={gt`${{ name: look.agent.name }} is out`} />
          </div>
          <Field label={gt`Pattern`}>
            <div className="flex flex-wrap gap-2">
              {patterns.map(({ pattern, label }) => (
                <Button
                  key={pattern}
                  size="sm"
                  variant={wallpaper.pattern === pattern ? "default" : "outline"}
                  aria-pressed={wallpaper.pattern === pattern}
                  onClick={() => setWallpaper({ ...wallpaper, pattern, picture: null })}
                >
                  {label}
                </Button>
              ))}
              <PictureButton
                label={wallpaper.pattern === "picture" ? gt`Change picture` : gt`Your own picture`}
                read={wallpaperFromFile}
                onPicture={(picture) => setWallpaper({ ...wallpaper, pattern: "picture", picture })}
              />
            </div>
          </Field>
          <Field label={gt`Color`}>
            <ColorChoice
              none={gt`No color`}
              value={wallpaper.color}
              onChange={(color) => setWallpaper({ ...wallpaper, color })}
            />
          </Field>
        </div>
      </DialogPanel>
      <SaveFooter onSave={() => change({ type: "wallpaper", wallpaper })} />
    </>
  );
}

function Preview({
  wallpaper,
  away = false,
  caption,
}: {
  readonly wallpaper: RoomWallpaper;
  readonly away?: boolean;
  readonly caption: string;
}) {
  return (
    <figure>
      <div className={cn("relative h-32 overflow-hidden rounded-xl border")}>
        <Wallpaper wallpaper={wallpaper} away={away} />
      </div>
      <figcaption className="mt-1 truncate text-center text-2xs text-muted-foreground">
        <Var>{caption}</Var>
      </figcaption>
    </figure>
  );
}
