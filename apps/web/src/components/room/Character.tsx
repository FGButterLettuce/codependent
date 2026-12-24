/* oxlint-disable shadcn/no-raw-colors -- An illustration: these colors belong to the characters, not the theme. */
import type { RoomAgentCharacter } from "@t3tools/contracts";
import type { ReactNode } from "react";

// The whole 64 x 64 tile is the head, so every face runs to the edge of the squircle.
const INK = "#211c2b";
const RED = "#ff5470";
/** The color picked for the agent. */
const OWN = "var(--room-fill)";

const line = (width = 3.6, stroke: string = INK) => ({
  fill: "none",
  stroke,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Two closed eyes, for when the agent is away. */
const Asleep = ({ y = 28, color = INK }: { readonly y?: number; readonly color?: string }) => (
  <path d={`M13 ${y}q6 6 12 0M39 ${y}q6 6 12 0`} {...line(3.6, color)} />
);

/** Tall toy eyes. */
const Dots = ({ y = 27 }: { readonly y?: number }) => (
  <>
    <ellipse cx={20} cy={y} rx={4.6} ry={7} fill={INK} />
    <ellipse cx={44} cy={y} rx={4.6} ry={7} fill={INK} />
    <circle cx={21.8} cy={y - 2.8} r={1.9} fill="#fff" />
    <circle cx={45.8} cy={y - 2.8} r={1.9} fill="#fff" />
  </>
);

/** Round white eyes, each looking its own way. */
const Rounds = ({
  y = 27,
  left = 9,
  right = 9,
  look = [0, 0, 0, 0],
  pupil = 4,
}: {
  readonly y?: number;
  readonly left?: number;
  readonly right?: number;
  readonly look?: readonly [number, number, number, number];
  readonly pupil?: number;
}) => (
  <>
    <circle cx={20} cy={y} r={left} fill="#fff" stroke={INK} strokeWidth={2.2} />
    <circle cx={44} cy={y} r={right} fill="#fff" stroke={INK} strokeWidth={2.2} />
    <circle cx={20 + look[0]} cy={y + look[1]} r={pupil} fill={INK} />
    <circle cx={44 + look[2]} cy={y + look[3]} r={pupil} fill={INK} />
  </>
);

/** Half shut eyes under a lid. */
const Lids = ({ y = 27, lid }: { readonly y?: number; readonly lid: string }) => (
  <>
    <Rounds y={y} look={[1, 3, 1, 3]} pupil={3.6} />
    <path
      d={`M11 ${y}a9 9 0 0 1 18 0ZM35 ${y}a9 9 0 0 1 18 0Z`}
      fill={lid}
      stroke={INK}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  </>
);

const Grin = ({ y = 40 }: { readonly y?: number }) => (
  <>
    <path d={`M15 ${y}h34q-1 16-17 16t-17-16Z`} fill={INK} />
    <path d={`M18 ${y}h28v4.5h-28Z`} fill="#fff" />
    <path d={`M22 ${y + 12}q10-7 20 0-4 4-10 4t-10-4Z`} fill={RED} />
  </>
);

type Drawing = {
  /** The head's own color. */
  readonly head: string;
  readonly face: (props: { readonly away: boolean }) => ReactNode;
};

const CHARACTERS: Record<RoomAgentCharacter, Drawing> = {
  classic: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? <Asleep /> : <Dots />}
        <path d="M17 42q15 13 30 0" {...line(4)} />
      </>
    ),
  },
  grump: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? <Asleep y={30} /> : <Rounds y={30} look={[2, 1, -2, 1]} />}
        <path d="M8 16l21 9h6l21-9v8l-20 8h-8L8 24Z" fill={INK} />
        <path d="M18 52q14-11 28 0" {...line(4)} />
      </>
    ),
  },
  star: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? (
          <Asleep />
        ) : (
          <g fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round">
            <path d="M19 13.5l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3-7.4-3.9-7.4 3.9 1.4-8.3-6-5.9 8.3-1.2Z" />
            <path d="M45 13.5l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3-7.4-3.9-7.4 3.9 1.4-8.3-6-5.9 8.3-1.2Z" />
          </g>
        )}
        <Grin y={41} />
      </>
    ),
  },
  derp: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? (
          <Asleep />
        ) : (
          <Rounds y={25} left={12} right={8.5} look={[4, 4, -2, -3]} pupil={4.5} />
        )}
        <path d="M17 45q15 7 30-3" {...line(4)} />
        <path
          d="M31 47.5l13-3.2v8.7a6.5 6.5 0 0 1-13 0Z"
          fill={RED}
          stroke={INK}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <path d="M37.5 47v5" {...line(1.8, "#c22f4c")} />
      </>
    ),
  },
  geek: {
    head: "#ffd9b0",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v15q-9-5-16 1-8-7-16 0-9-7-16 0-8-5-16-1Z" fill="#c8551f" />
        {away ? <Asleep y={30} /> : <Dots y={30} />}
        <circle
          cx={19}
          cy={30}
          r={12}
          fill="#bfe9ff"
          fillOpacity={0.35}
          stroke={INK}
          strokeWidth={3.2}
        />
        <circle
          cx={45}
          cy={30}
          r={12}
          fill="#bfe9ff"
          fillOpacity={0.35}
          stroke={INK}
          strokeWidth={3.2}
        />
        <path d="M31 29h2" {...line(3.2)} />
        <path d="M20 47h24q-1 9-12 9t-12-9Z" fill={INK} />
        <path d="M24.5 47h6.5v5.5h-6.5ZM33 47h6.5v5.5H33Z" fill="#fff" />
        <g fill="#e08a5a">
          <circle cx={9} cy={45} r={1.6} />
          <circle cx={14} cy={48} r={1.6} />
          <circle cx={50} cy={48} r={1.6} />
          <circle cx={55} cy={45} r={1.6} />
        </g>
      </>
    ),
  },
  cyclops: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? (
          <path d="M18 27q14 11 28 0" {...line(4)} />
        ) : (
          <>
            <circle cx={32} cy={25} r={16} fill="#fff" stroke={INK} strokeWidth={2.6} />
            <circle cx={32} cy={26} r={9} fill="#38b26b" />
            <circle cx={32} cy={26} r={5} fill={INK} />
            <circle cx={35.5} cy={22} r={2.6} fill="#fff" />
          </>
        )}
        <path d="M16 48q16 6 32 0" {...line(4)} />
        <path
          d="M21 49.5l3.5 7 3.5-6ZM36 50.5l3.5 6 3.5-7Z"
          fill="#fff"
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </>
    ),
  },
  cool: {
    head: OWN,
    face: () => (
      <>
        <path d="M0 18h64v5h-3q-1 15-14 15-11 0-13-12h-4q-2 12-13 12Q4 38 3 23H0Z" fill={INK} />
        <path d="M10 24l8 9M16 23l8 9M41 24l8 9" {...line(2.6, "#8b86a3")} />
        <path d="M22 48q12 6 21-4" {...line(4)} />
      </>
    ),
  },
  sleepy: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? <Asleep /> : <Lids lid="rgb(20 10 40 / 0.3)" />}
        <ellipse cx={31} cy={48} rx={6} ry={5} fill={INK} />
        <circle
          cx={45}
          cy={46}
          r={7.5}
          fill="#d9f4ff"
          fillOpacity={0.85}
          stroke="#5cb8e6"
          strokeWidth={1.8}
        />
        <circle cx={42.5} cy={43.5} r={1.8} fill="#fff" />
      </>
    ),
  },
  butler: {
    head: "#f2b98a",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v20Q58 8 40 9 24 10 22 5 18 12 6 13 2 15 0 24Z" fill={INK} />
        {away ? <Asleep y={27} /> : <Dots y={27} />}
        <circle
          cx={44}
          cy={27}
          r={11.5}
          fill="#cdeeff"
          fillOpacity={0.4}
          stroke="#d69a1c"
          strokeWidth={3}
        />
        <path d="M54 33q4 12 1 31" {...line(2, "#d69a1c")} />
        <path
          d="M32 42q-5-5-11-1-5 4-13-3 1 13 13 13 8 0 11-6 3 6 11 6 12 0 13-13-8 7-13 3-6-4-11 1Z"
          fill={INK}
        />
        <path d="M27 54q5 3 10 0" {...line(3)} />
      </>
    ),
  },
  clown: {
    head: "#fff4ea",
    face: ({ away }) => (
      <>
        <path d="M0 0h20q-1 7-8 8 0 8-6 9 1 7-6 9ZM64 0H44q1 7 8 8 0 8 6 9-1 7 6 9Z" fill={OWN} />
        <path d="M20 12l5 13-5 13-5-13ZM44 12l5 13-5 13-5-13Z" fill="#4aa8ff" />
        {away ? <Asleep y={25} /> : <Dots y={25} />}
        <path d="M9 42q23 10 46 0-3 18-23 18T9 42Z" fill="#ff3d57" />
        <path d="M16 47q16 6 32 0-4 8-16 8t-16-8Z" fill={INK} />
        <circle cx={32} cy={36} r={8} fill="#ff3d57" />
        <circle cx={29.5} cy={33} r={2.3} fill="#fff" />
      </>
    ),
  },
  viking: {
    head: "#ffc79c",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v13H0Z" fill="#9fb0c4" />
        <path d="M27 0h10v20H27Z" fill="#7d8fa6" />
        <path d="M0 10h64v6H0Z" fill="#d69a1c" />
        {away ? <Asleep y={27} /> : <Dots y={27} />}
        <path d="M0 32q8 7 16 5 6-5 16-1 10-4 16 1 8 2 16-5v32H0Z" fill="#ef6c1a" />
        <path d="M10 46l4 18M22 52l2 12M42 52l-2 12M54 46l-4 18" {...line(2.6, "#b94a08")} />
        <path d="M21 44h22q-2 9-11 9t-11-9Z" fill={INK} />
        <path d="M24 44h16v3.5H24Z" fill="#fff" />
      </>
    ),
  },
  ninja: {
    head: "#2c2a3d",
    face: ({ away }) => (
      <>
        <path d="M0 18q32-6 64 0v21q-32 6-64 0Z" fill="#ffcf9e" />
        {away ? <Asleep y={27} /> : <Dots y={29} />}
        <path d="M9 17l19 6M55 17l-19 6" {...line(4.5)} />
        <path d="M0 8q32-7 64 0v7q-32-7-64 0Z" fill={OWN} />
        <path d="M10 50q22 6 44 0" {...line(2.2, "#4a4763")} />
      </>
    ),
  },
  mummy: {
    head: "#efe6cf",
    face: ({ away }) => (
      <>
        <path d="M6 20q26-6 52 1v16q-26 5-52-1Z" fill={INK} />
        {away ? (
          <Asleep y={27} color="#ffd84d" />
        ) : (
          <>
            <circle cx={20} cy={28} r={6.5} fill="#ffe45c" />
            <circle cx={44} cy={28} r={5} fill="#ffe45c" />
            <circle cx={21} cy={28.5} r={2.6} fill={INK} />
            <circle cx={43} cy={28.5} r={2} fill={INK} />
          </>
        )}
        <path
          d="M0 12q30 8 64-5M0 5q20 4 40-5M0 44q34 7 64-3M0 53q34 6 64-4M20 64q20-1 44-7"
          {...line(2.2, "#bba97d")}
        />
        <path d="M46 39l10-5 3 4-11 5Z" fill="#fffaf0" stroke="#bba97d" strokeWidth={1.6} />
      </>
    ),
  },
  zombie: {
    head: "#8fc46a",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v9l-8-3-5 7-8-6-7 6-8-6-8 7-7-7-6 5-7-3Z" fill="#3f3350" />
        {away ? (
          <Asleep y={29} />
        ) : (
          <Rounds y={29} left={11} right={7} look={[-2, 2, 1, -1]} pupil={2.8} />
        )}
        <path d="M46 12l9 8M47 18l5-6M51 21l5-6" {...line(2, "#4f7a35")} />
        <path
          d="M13 46l38-3v11l-36 3Z"
          fill={INK}
          strokeLinejoin="round"
          stroke={INK}
          strokeWidth={3}
        />
        <path d="M17 46l6-.5v6l-6 .5ZM29 51l6-.5v4.5l-6 .5ZM40 44l6-.5v6.5l-6 .5Z" fill="#fff6d1" />
      </>
    ),
  },
  alien: {
    head: OWN,
    face: ({ away }) => (
      <>
        {away ? (
          <path d="M8 26q9 11 20 8M56 26q-9 11-20 8" {...line(4)} />
        ) : (
          <>
            <path d="M5 18q21-2 24 18Q8 41 5 18ZM59 18q-21-2-24 18 21 5 24-18Z" fill={INK} />
            <ellipse cx={13} cy={23.5} rx={3.5} ry={2.5} fill="#fff" />
            <ellipse cx={43.5} cy={27} rx={3.5} ry={2.5} fill="#fff" />
          </>
        )}
        <path d="M30 43v1M34 43v1" {...line(2.2)} />
        <path d="M26 51q6 4 12 0" {...line(3.2)} />
        <circle cx={32} cy={10} r={4} fill="#fff" fillOpacity={0.55} />
      </>
    ),
  },
  ghost: {
    head: "#f4f3ff",
    face: ({ away }) => (
      <>
        {away ? (
          <Asleep />
        ) : (
          <>
            <ellipse cx={20} cy={26} rx={8} ry={10} fill={INK} />
            <ellipse cx={44} cy={26} rx={8} ry={10} fill={INK} />
            <circle cx={22} cy={28} r={3.2} fill="#8be9ff" />
            <circle cx={42} cy={28} r={3.2} fill="#8be9ff" />
          </>
        )}
        <circle cx={9} cy={40} r={4.5} fill="#ffb3cd" />
        <circle cx={55} cy={40} r={4.5} fill="#ffb3cd" />
        <path d="M16 48q4-6 8 0t8 0 8 0 8 0" {...line(3.8)} />
      </>
    ),
  },
  robot: {
    head: "#a9b9cb",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v9H0Z" fill="#8193a8" />
        <g fill="#6a7b90">
          <circle cx={14} cy={52} r={2.2} />
          <circle cx={50} cy={52} r={2.2} />
        </g>
        <rect x={6} y={15} width={52} height={22} rx={8} fill={INK} />
        {away ? (
          <path d="M16 26h9M39 26h9" stroke={OWN} strokeWidth={4} strokeLinecap="round" />
        ) : (
          <>
            <rect x={14} y={19.5} width={12} height={13} rx={3} fill={OWN} />
            <rect x={38} y={19.5} width={12} height={13} rx={3} fill={OWN} />
            <rect x={16} y={21.5} width={4} height={4} rx={1} fill="#fff" />
            <rect x={40} y={21.5} width={4} height={4} rx={1} fill="#fff" />
          </>
        )}
        <rect
          x={19}
          y={43}
          width={26}
          height={13}
          rx={3}
          fill="#f4f7fb"
          stroke={INK}
          strokeWidth={2.4}
        />
        <path d="M25.5 43v13M32 43v13M38.5 43v13M19 49.5h26" stroke={INK} strokeWidth={2} />
      </>
    ),
  },
  tv: {
    head: "#12353c",
    face: ({ away }) => (
      <>
        <path
          d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64M0 48h64M0 56h64"
          stroke="#fff"
          strokeOpacity={0.07}
          strokeWidth={3}
        />
        <g fill={OWN}>
          {away ? (
            <path d="M12 27h16v5H12ZM36 27h16v5H36Z" />
          ) : (
            <path d="M15 16h10v18H15ZM39 16h10v18H39Z" />
          )}
          <path d="M12 41h6v5h-6ZM46 41h6v5h-6ZM18 46h28v5H18Z" />
        </g>
        <path d="M7 14Q8 7 17 6" {...line(3, "#fff")} opacity={0.5} />
      </>
    ),
  },
  box: {
    head: "#d99d5f",
    face: ({ away }) => (
      <>
        <path d="M0 0h64v11H0Z" fill="#bd7f42" />
        <path d="M25 0h14v18l-3.5-2.5L32 18l-3.5-2.5L25 18Z" fill="#f3dcb4" />
        {away ? <Asleep y={30} /> : <path d="M13 22l12 7-12 7M51 22l-12 7 12 7" {...line(4.2)} />}
        <path d="M16 47q5 8 10.7 0 5.3 8 10.6 0 5.7 8 10.7 0" {...line(4)} />
        <path d="M56 59v-8M52.5 54l3.5-3.5 3.5 3.5" {...line(2, "#a8692f")} />
      </>
    ),
  },
  frog: {
    head: "#5cc94f",
    face: ({ away }) => (
      <>
        <path d="M0 36h64v28H0Z" fill="#c9f29b" />
        <path d="M4 38q28 14 56 0" {...line(4.2)} />
        {away ? (
          <Asleep y={19} />
        ) : (
          <>
            <circle cx={18} cy={18} r={12} fill="#fff" stroke="#2f8a2d" strokeWidth={3} />
            <circle cx={46} cy={18} r={12} fill="#fff" stroke="#2f8a2d" strokeWidth={3} />
            <ellipse cx={19} cy={19} rx={7} ry={4.5} fill={INK} />
            <ellipse cx={45} cy={19} rx={7} ry={4.5} fill={INK} />
          </>
        )}
        <path d="M29 33v.5M35 33v.5" {...line(2.6, "#2f8a2d")} />
        <circle cx={9} cy={45} r={4} fill="#ff9fb2" />
        <circle cx={55} cy={45} r={4} fill="#ff9fb2" />
      </>
    ),
  },
  cat: {
    head: OWN,
    face: ({ away }) => (
      <>
        <path d="M5 3l17 6L8 23ZM59 3L42 9l14 14Z" fill={INK} fillOpacity={0.3} />
        <path d="M32 2v11M25 4v7M39 4v7" {...line(3.2)} opacity={0.55} />
        {away ? (
          <Asleep y={29} />
        ) : (
          <>
            <ellipse
              cx={19}
              cy={29}
              rx={8.5}
              ry={9}
              fill="#eaff8f"
              stroke={INK}
              strokeWidth={2.2}
            />
            <ellipse
              cx={45}
              cy={29}
              rx={8.5}
              ry={9}
              fill="#eaff8f"
              stroke={INK}
              strokeWidth={2.2}
            />
            <ellipse cx={19} cy={29} rx={2.6} ry={7} fill={INK} />
            <ellipse cx={45} cy={29} rx={2.6} ry={7} fill={INK} />
          </>
        )}
        <path
          d="M27 40h10l-5 5.5Z"
          fill={RED}
          stroke={INK}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path d="M20 47q6 7 12-1 6 8 12 1" {...line(3.4)} />
        <path d="M2 41l12 2M2 50l12-2M62 41l-12 2M62 50l-12-2" {...line(2.2)} />
      </>
    ),
  },
  duck: {
    head: "#ffd42e",
    face: ({ away }) => (
      <>
        <path d="M26 0q0 8-5 10 9 1 11-5 2 7 11 5-5-3-4-10Z" fill="#e6a800" />
        {away ? <Asleep y={24} /> : <Dots y={23} />}
        <path
          d="M6 45q4-13 26-13t26 13q0 14-26 14T6 45Z"
          fill="#ff8a1f"
          stroke={INK}
          strokeWidth={2.6}
        />
        <path d="M7 46q25 7 50 0" {...line(3)} />
        <path d="M27 38v1M37 38v1" {...line(2.8)} />
      </>
    ),
  },
  pig: {
    head: "#ff9fbd",
    face: ({ away }) => (
      <>
        <path d="M4 5q14-4 17 5-3 9-12 9ZM60 5Q46 1 43 10q3 9 12 9Z" fill="#f0668f" />
        {away ? (
          <Asleep y={26} />
        ) : (
          <Rounds y={25} left={7.5} right={7.5} look={[2.5, 1, -2.5, 1]} pupil={3.4} />
        )}
        <ellipse cx={32} cy={42} rx={16} ry={10.5} fill="#ff7ba4" stroke={INK} strokeWidth={2.4} />
        <ellipse cx={26} cy={42} rx={3} ry={5} fill={INK} />
        <ellipse cx={38} cy={42} rx={3} ry={5} fill={INK} />
        <path d="M24 57q8 4 16 0" {...line(3.2)} />
      </>
    ),
  },
  panda: {
    head: "#fbfaf6",
    face: ({ away }) => (
      <>
        <path d="M0 0h22q2 13-9 16Q3 18 0 24ZM64 0H42q-2 13 9 16 10 2 13 8Z" fill={INK} />
        <ellipse cx={19} cy={31} rx={10} ry={12} transform="rotate(24 19 31)" fill={INK} />
        <ellipse cx={45} cy={31} rx={10} ry={12} transform="rotate(-24 45 31)" fill={INK} />
        {away ? (
          <Asleep y={30} color="#fff" />
        ) : (
          <>
            <circle cx={21} cy={29} r={4.8} fill="#fff" />
            <circle cx={43} cy={29} r={4.8} fill="#fff" />
            <circle cx={22} cy={30} r={2.4} fill={INK} />
            <circle cx={42} cy={30} r={2.4} fill={INK} />
          </>
        )}
        <ellipse cx={32} cy={43} rx={5} ry={3.5} fill={INK} />
        <path d="M23 50q5 5 9 0 4 5 9 0" {...line(3)} />
      </>
    ),
  },
  shark: {
    head: "#5f8fbd",
    face: ({ away }) => (
      <>
        <path d="M0 40q32-17 64 0v24H0Z" fill="#e9f3fa" />
        {away ? <Asleep y={21} /> : <Dots y={20} />}
        <path d="M9 10l14 5M55 10l-14 5" {...line(4)} />
        <path d="M6 41q26-14 52 0-6 18-26 18T6 41Z" fill="#a3203a" stroke={INK} strokeWidth={2.4} />
        <path d="M10 39.5l5 8 5-10.5 6 9.5 6-11 6 11 6-9.5 5 10.5 5-8Q32 28 10 39.5Z" fill="#fff" />
        <path d="M16 54.5l5-6 5 9 6-8 6 8 5-9 5 6Q32 66 16 54.5Z" fill="#fff" />
      </>
    ),
  },
  monkey: {
    head: "#8a5230",
    face: ({ away }) => (
      <>
        <path
          d="M32 17q5-9 15-7 11 3 9 16-1 6-5 9 7 6 5 15-4 12-24 12T8 50q-2-9 5-15-4-3-5-9Q6 13 17 10q10-2 15 7Z"
          fill="#f6c899"
        />
        {away ? <Asleep y={27} /> : <Dots y={27} />}
        <path d="M29 38v.5M35 38v.5" {...line(3)} />
        <path d="M14 45q18 12 36 0-3 13-18 13T14 45Z" fill={INK} />
        <path d="M18 47.5q14 7 28 0l-1.5 3.5q-12.5 5-25 0Z" fill="#fff" />
      </>
    ),
  },
  toast: {
    head: "#b36f30",
    face: ({ away }) => (
      <>
        <path d="M6 20Q3 6 18 6h28q15 0 12 14v26q0 11-12 11H18Q6 57 6 46Z" fill="#ffe0a3" />
        <path d="M23 3h19v9q0 3-3 3h-1v5a2.8 2.8 0 0 1-5.6 0v-5H26q-3 0-3-3Z" fill="#ffc921" />
        <path d="M26 5.5h12" {...line(2.4, "#fff3b0")} />
        {away ? (
          <Asleep y={31} />
        ) : (
          <Rounds y={31} left={8} right={8} look={[-2.5, 2, 2.5, -2]} pupil={3.8} />
        )}
        <path d="M20 46q12 9 24 0" {...line(3.8)} />
        <circle cx={11} cy={43} r={3.5} fill="#ffb27a" />
        <circle cx={53} cy={43} r={3.5} fill="#ffb27a" />
      </>
    ),
  },
  cheese: {
    head: "#ffc928",
    face: ({ away }) => (
      <>
        <g fill="#e39f00">
          <circle cx={8} cy={9} r={8} />
          <circle cx={36} cy={7} r={4.5} />
          <circle cx={60} cy={41} r={7} />
          <circle cx={7} cy={51} r={6} />
          <circle cx={51} cy={59} r={4.5} />
        </g>
        {away ? <Asleep /> : <Lids lid="#ffe27a" />}
        <path d="M18 45q15 9 28-5" {...line(4)} />
        <path d="M45 37q4 1 4 5" {...line(3)} />
      </>
    ),
  },
  egg: {
    head: "#fffdf6",
    face: ({ away }) => (
      <>
        <path d="M0 50q8-6 13 1 4 9 12 5 9-3 14 3 8 5 13-4 5-6 12-3v12H0Z" fill="#e7e0d0" />
        <circle cx={32} cy={31} r={24} fill="#ffb51f" />
        <path d="M14 23q4-9 13-11" {...line(4, "#ffe08a")} />
        {away ? (
          <Asleep y={29} />
        ) : (
          <>
            <ellipse cx={23} cy={29} rx={4} ry={6} fill={INK} />
            <ellipse cx={41} cy={29} rx={4} ry={6} fill={INK} />
            <circle cx={24.5} cy={26.5} r={1.6} fill="#fff" />
            <circle cx={42.5} cy={26.5} r={1.6} fill="#fff" />
          </>
        )}
        <ellipse cx={32} cy={43} rx={4.5} ry={5} fill={INK} />
      </>
    ),
  },
  burger: {
    head: "#e9983c",
    face: ({ away }) => (
      <>
        <g fill="#fff0c9">
          <ellipse cx={18} cy={8} rx={3} ry={1.8} />
          <ellipse cx={32} cy={5} rx={3} ry={1.8} />
          <ellipse cx={46} cy={8} rx={3} ry={1.8} />
        </g>
        {away ? (
          <Asleep y={23} />
        ) : (
          <Rounds y={22} left={8.5} right={8.5} look={[3, 2, 3, 2]} pupil={4} />
        )}
        <path d="M0 46h64v9H0Z" fill="#6a351a" />
        <path d="M0 43h64v4L48 54 36 47H0Z" fill="#ffd02e" />
        <path d="M0 35h64v8q-4 5-8 0t-8 0-8 0-8 0-8 0-8 0-8 0-8 0Z" fill="#5fc44a" />
        <path d="M23 50h15v7a7.5 7.5 0 0 1-15 0Z" fill={RED} stroke={INK} strokeWidth={2.2} />
        <path d="M30.5 51v5" {...line(1.8, "#c22f4c")} />
      </>
    ),
  },
  cactus: {
    head: "#3fae62",
    face: ({ away }) => (
      <>
        <path d="M10 0v64M32 0v14M54 0v64M32 56v8" {...line(3, "#2c8549")} />
        <path
          d="M4 14l4 2M4 34l4-2M4 50l4 1M60 14l-4 2M60 34l-4-2M60 50l-4 1M20 58l2-4M44 58l-2-4"
          {...line(2.2, "#e9ffd6")}
        />
        <g fill="#ff6fae">
          <circle cx={40} cy={5} r={5.5} />
          <circle cx={51} cy={5} r={5.5} />
          <circle cx={45.5} cy={12} r={5.5} />
        </g>
        <circle cx={45.5} cy={7} r={3.6} fill="#ffd42e" />
        {away ? <Asleep y={30} /> : <Rounds y={30} look={[0, 0, 0, 0]} pupil={2.6} />}
        <path d="M19 49q4.3-6 8.6 0t8.6 0 8.6 0" {...line(3.8)} />
      </>
    ),
  },
  melon: {
    head: "#ff5a6e",
    face: ({ away }) => (
      <>
        <path d="M0 48q32 12 64 0v16H0Z" fill="#2f9e4f" />
        <path d="M0 45q32 12 64 0v6q-32 12-64 0Z" fill="#eaffd0" />
        <g fill={INK}>
          <ellipse cx={9} cy={14} rx={1.8} ry={3} />
          <ellipse cx={32} cy={8} rx={1.8} ry={3} />
          <ellipse cx={55} cy={14} rx={1.8} ry={3} />
          <ellipse cx={8} cy={38} rx={1.8} ry={3} />
          <ellipse cx={56} cy={38} rx={1.8} ry={3} />
        </g>
        {away ? (
          <Asleep y={25} />
        ) : (
          <path d="M13 28q6.5-10 13 0M38 28q6.5-10 13 0" {...line(4.2)} />
        )}
        <path d="M20 35h24q-1 12-12 12T20 35Z" fill={INK} />
        <path d="M24.5 43.5q7.5-5 15 0-3 3.5-7.5 3.5t-7.5-3.5Z" fill="#fff" />
      </>
    ),
  },
};

/** One of the faces an agent can have, filling the tile it stands on. */
export function Character({
  character,
  away,
}: {
  readonly character: RoomAgentCharacter;
  readonly away: boolean;
}) {
  const { head, face: Face } = CHARACTERS[character];
  return (
    <svg viewBox="0 0 64 64" className="size-full">
      <rect width="64" height="64" fill={head} />
      <Face away={away} />
      {/* The lit top edge and shaded bottom edge of a toy block. */}
      <path d="M0 0h64v32C64 6.4 57.6 3 32 3S0 6.4 0 32Z" fill="#fff" opacity="0.32" />
      <path d="M0 64h64V32c0 25.6-6.4 28-32 28S0 57.6 0 32Z" fill="#120a24" opacity="0.24" />
    </svg>
  );
}
