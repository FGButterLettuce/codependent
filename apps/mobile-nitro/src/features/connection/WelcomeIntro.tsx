import { useEffect, useRef, useState, type ReactNode } from "react";
import { Image, View, type ViewRef } from "nitro-ui-renderer";
import {
  contentOpacity,
  duration,
  layers,
  maxLoadWait,
  motion,
  slot,
} from "@t3tools/client-runtime/welcome-motion";
import bubble from "../../../../mobile/assets/welcome-motion/bubble.png";
import curls from "../../../../mobile/assets/welcome-motion/curls.png";
import glasses from "../../../../mobile/assets/welcome-motion/glasses.png";
import agentStartled from "../../../../mobile/assets/welcome-motion/agent-startled.png";
import agentLaughing from "../../../../mobile/assets/welcome-motion/agent-laughing.png";
import logo from "../../../../mobile/assets/welcome-motion/logo.png";
import wordmarkDark from "../../../../mobile/assets/welcome-motion/wordmark-dark.png";
import wordmarkLight from "../../../../mobile/assets/welcome-motion/wordmark-light.png";

type Scheme = "light" | "dark";
async function loadLayers(scheme: Scheme) {
  const [bubbleArt, curlsArt, glassesArt, startledArt, laughingArt, logoArt, wordmarkArt] =
    await Promise.all(
      [
        bubble,
        curls,
        glasses,
        agentStartled,
        agentLaughing,
        logo,
        scheme === "dark" ? wordmarkDark : wordmarkLight,
      ].map((source) => source.loadImage()),
    );
  return {
    bubble: bubbleArt,
    curls: curlsArt,
    glasses: glassesArt,
    agentStartled: startledArt,
    agentLaughing: laughingArt,
    logo: logoArt,
    wordmark: wordmarkArt,
  };
}

type Images = Awaited<ReturnType<typeof loadLayers>>;

// The shared motion shows the logo from frame 0 for apps/mobile's launch splash. There is no
// splash here, so the logo fades in.
function logoFade(ms: number) {
  const t = Math.min(1, ms / 250);
  return t * t * (3 - 2 * t);
}

export function WelcomeIntro({
  width,
  scheme,
  children,
}: {
  width: number;
  scheme: Scheme;
  children: ReactNode;
}) {
  const [images, setImages] = useState<Images | null>();
  const content = useRef<ViewRef>(null);
  const refs = useRef<(ViewRef | null)[]>([]);
  const start = useRef<number | undefined>(undefined);
  const unit = width / slot.width;
  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => finish(null), maxLoadWait);
    function finish(result: Images | null) {
      if (!active) return;
      active = false;
      clearTimeout(timeout);
      setImages(result);
    }
    void loadLayers(scheme).then(finish, () => finish(null));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [scheme]);
  useEffect(() => {
    if (!images || !unit) return;
    let id = 0;
    function tick() {
      const now = performance.now();
      start.current ??= now;
      const elapsed = Math.min(now - start.current, duration);
      if (content.current) content.current.opacity = contentOpacity(elapsed);
      layers.forEach((layer, index) => {
        const view = refs.current[index];
        if (!view) return;
        const frame = motion(layer, elapsed);
        view.setTranslation(frame.x * unit, frame.y * unit, 0);
        view.setScale(frame.scale, frame.scale, 1);
        view.setRotation((frame.rotation * 180) / Math.PI);
        view.opacity = layer.name === "logo" ? logoFade(elapsed) : frame.opacity;
      });
      if (elapsed < duration) id = requestAnimationFrame(tick);
    }
    // The full-screen sheet slides in over Chats before its artwork is visible.
    const entry = setTimeout(tick, start.current === undefined ? 530 : 0);
    return () => {
      clearTimeout(entry);
      cancelAnimationFrame(id);
    };
  }, [images, unit]);
  return (
    <>
      <View layout={{ width, height: slot.height * unit }}>
        {images &&
          layers.map((layer, index) => (
            <View
              key={layer.name}
              ref={(node) => {
                refs.current[index] = node;
              }}
              style={{ opacity: 0 }}
              layout={{
                position: "absolute",
                left: 0,
                top: 0,
                width: layer.width * unit,
                height: layer.height * unit,
              }}
            >
              <Image
                image={images[layer.name]}
                resizeMode="stretch"
                layout={{ width: "100%", height: "100%" }}
              />
            </View>
          ))}
      </View>
      <View
        ref={content}
        style={{ opacity: images === null ? 1 : 0 }}
        layout={{
          width: "100%",
          maxWidth: 432,
          marginTop: 16,
          alignItems: "center",
          paddingLeft: 24,
          paddingRight: 24,
        }}
      >
        {children}
      </View>
    </>
  );
}
