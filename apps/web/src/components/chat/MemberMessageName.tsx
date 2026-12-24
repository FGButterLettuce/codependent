import type { EnvironmentId, MemberMessageAttribution } from "@t3tools/contracts";

import { cn } from "~/lib/utils";
import { useSender } from "~/state/room";
import { PersonFace } from "../room/Face";
import { colorForName } from "../room/roomColors";

/** The sender above their message, once more than one person uses the environment. */
export function MemberMessageName({
  environmentId,
  member,
  className,
}: {
  readonly environmentId: EnvironmentId;
  readonly member: MemberMessageAttribution;
  readonly className?: string;
}) {
  const { person, mine } = useSender(environmentId, member);
  const color = person?.color ?? colorForName(member.name);
  return (
    <p
      data-room-color={color}
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium text-(--room-name)",
        mine && "flex-row-reverse",
        className,
      )}
      dir="auto"
    >
      <PersonFace name={member.name} color={color} picture={person?.picture} className="size-6" />
      {member.name}
    </p>
  );
}
