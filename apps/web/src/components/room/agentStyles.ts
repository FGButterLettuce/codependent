import type { RoomAgentCharacter, RoomAgentStyle } from "@t3tools/contracts";
import { msg } from "gt-react";

type Message = string;

export const AGENT_STYLES: Record<
  RoomAgentStyle,
  {
    readonly label: Message;
    /** Offered with the style until someone types a name of their own. */
    readonly name: string;
    readonly leaves: Message;
    readonly returns: Message;
  }
> = {
  butler: {
    label: msg("Butler"),
    name: "Jenkins",
    leaves: msg("Very good. I shall be in the pantry."),
    returns: msg("You clapped?"),
  },
  intern: {
    label: msg("Intern"),
    name: "Pip",
    leaves: msg("Oh! Okay. I'll be at my desk."),
    returns: msg("Hi! I ran here."),
  },
  grump: {
    label: msg("Grump"),
    name: "Walter",
    leaves: msg("Finally. Some quiet."),
    returns: msg("What now."),
  },
  hype: {
    label: msg("Hype friend"),
    name: "Sunny",
    leaves: msg("Have the best chat ever!"),
    returns: msg("I missed you all!"),
  },
  plain: {
    label: msg("Plain"),
    name: "Agent",
    leaves: msg("Stepping out."),
    returns: msg("Back."),
  },
};

export const CHARACTER_LABELS: Record<RoomAgentCharacter, Message> = {
  classic: msg("Smiley"),
  grump: msg("Grump"),
  star: msg("Starstruck"),
  derp: msg("Derp"),
  geek: msg("Geek"),
  cyclops: msg("Cyclops"),
  cool: msg("Shades"),
  sleepy: msg("Sleepy"),
  butler: msg("Butler"),
  clown: msg("Clown"),
  viking: msg("Viking"),
  ninja: msg("Ninja"),
  mummy: msg("Mummy"),
  zombie: msg("Zombie"),
  alien: msg("Alien"),
  ghost: msg("Ghost"),
  robot: msg("Robot"),
  tv: msg("TV"),
  box: msg("Cardboard box"),
  frog: msg("Frog"),
  cat: msg("Cat"),
  duck: msg("Duck"),
  pig: msg("Pig"),
  panda: msg("Panda"),
  shark: msg("Shark"),
  monkey: msg("Monkey"),
  toast: msg("Toast"),
  cheese: msg("Cheese"),
  egg: msg("Fried egg"),
  burger: msg("Burger"),
  cactus: msg("Cactus"),
  melon: msg("Watermelon"),
};
