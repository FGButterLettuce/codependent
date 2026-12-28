import { slot } from "@t3tools/client-runtime/welcome-motion";
import { msg } from "gt-i18n";
import { ScrollView, ScrollViewContent, Text, useRootContext } from "nitro-ui-renderer";

import { WelcomeIntro } from "./WelcomeIntro.tsx";
import { useMessages } from "../../i18n/messages.ts";
import { useViewControllerSize } from "../../navigation/createSheetStackNavigator.tsx";
import { Pressable } from "../../ui/Pressable.tsx";
import { useSafeArea } from "../../ui/safeArea.ts";
import { useTheme } from "../../ui/theme.ts";

// Backgrounds match the edges of the welcome artwork.
const palettes = {
  dark: { background: "#000000", foreground: "#ffffff", muted: "#aaa9b2", button: "#1f1f23" },
  light: { background: "#ffffff", foreground: "#000000", muted: "#6c6b74", button: "#f1f1f4" },
} as const;

const buttonLayout = {
  minHeight: 54,
  alignSelf: "stretch",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  paddingLeft: 16,
  paddingRight: 16,
  paddingTop: 12,
  paddingBottom: 12,
} as const;

export function WelcomeScreen(props: {
  readonly onJoin: () => void;
  readonly onConnectOwn: () => void;
}) {
  const m = useMessages();
  const { appearance } = useTheme();
  const colors = palettes[appearance];
  const { width, height } = useViewControllerSize(useRootContext());
  const insets = useSafeArea("top", "bottom", "left", "right");
  const availableHeight = Math.max(0, height - insets.top - insets.bottom);
  const artWidth = Math.min(600, Math.max(0, width - insets.left - insets.right));
  return (
    <ScrollView
      style={{ background: colors.background }}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <ScrollViewContent
        layout={{
          alignItems: "center",
          justifyContent: "center",
          minHeight: height,
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <WelcomeIntro
          scheme={appearance}
          width={Math.min(
            artWidth,
            (Math.max(140, availableHeight - 230) * slot.width) / slot.height,
          )}
        >
          <Text
            fontSize={17}
            lineHeight={24}
            color={colors.muted}
            numberOfLines={0}
            textAlign="center"
          >
            {m(msg("A group chat for coding with friends"))}
          </Text>
          <Pressable
            onPress={props.onJoin}
            layout={{
              marginTop: 36,
              ...buttonLayout,
            }}
            style={{ background: colors.foreground, cornerRadius: 18 }}
          >
            <Text
              fontSize={17}
              fontWeight="bold"
              color={colors.background}
              numberOfLines={0}
              textAlign="center"
              layout={{ flexShrink: 1 }}
            >
              {m(msg("Join someone"))}
            </Text>
          </Pressable>
          <Pressable
            onPress={props.onConnectOwn}
            layout={{ ...buttonLayout, marginTop: 12 }}
            style={{ background: colors.button, cornerRadius: 18 }}
          >
            <Text
              fontSize={17}
              fontWeight="bold"
              color={colors.foreground}
              numberOfLines={0}
              textAlign="center"
              layout={{ flexShrink: 1 }}
            >
              {m(msg("Connect my own computer"))}
            </Text>
          </Pressable>
        </WelcomeIntro>
      </ScrollViewContent>
    </ScrollView>
  );
}
