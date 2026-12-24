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
  butler: msg("Butler"),
  propeller: msg("Propeller hat"),
  grump: msg("Grump"),
  party: msg("Party hat"),
  buddy: msg("Buddy"),
  toast: msg("Toast"),
  frog: msg("Frog"),
  duck: msg("Duck on head"),
  bucket: msg("Bucket head"),
  cactus: msg("Cactus"),
  chef: msg("Chef"),
  fishbowl: msg("Fishbowl"),
  cheese: msg("Cheese"),
  viking: msg("Viking"),
  banana: msg("Banana"),
  box: msg("Cardboard box"),
  snorkel: msg("Snorkel"),
  wizard: msg("Wizard"),
  cone: msg("Traffic cone"),
  tv: msg("TV head"),
  egg: msg("Fried egg"),
  burger: msg("Burger"),
  ghost: msg("Ghost"),
  shark: msg("Shark"),
};
