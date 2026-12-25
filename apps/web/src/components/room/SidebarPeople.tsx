import { useNavigate, useParams } from "@tanstack/react-router";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { PlusIcon } from "lucide-react";
import { T, useGT } from "gt-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";
import { usePrimaryEnvironmentId } from "~/state/environments";
import { useRoomLive, useRoomLook } from "~/state/room";
import { buildThreadRouteParams, resolveThreadRouteTarget } from "~/threadRoutes";
import { openPeopleDialog } from "../people/peopleDialogStore";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { useSidebarMobile } from "../ui/sidebar";
import { PersonFace } from "./Face";
import { openRoomDialog } from "./roomDialogStore";

/** Everyone in the room, along the top of the sidebar. A person who is here takes you to their chat. */
export function SidebarPeople() {
  const target = resolveThreadRouteTarget(useParams({ strict: false }));
  const primary = usePrimaryEnvironmentId();
  const environmentId = target?.kind === "server" ? target.threadRef.environmentId : primary;
  const look = useRoomLook(environmentId);
  const live = useRoomLive(environmentId);
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const gt = useGT();
  const closeMobileSidebar = () => {
    if (isMobile) setOpenMobile(false);
  };
  const people = (look?.people ?? [])
    .map((person) => ({
      ...person,
      isYou: person.key === look?.you,
      presence: live?.online.find((entry) => entry.key === person.key),
    }))
    .toSorted(
      (a, b) =>
        Number(b.isYou) - Number(a.isYou) ||
        Number(b.presence !== undefined) - Number(a.presence !== undefined),
    );

  return (
    <ul
      aria-label={gt`People`}
      className="flex gap-0.5 overflow-x-auto px-(--sidebar-content-inset) pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {people.map((person) => {
        const viewing = person.presence?.viewing.at(-1);
        const online = person.presence !== undefined;
        return (
          <PersonButton
            key={person.key}
            label={
              person.isYou
                ? gt`Change your look`
                : viewing === undefined
                  ? person.name
                  : gt`Go to the thread ${{ name: person.name }} is in`
            }
            name={person.isYou ? gt`You` : person.name}
            faded={!online && !person.isYou}
            onClick={
              environmentId && person.isYou
                ? () => openRoomDialog(environmentId, "you")
                : environmentId && viewing !== undefined
                  ? () => {
                      closeMobileSidebar();
                      void navigate({
                        to: "/$environmentId/$threadId",
                        params: buildThreadRouteParams(scopeThreadRef(environmentId, viewing)),
                      });
                    }
                  : undefined
            }
          >
            <PersonFace
              name={person.name}
              color={person.color}
              picture={person.picture}
              className="size-9"
            />
            {online ? (
              <span
                aria-hidden
                className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-sidebar bg-success"
              />
            ) : null}
          </PersonButton>
        );
      })}
      <PersonButton
        label={gt`Invite people`}
        name={<T context="button that invites a person to the room">Invite</T>}
        onClick={() => {
          closeMobileSidebar();
          openPeopleDialog("invite");
        }}
      >
        <span className="grid size-9 place-items-center rounded-full bg-sidebar-control-surface">
          <PlusIcon aria-hidden className="size-4" />
        </span>
      </PersonButton>
    </ul>
  );
}

function PersonButton({
  label,
  name,
  faded = false,
  onClick,
  children,
}: {
  readonly label: string;
  readonly name: ReactNode;
  readonly faded?: boolean;
  readonly onClick?: (() => void) | undefined;
  readonly children: ReactNode;
}) {
  return (
    <li className="shrink-0">
      <SharedTooltipTrigger
        side="bottom"
        label={label}
        render={
          <button
            type="button"
            aria-label={label}
            aria-disabled={onClick === undefined}
            onClick={onClick}
            className={cn(
              "flex w-14 cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-2xs font-medium text-sidebar-foreground outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-disabled:cursor-default aria-disabled:bg-transparent",
              faded && "opacity-45",
            )}
          />
        }
      >
        <span className="relative flex">{children}</span>
        <span className="w-full truncate text-center" dir="auto">
          {name}
        </span>
      </SharedTooltipTrigger>
    </li>
  );
}
