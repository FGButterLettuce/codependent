import { ROOM_FACE_MAX_CHARS, ROOM_FACE_SIZE, ROOM_WALLPAPER_MAX_CHARS } from "@t3tools/contracts";

const WALLPAPER_MAX_SIDE = 1_920;
const QUALITIES = [0.86, 0.72, 0.58, 0.44] as const;

async function encode(canvas: OffscreenCanvas, maxChars: number): Promise<string | null> {
  for (const quality of QUALITIES) {
    let blob = await canvas.convertToBlob({ type: "image/webp", quality });
    // Safari cannot write WebP and answers with a much larger PNG.
    if (blob.type !== "image/webp") {
      blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
    }
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(String(reader.result)));
      reader.addEventListener("error", () => reject(new Error("Could not read the picture.")));
      reader.readAsDataURL(blob);
    });
    if (url.length <= maxChars) return url;
  }
  return null;
}

/** Redrawing a picture also drops its metadata, such as where a photo was taken. */
async function draw(
  file: Blob,
  place: (image: ImageBitmap) => {
    readonly width: number;
    readonly height: number;
    readonly crop: readonly [x: number, y: number, width: number, height: number];
  },
): Promise<OffscreenCanvas> {
  const image = await createImageBitmap(file);
  try {
    const { width, height, crop } = place(image);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("This browser cannot draw pictures.");
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, ...crop, 0, 0, width, height);
    return canvas;
  } finally {
    image.close();
  }
}

/** The middle square of a picture, small enough to send to everyone. Null when it stays too big. */
export async function faceFromFile(file: Blob): Promise<string | null> {
  const canvas = await draw(file, (image) => {
    const side = Math.min(image.width, image.height);
    return {
      width: ROOM_FACE_SIZE,
      height: ROOM_FACE_SIZE,
      crop: [(image.width - side) / 2, (image.height - side) / 2, side, side],
    };
  });
  return encode(canvas, ROOM_FACE_MAX_CHARS);
}

export async function wallpaperFromFile(file: Blob): Promise<string | null> {
  const canvas = await draw(file, (image) => {
    const scale = Math.min(1, WALLPAPER_MAX_SIDE / Math.max(image.width, image.height));
    return {
      width: Math.max(1, Math.round(image.width * scale)),
      height: Math.max(1, Math.round(image.height * scale)),
      crop: [0, 0, image.width, image.height],
    };
  });
  return encode(canvas, ROOM_WALLPAPER_MAX_CHARS);
}
