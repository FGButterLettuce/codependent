import { ROOM_FACE_MAX_CHARS, ROOM_FACE_SIZE, ROOM_WALLPAPER_MAX_CHARS } from "@t3tools/contracts";

import { beginForegroundHandoff } from "../../lib/foreground-handoff";

const WALLPAPER_MAX_SIDE = 1_600;
const QUALITIES = [0.86, 0.72, 0.58, 0.44] as const;

/**
 * Lets someone pick a photo and makes it small enough to send to everyone. Redrawing it also drops
 * its metadata, such as where it was taken. Null when nobody picked one, "too-big" when it stays
 * too large.
 */
export async function pickRoomPicture(
  use: "face" | "wallpaper",
): Promise<string | "too-big" | null> {
  const [picker, { ImageManipulator, SaveFormat }] = await Promise.all([
    import("expo-image-picker"),
    import("expo-image-manipulator"),
  ]);
  const endHandoff = beginForegroundHandoff();
  const picked = await picker
    .launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
      ...(use === "face" ? { allowsEditing: true, aspect: [1, 1] as [number, number] } : {}),
    })
    .finally(endHandoff);
  const asset = picked.assets?.[0];
  if (picked.canceled || asset === undefined) return null;
  const source = await ImageManipulator.manipulate(asset.uri).renderAsync();
  try {
    const edit = ImageManipulator.manipulate(source);
    if (use === "face") {
      const side = Math.min(source.width, source.height);
      edit
        .crop({
          originX: Math.floor((source.width - side) / 2),
          originY: Math.floor((source.height - side) / 2),
          width: side,
          height: side,
        })
        .resize({ width: ROOM_FACE_SIZE, height: ROOM_FACE_SIZE });
    } else {
      const scale = Math.min(1, WALLPAPER_MAX_SIDE / Math.max(source.width, source.height));
      edit.resize({ width: Math.round(source.width * scale) });
    }
    const image = await edit.renderAsync();
    try {
      const limit = use === "face" ? ROOM_FACE_MAX_CHARS : ROOM_WALLPAPER_MAX_CHARS;
      for (const compress of QUALITIES) {
        const { base64 } = await image.saveAsync({
          format: SaveFormat.JPEG,
          compress,
          base64: true,
        });
        const url = `data:image/jpeg;base64,${(base64 ?? "").replace(/\s/g, "")}`;
        if (base64 && url.length <= limit) return url;
      }
      return "too-big";
    } finally {
      image.release();
    }
  } finally {
    source.release();
  }
}
