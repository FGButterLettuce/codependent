import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

/** The two speech bubbles of the logo in one color. */
export function ForkMark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg height={props.height} width={(props.height * 336) / 256} viewBox="88 128 336 256">
      <ThemedPath
        d="M150 128h118a62 62 0 0 1 62 62v76a62 62 0 0 1-62 62h-74l-62 54v-58a62 62 0 0 1-44-58v-76a62 62 0 0 1 62-62Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M244 128h118a62 62 0 0 1 62 62v76a62 62 0 0 1-44 58v58l-62-54h-74a62 62 0 0 1-62-62v-76a62 62 0 0 1 62-62Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
        fillOpacity={0.55}
      />
    </Svg>
  );
}
