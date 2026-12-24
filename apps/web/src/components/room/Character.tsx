/* oxlint-disable shadcn/no-raw-colors -- An illustration: these colors belong to the characters, not the theme. */
import type { RoomAgentCharacter } from "@t3tools/contracts";
import type { ReactNode } from "react";

// Toy block people on a 64 x 64 tile. Their own colors stay the same in every theme.
const INK = "#211c2b";
const SKIN = "#ffd84d";
const TAN = "#e8a872";
const BROWN = "#9a5f3d";

/** A box lit from the top left, with its right side and underside in shade. */
function Block({
  x,
  y,
  w,
  h,
  fill,
  r = 2.5,
}: {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly fill: string;
  readonly r?: number;
}) {
  return (
    <>
      <rect x={x + 2} y={y + 1.6} width={w} height={h} rx={r} fill={fill} />
      <rect x={x + 2} y={y + 1.6} width={w} height={h} rx={r} fill="#120a24" opacity={0.36} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
      <rect
        x={x + r * 0.7}
        y={y + 1.1}
        width={Math.max(w - r * 1.4, 0)}
        height={1.8}
        rx={0.9}
        fill="#fff"
        opacity={0.42}
      />
    </>
  );
}

function Body({ shirt, skin = SKIN }: { readonly shirt: string; readonly skin?: string }) {
  return (
    <>
      <Block x={5} y={50} w={10} h={20} fill={skin} />
      <Block x={47} y={50} w={10} h={20} fill={skin} />
      <Block x={16} y={48} w={30} h={20} fill={shirt} />
    </>
  );
}

function Head({ skin = SKIN }: { readonly skin?: string }) {
  return <Block x={14} y={17} w={34} h={31} r={8} fill={skin} />;
}

type EyeKind = "plain" | "googly" | "sleepy" | "side" | "wide" | "dizzy";

function Eyes({
  kind = "plain",
  y = 31,
  away,
}: {
  readonly kind?: EyeKind;
  readonly y?: number;
  readonly away: boolean;
}) {
  if (away) {
    return (
      <path
        d={`M20.5 ${y}q3.5 3.4 7 0M34.5 ${y}q3.5 3.4 7 0`}
        fill="none"
        stroke={INK}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    );
  }
  switch (kind) {
    case "plain":
      return (
        <>
          <ellipse cx={24} cy={y} rx={2.8} ry={4} fill={INK} />
          <ellipse cx={38} cy={y} rx={2.8} ry={4} fill={INK} />
          <circle cx={25} cy={y - 1.6} r={1.1} fill="#fff" />
          <circle cx={39} cy={y - 1.6} r={1.1} fill="#fff" />
        </>
      );
    case "googly":
      return (
        <>
          <circle cx={23.5} cy={y} r={6} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <circle cx={38.5} cy={y - 0.5} r={4.6} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <circle cx={25.5} cy={y + 1.8} r={2.6} fill={INK} />
          <circle cx={37} cy={y - 1.8} r={2.2} fill={INK} />
        </>
      );
    case "sleepy":
      return (
        <>
          <path d={`M19 ${y - 1}h10a5 5 0 0 1-10 0Z`} fill="#fff" stroke={INK} strokeWidth={1.6} />
          <path d={`M33 ${y - 1}h10a5 5 0 0 1-10 0Z`} fill="#fff" stroke={INK} strokeWidth={1.6} />
          <circle cx={24} cy={y + 1} r={1.9} fill={INK} />
          <circle cx={38} cy={y + 1} r={1.9} fill={INK} />
        </>
      );
    case "side":
      return (
        <>
          <ellipse cx={24} cy={y} rx={5} ry={4.4} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <ellipse cx={38} cy={y} rx={5} ry={4.4} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <circle cx={27} cy={y + 0.4} r={2.4} fill={INK} />
          <circle cx={41} cy={y + 0.4} r={2.4} fill={INK} />
        </>
      );
    case "wide":
      return (
        <>
          <circle cx={24} cy={y} r={5.4} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <circle cx={38} cy={y} r={5.4} fill="#fff" stroke={INK} strokeWidth={1.4} />
          <circle cx={24} cy={y} r={1.8} fill={INK} />
          <circle cx={38} cy={y} r={1.8} fill={INK} />
        </>
      );
    case "dizzy":
      return (
        <path
          d={`M20.5 ${y - 3.5}l7 7m0-7l-7 7M34.5 ${y - 3.5}l7 7m0-7l-7 7`}
          stroke={INK}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      );
  }
}

type MouthKind = "smile" | "grin" | "teeth" | "flat" | "frown" | "o" | "tongue" | "wobble";

function Mouth({ kind, y = 39.5 }: { readonly kind: MouthKind; readonly y?: number }) {
  const line = {
    fill: "none",
    stroke: INK,
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (kind) {
    case "smile":
      return <path d={`M24 ${y - 0.5}q7 6 14 0`} {...line} />;
    case "flat":
      return <path d={`M25 ${y + 1}h12`} {...line} />;
    case "frown":
      return <path d={`M24.5 ${y + 3}q6.5-5.5 13 0`} {...line} />;
    case "wobble":
      return <path d={`M23 ${y + 1}q2.6-3 5.2 0t5.2 0 5.2 0`} {...line} />;
    case "o":
      return <ellipse cx={31} cy={y + 1.4} rx={3} ry={3.6} fill={INK} />;
    case "grin":
      return (
        <>
          <path d={`M22 ${y - 2}h18q-1 8.5-9 8.5t-9-8.5Z`} fill={INK} />
          <path d={`M26 ${y + 4.6}q5-3.4 10 0-2 1.9-5 1.9t-5-1.9Z`} fill="#ff5d73" />
        </>
      );
    case "teeth":
      return (
        <>
          <rect x={22} y={y - 2} width={18} height={7} rx={3} fill={INK} />
          <path d={`M24 ${y - 0.6}h4.6v4.2h-4.6ZM33.4 ${y - 0.6}h4.6v4.2h-4.6Z`} fill="#fff" />
        </>
      );
    case "tongue":
      return (
        <>
          <path d={`M24 ${y - 0.5}q7 5 14 0`} {...line} />
          <path
            d={`M31.5 ${y + 2}h5v3.4a2.5 2.5 0 0 1-5 0Z`}
            fill="#ff5d73"
            stroke={INK}
            strokeWidth={1.2}
          />
        </>
      );
  }
}

const CHARACTERS: Record<RoomAgentCharacter, (props: { readonly away: boolean }) => ReactNode> = {
  butler: ({ away }) => (
    <>
      <Body shirt="#2d2a3a" skin="#f4f1ea" />
      <path d="M25 48h12l-6 11Z" fill="#fff" />
      <Head skin={TAN} />
      <path d="M31 51l-6.5-3.200v7.400l6.5-3.2 6.5 3.200v-7.400Z" fill="#e8364f" />
      <Eyes away={away} />
      <circle
        cx={38}
        cy={31}
        r={6.6}
        fill="#cdeeff"
        fillOpacity={0.35}
        stroke="#c9982b"
        strokeWidth={1.8}
      />
      <path d="M44 34q2.5 6 .5 12" fill="none" stroke="#c9982b" strokeWidth={1.2} />
      <path
        d="M31 38.500q-3-3-6.5-.5-2.5 2-5.5-.5 1 6 6 5.5 4-.4 6-3 2 2.6 6 3 5 .5 6-5.5-3 2.5-5.5.5-3.5-2.5-6.5.5Z"
        fill={INK}
      />
      <Block x={20} y={2} w={22} h={13} r={2} fill="#2d2a3a" />
      <rect x={20} y={10.5} width={22} height={3.5} fill="#e8364f" />
      <Block x={13} y={14} w={36} h={4} r={2} fill="#2d2a3a" />
    </>
  ),
  propeller: ({ away }) => (
    <>
      <Body shirt="#ff6b4a" />
      <Head />
      <Eyes kind="wide" away={away} />
      <Mouth kind="teeth" />
      <circle cx={18.5} cy={37.5} r={2.2} fill="#ff8f6b" />
      <circle cx={43.5} cy={37.5} r={2.2} fill="#ff8f6b" />
      <path d="M14 21a17 13 0 0 1 34 0Z" fill="#2f7bf6" />
      <path d="M25 9.200a17 13 0 0 1 12 0l2 11.800h-16Z" fill="#ffd23d" />
      <Block x={12} y={19} w={38} h={3.6} r={1.8} fill="#e8364f" />
      <rect x={29.8} y={3} width={2.6} height={6} fill={INK} />
      <ellipse cx={22} cy={3.8} rx={9} ry={2.6} fill="#3ecf6b" />
      <ellipse cx={40} cy={3.8} rx={9} ry={2.6} fill="#ff5d73" />
    </>
  ),
  grump: ({ away }) => (
    <>
      <Body shirt="#7a8f3a" skin={TAN} />
      <Head skin={TAN} />
      <Eyes kind="sleepy" y={32} away={away} />
      <path
        d="M17.5 24.500l12.5 4.500h2l12.5-4.5"
        fill="none"
        stroke={INK}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Mouth kind="frown" y={40} />
      <path d="M14 20a17 15 0 0 1 34 0Z" fill="#d9493a" />
      <path d="M22 9v10M31 5.500v13M40 9v10" stroke="#a83227" strokeWidth={2} />
      <Block x={12} y={16.5} w={38} h={5.5} r={2.7} fill="#f3e3c3" />
      <circle cx={31} cy={5} r={4.2} fill="#f3e3c3" />
    </>
  ),
  party: ({ away }) => (
    <>
      <Body shirt="#ff4fa0" />
      <Head />
      {away ? (
        <Eyes away />
      ) : (
        <g fill="#ff4fa0" stroke={INK} strokeWidth={1.3} strokeLinejoin="round">
          <path d="M23.5 23.500l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" />
          <path d="M38.5 23.500l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" />
        </g>
      )}
      <Mouth kind="grin" y={40.5} />
      <path d="M20 19.500L31 1l11 18.500Z" fill="#8b5cf6" />
      <path
        d="M25.5 10.300l9.5 9.200h-6l-5.5-5.800ZM29 4.500l9 9 3 5.5-14-11.500Z"
        fill="#ffd23d"
      />
      <circle cx={31} cy={3} r={3.4} fill="#3ecf6b" />
    </>
  ),
  buddy: ({ away }) => (
    <>
      <Body shirt="#2fb7a8" />
      <Head />
      <Eyes away={away} />
      <Mouth kind="smile" />
      <Block x={11} y={11} w={40} h={10} r={5} fill="#7a4526" />
      <Block x={11} y={15} w={9} h={13} r={3} fill="#7a4526" />
    </>
  ),
  toast: ({ away }) => (
    <>
      <Body shirt="#4a90f0" skin="#e9b26a" />
      <path
        d="M12 21q-4-14 11-14h16q15 0 11 14l-1 27H13Z"
        transform="translate(2 1.6)"
        fill="#8a5426"
      />
      <path d="M12 21q-4-14 11-14h16q15 0 11 14l-1 27H13Z" fill="#b8763a" />
      <path d="M15.5 20q-3-10 8-10h15q11 0 8 10l-1 25h-29Z" fill="#ffe3ab" />
      <Block x={24} y={9} w={13} h={9} r={2} fill="#ffd23d" />
      <path d="M27 17h4v5a2 2 0 0 1-4 0Z" fill="#ffd23d" />
      <Eyes kind="googly" y={30} away={away} />
      <Mouth kind="tongue" />
    </>
  ),
  frog: ({ away }) => (
    <>
      <Body shirt="#4fbf4a" skin="#4fbf4a" />
      <Block x={9} y={11} w={44} h={39} r={12} fill="#4fbf4a" />
      <circle cx={18} cy={10} r={7.5} fill="#4fbf4a" />
      <circle cx={44} cy={10} r={7.5} fill="#4fbf4a" />
      <circle cx={18} cy={9.5} r={4.8} fill="#fff" />
      <circle cx={44} cy={9.5} r={4.8} fill="#fff" />
      <circle cx={19.5} cy={10} r={2.4} fill={INK} />
      <circle cx={42.5} cy={10} r={2.4} fill={INK} />
      <rect x={15} y={21} width={32} height={25} rx={9} fill={SKIN} />
      <Eyes away={away} />
      <Mouth kind="flat" y={38} />
    </>
  ),
  duck: ({ away }) => (
    <>
      <Body shirt="#3d5a99" skin={BROWN} />
      <Head skin={BROWN} />
      <Eyes kind="side" away={away} />
      <Mouth kind="flat" />
      <path
        d="M17 17q-3-9 6-8 3 .5 5 1.5 0-9 8-9t8 8q0 4-2 6 3 1 2 4Z"
        transform="translate(1.5 1.2)"
        fill="#b88600"
      />
      <path d="M17 17q-3-9 6-8 3 .5 5 1.5 0-9 8-9t8 8q0 4-2 6 3 1 2 4Z" fill="#ffd21f" />
      <path d="M43 7.500h7.500q1 3.5-3 4h-4.500Z" fill="#ff8a1f" />
      <circle cx={38.5} cy={7} r={1.7} fill={INK} />
    </>
  ),
  bucket: ({ away }) => (
    <>
      <Body shirt="#e8364f" />
      <path d="M12 11h38l-4 38H16Z" transform="translate(2 1.6)" fill="#5e6b7c" />
      <path d="M12 11h38l-4 38H16Z" fill="#a9b7c8" />
      <path d="M12.8 18h36.400l-.5 5H13.300Z" fill="#7f8fa3" />
      <Block x={10} y={7} w={42} h={5} r={2.5} fill="#c9d4e0" />
      <rect x={18} y={27} width={11} height={9} rx={3} fill={INK} />
      <rect x={33} y={27} width={11} height={9} rx={3} fill={INK} />
      {away ? null : (
        <>
          <circle cx={25} cy={31.5} r={2.3} fill="#fff" />
          <circle cx={40} cy={31.5} r={2.3} fill="#fff" />
        </>
      )}
      <path
        d="M22 42h18"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeDasharray="1 4"
      />
    </>
  ),
  cactus: ({ away }) => (
    <>
      <Body shirt="#d9773a" skin="#d9773a" />
      <Block x={3} y={24} w={8} h={14} r={4} fill="#3fa65a" />
      <Block x={51} y={18} w={8} h={16} r={4} fill="#3fa65a" />
      <rect x={6} y={33} width={12} height={6} rx={3} fill="#3fa65a" />
      <rect x={44} y={29} width={12} height={6} rx={3} fill="#3fa65a" />
      <Block x={15} y={9} w={32} h={42} r={14} fill="#3fa65a" />
      <path
        d="M22 15v5M40 15v5M31 14v5M20 43v3M42 43v3"
        stroke="#1f6b38"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <g fill="#ff6fae">
        <circle cx={26} cy={7} r={4} />
        <circle cx={36} cy={7} r={4} />
        <circle cx={31} cy={3.5} r={4} />
      </g>
      <circle cx={31} cy={7.5} r={3} fill="#ffd23d" />
      <Eyes kind="wide" away={away} />
      <Mouth kind="wobble" />
    </>
  ),
  chef: ({ away }) => (
    <>
      <Body shirt="#f4f1ea" skin={TAN} />
      <circle cx={27} cy={56} r={1.5} fill={INK} />
      <circle cx={35} cy={56} r={1.5} fill={INK} />
      <Head skin={TAN} />
      <Eyes away={away} y={30} />
      <circle cx={31} cy={35.5} r={3.6} fill="#d97f52" />
      <path
        d="M31 39q-6-3-12.5 1 0-5-3-5.5 1 9.5 8.5 9.5 5 0 7-3 2 3 7 3 7.5 0 8.5-9.5-3 .5-3 5.5-6.5-4-12.5-1Z"
        fill="#5b3318"
      />
      <path d="M15 20q-8-2-5-10 3-6 10-4 4-6 11-6t11 6q7-2 10 4 3 8-5 10Z" fill="#fff" />
      <path d="M22 9v6M31 7v8M40 9v6" stroke="#cfd3dd" strokeWidth={1.6} strokeLinecap="round" />
      <Block x={14} y={15.5} w={34} h={6} r={1.5} fill="#eceef4" />
    </>
  ),
  fishbowl: ({ away }) => (
    <>
      <Body shirt="#f2f4f8" skin="#f2f4f8" />
      <rect x={24} y={54} width={6} height={4} rx={1} fill="#e8364f" />
      <rect x={32} y={54} width={6} height={4} rx={1} fill="#2f7bf6" />
      <circle cx={31} cy={27} r={23} fill="#dff5ff" />
      <path d="M8.5 23q5.5-3.5 11 0t11 0 11 0 12 0a23 23 0 0 1-45 0Z" fill="#54c4ff" />
      <path d="M43 31l9-6.500v13Z" fill="#ff7a1a" />
      <ellipse cx={31} cy={31} rx={14} ry={9.5} fill="#ff8f2e" />
      <path d="M33 22.500q3.5 8.5 0 17" fill="none" stroke="#fff" strokeWidth={3} />
      {away ? (
        <path
          d="M20 29.500q3 2.5 6 0"
          fill="none"
          stroke={INK}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx={23.5} cy={28.5} r={4} fill="#fff" />
          <circle cx={22.8} cy={28.8} r={2.1} fill={INK} />
        </>
      )}
      <circle cx={18} cy={35} r={1.7} fill={INK} />
      <circle cx={14} cy={17} r={1.8} fill="#fff" />
      <circle cx={17} cy={12} r={2.6} fill="#fff" />
      <Block x={14} y={46} w={34} h={5} r={2.5} fill="#c4ccd9" />
    </>
  ),
  cheese: ({ away }) => (
    <>
      <Body shirt="#e8364f" />
      <path d="M8 24L46 5q8 4 8 15v28H8Z" transform="translate(2 1.6)" fill="#c98a00" />
      <path d="M8 24L46 5q8 4 8 15v28H8Z" fill="#ffc928" />
      <path d="M8 24L46 5q8 4 8 15Z" fill="#ffe27a" />
      <g fill="#e0a100">
        <circle cx={48} cy={29} r={3.8} />
        <circle cx={13.5} cy={42} r={3} />
        <ellipse cx={38} cy={14.5} rx={4} ry={2.4} />
      </g>
      <g transform="translate(-1 3)">
        <Eyes kind="googly" away={away} />
        <Mouth kind="grin" y={40.5} />
      </g>
    </>
  ),
  viking: ({ away }) => (
    <>
      <Body shirt="#7a4526" skin="#ffc9a0" />
      <Head skin="#ffc9a0" />
      <path
        d="M12 34q4-1 7 2 5-3 12-1.500Q38 33 43 36q3-3 7-2 1 14-8 19-5 3-11 6-6-3-11-6-9-5-8-19Z"
        fill="#f07b22"
      />
      <path
        d="M22 46l4 6M31 47v8M40 46l-4 6"
        stroke="#b9530c"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Eyes away={away} y={29} />
      <path
        d="M25.5 40.500q5.5 4.5 11 0Z"
        fill={INK}
        stroke={INK}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d="M14 15Q3 14 4 1q5 7 14 7ZM48 15q11-1 10-14-5 7-14 7Z"
        fill="#fff3d6"
        stroke="#cdb98d"
        strokeWidth={1}
      />
      <path d="M13 21a18 17 0 0 1 36 0Z" fill="#a9b7c8" />
      <rect x={28.5} y={4.5} width={5} height={16} fill="#c9982b" />
      <Block x={11} y={18} w={40} h={4.6} r={2.3} fill="#c9982b" />
    </>
  ),
  banana: ({ away }) => (
    <>
      <Block x={12} y={44} w={38} h={26} r={6} fill="#ffd21f" />
      <path
        d="M15 48q-6-26 13-44l1.5-3h5L36 5q17 18 11 43Z"
        transform="translate(2 1.6)"
        fill="#b88600"
      />
      <path d="M15 48q-6-26 13-44l1.5-3h5L36 5q17 18 11 43Z" fill="#ffd21f" />
      <path d="M28.5 4l1-4h5l1 4Z" fill="#6b4a1f" />
      <path
        d="M31 10v8M24 13q-3 4-4 8M38 13q3 4 4 8"
        stroke="#d9a400"
        strokeWidth={1.8}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={31} cy={33.5} r={14.5} fill="#d9a400" />
      <circle cx={31} cy={33.5} r={13} fill={TAN} />
      <Eyes kind="sleepy" away={away} />
      <Mouth kind="flat" y={38} />
    </>
  ),
  box: ({ away }) => (
    <>
      <Body shirt="#8b5cf6" />
      <path d="M12 13L4 6l14-2 5 9ZM50 13l8-7-14-2-5 9Z" fill="#b9824a" />
      <Block x={10} y={12} w={42} h={37} r={2} fill="#d9a066" />
      <rect x={27.5} y={12} width={7} height={9} fill="#f0d3a6" />
      <path d="M44 42v-5M41.5 39l2.5-2.5 2.5 2.5" fill="none" stroke="#a86f38" strokeWidth={1.5} />
      {away ? (
        <Eyes away />
      ) : (
        <g fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 27l6 4-6 4M42 27l-6 4 6 4" />
        </g>
      )}
      <path
        d="M22 40q3 4.5 5.5.5 3 4.5 6 0 3 4 5.5-.5"
        fill="none"
        stroke={INK}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
    </>
  ),
  snorkel: ({ away }) => (
    <>
      <Body shirt="#ff8a1f" />
      <path
        d="M53 5v30q0 9-12 8.5"
        fill="none"
        stroke="#e8364f"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path d="M53 5v5" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <Head />
      <path d="M14 27h34" stroke="#1d5fd0" strokeWidth={4} />
      <rect
        x={15.5}
        y={20.5}
        width={31}
        height={17}
        rx={7}
        fill="#a8e6ff"
        stroke="#2f7bf6"
        strokeWidth={3}
      />
      <Eyes kind="wide" y={29} away={away} />
      <path
        d="M41 43.500q-6 2-13-1"
        fill="none"
        stroke="#e8364f"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path d="M20 17q-1-9 5-7 2-7 7-3 6-5 8 3 5-1 3 7Z" fill="#7a4526" />
    </>
  ),
  wizard: ({ away }) => (
    <>
      <Body shirt="#5b3fd6" skin="#ffc9a0" />
      <Head skin="#ffc9a0" />
      <Eyes away={away} />
      <path d="M13 34q8 4 18 1 10 3 18-1 1 16-18 28Q12 50 13 34Z" fill="#f2f0fa" />
      <path
        d="M27 40.500q4 3.5 8 0"
        fill="none"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <circle cx={31} cy={35} r={3.2} fill="#f09a78" />
      <path d="M15 21Q23 14 24 7q3-7 17-6-7 3-5 8 3 7 11 12Z" fill="#5b3fd6" />
      <path d="M31 9l1.3 2.8 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4Z" fill="#ffd23d" />
      <Block x={7} y={19} w={48} h={5} r={2.5} fill="#7457ea" />
    </>
  ),
  cone: ({ away }) => (
    <>
      <Body shirt="#c7f03a" />
      <path d="M24 48h-4l5 20h4ZM38 48h4l-5 20h-4Z" fill="#ff8a1f" />
      <Head />
      <Eyes kind="dizzy" away={away} />
      <Mouth kind="tongue" />
      <path d="M19 19L28 1h6l9 18Z" fill="#ff6a13" />
      <path d="M24.5 8h13l2.5 5h-18Z" fill="#fff" />
      <Block x={11} y={17.5} w={40} h={4.5} r={1.8} fill="#ff6a13" />
    </>
  ),
  tv: ({ away }) => (
    <>
      <Body shirt="#e2a93b" skin="#7b8798" />
      <path d="M31 12L20 1M31 12L43 2" stroke="#c4ccd9" strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={20} cy={2.5} r={2.6} fill="#e8364f" />
      <circle cx={43} cy={3} r={2.6} fill="#e8364f" />
      <Block x={7} y={11} w={48} h={38} r={6} fill="#a8562f" />
      <rect x={11.5} y={15.5} width={33} height={29} rx={6} fill="#123a3f" />
      <circle cx={49.5} cy={21} r={2.3} fill="#ffe3ab" />
      <circle cx={49.5} cy={28} r={2.3} fill="#ffe3ab" />
      <g fill="none" stroke="#6dffb0" strokeWidth={3} strokeLinecap="round">
        {away ? <path d="M19 28h5M32 28h5" /> : <path d="M21.5 24v6M34.5 24v6" />}
        <path d="M20 36q8 5.5 16 0" />
      </g>
    </>
  ),
  egg: ({ away }) => (
    <>
      <Body shirt="#6bb8ff" />
      <Head />
      <Eyes kind="side" away={away} />
      <Mouth kind="o" />
      <path
        d="M8 20q-2-7 6-8 1-8 11-7 6-6 14-1 10-1 9 7 8 2 6 9-3 5-9 2-3 7-8 1-7 4-12 0-6 6-9 0-6 2-8-3Z"
        transform="translate(1 1.5)"
        fill="#c9c2d6"
      />
      <path
        d="M8 20q-2-7 6-8 1-8 11-7 6-6 14-1 10-1 9 7 8 2 6 9-3 5-9 2-3 7-8 1-7 4-12 0-6 6-9 0-6 2-8-3Z"
        fill="#fff"
      />
      <circle cx={31} cy={12.5} r={6.8} fill="#ffb81f" />
      <ellipse cx={28.5} cy={10} rx={2.2} ry={1.5} fill="#fff" opacity={0.8} />
    </>
  ),
  burger: ({ away }) => (
    <>
      <Body shirt="#e8364f" skin="#d98f3f" />
      <Block x={11} y={40} w={40} h={10} r={5} fill="#e39a45" />
      <Block x={9} y={34} w={44} h={7} r={3.5} fill="#6b3a1e" />
      <path d="M8 31h46l-4 4-4-2-4 5-5-5-6 3-6-3-5 4-5-4-4 2Z" fill="#5fc14c" />
      <path d="M12 30h38l-9 6Z" fill="#ffd23d" />
      <path d="M9 31Q8 6 31 6t22 25Z" transform="translate(1.5 0)" fill="#a8601c" />
      <path d="M9 31Q8 6 31 6t22 25Z" fill="#eda34c" />
      <g fill="#fff3d6">
        <ellipse cx={22} cy={13} rx={2} ry={1.2} />
        <ellipse cx={31} cy={10} rx={2} ry={1.2} />
        <ellipse cx={40} cy={13} rx={2} ry={1.2} />
      </g>
      <Eyes kind="googly" y={23} away={away} />
    </>
  ),
  ghost: ({ away }) => (
    <>
      <path d="M9 66V29Q9 5 31 5t22 24v37Z" transform="translate(2 1.6)" fill="#9aa0c0" />
      <path d="M9 66V29Q9 5 31 5t22 24v37Z" fill="#f7f7ff" />
      <path d="M17 50v16M45 50v16" stroke="#cfd2e8" strokeWidth={2.2} strokeLinecap="round" />
      {away ? (
        <Eyes away />
      ) : (
        <>
          <ellipse cx={23.5} cy={29} rx={4.8} ry={6} fill={INK} />
          <ellipse cx={38.5} cy={29} rx={4.8} ry={6} fill={INK} />
          <circle cx={24.5} cy={30} r={1.9} fill={SKIN} />
          <circle cx={39.5} cy={30} r={1.9} fill={SKIN} />
        </>
      )}
      <Mouth kind="wobble" y={42} />
      <path d="M36 9l10-5v11ZM36 9l-10-5v11Z" fill="#ff5d73" />
      <circle cx={36} cy={9.5} r={2.6} fill="#d93a52" />
    </>
  ),
  shark: ({ away }) => (
    <>
      <Body shirt="#5b7fa6" skin="#5b7fa6" />
      <path d="M29 12Q31 2 42 0q-3 7 1 13Z" fill="#46678c" />
      <Block x={9} y={9} w={44} h={42} r={14} fill="#5b7fa6" />
      <circle cx={14.5} cy={19} r={2.2} fill={INK} />
      <circle cx={47.5} cy={19} r={2.2} fill={INK} />
      <rect x={14} y={22} width={34} height={26} rx={9} fill="#a8303f" />
      <rect x={16} y={24} width={30} height={22} rx={8} fill={SKIN} />
      <path d="M16 23l3.7 6 3.7-6 3.8 6 3.8-6 3.8 6 3.7-6 3.8 6 3.7-6Z" fill="#fff" />
      <Eyes away={away} y={34} />
      <Mouth kind="smile" y={41} />
    </>
  ),
};

/** One of the characters an agent can look like, standing on its color. */
export function Character({
  character,
  away,
}: {
  readonly character: RoomAgentCharacter;
  readonly away: boolean;
}) {
  const Drawing = CHARACTERS[character];
  return (
    <svg viewBox="0 0 64 64" className="size-full">
      <rect width="64" height="64" fill="var(--room-fill)" />
      <circle cx="24" cy="20" r="34" fill="#fff" opacity="0.2" />
      <g transform="translate(1 1.5)">
        <Drawing away={away} />
      </g>
    </svg>
  );
}
