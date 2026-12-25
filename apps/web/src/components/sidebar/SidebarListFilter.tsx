import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { hasUnseenCompletion } from "@t3tools/client-runtime/state/thread-status";
import { isThreadWorking } from "@t3tools/client-runtime/state/thread-inbox";
import { useGT } from "gt-react";

import { cn } from "~/lib/utils";
import { useUiStateStore } from "../../uiStateStore";
import { resolveThreadLastVisitedAt } from "../Sidebar.logic";

export type SidebarListFilter = "all" | "working" | "unread" | "settled";

const keyOf = (thread: EnvironmentThreadShell) =>
  scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));

/** Finished since you last looked, or waiting for your answer. */
function isUnread(thread: EnvironmentThreadShell, visitedHere: string | undefined): boolean {
  return (
    thread.hasPendingApprovals ||
    thread.hasPendingUserInput ||
    hasUnseenCompletion({
      ...thread,
      lastVisitedAt: resolveThreadLastVisitedAt(thread.lastVisitedAt, visitedHere),
    })
  );
}

/** The threads one filter leaves in the list, and how many the counted filters would. */
export function useSidebarListFilter(input: {
  readonly threads: readonly EnvironmentThreadShell[];
  readonly filter: SidebarListFilter;
  readonly scopedProjectKeys: ReadonlySet<string> | null;
  readonly delegatedUnderParent: ReadonlySet<string>;
  /** Stays listed under Unread, so opening a thread does not pull its row away. */
  readonly routeThreadKey: string | null;
}) {
  const { threads, filter, scopedProjectKeys, delegatedUnderParent, routeThreadKey } = input;
  const visitedHere = useUiStateStore((state) => state.threadLastVisitedAtById);
  const open = threads.filter(
    (thread) =>
      thread.archivedAt === null &&
      thread.settledOverride !== "settled" &&
      thread.snoozedUntil == null &&
      !delegatedUnderParent.has(keyOf(thread)) &&
      (scopedProjectKeys === null ||
        scopedProjectKeys.has(`${thread.environmentId}:${thread.projectId}`)),
  );
  const working = open.filter((thread) => isThreadWorking(thread));
  const unread = open.filter((thread) => isUnread(thread, visitedHere[keyOf(thread)]));
  return {
    workingCount: working.length,
    unreadCount: unread.length,
    filteredThreads:
      filter === "all"
        ? threads
        : filter === "working"
          ? working
          : filter === "unread"
            ? open.filter((thread) => unread.includes(thread) || keyOf(thread) === routeThreadKey)
            : threads.filter((thread) => thread.settledOverride === "settled"),
  };
}

export function SidebarListFilterChips({
  filter,
  workingCount,
  unreadCount,
  onChange,
}: {
  readonly filter: SidebarListFilter;
  readonly workingCount: number;
  readonly unreadCount: number;
  readonly onChange: (filter: SidebarListFilter) => void;
}) {
  const gt = useGT();
  const chips = [
    { id: "all", label: gt({ context: "filter that shows every thread" })`All`, count: 0 },
    { id: "working", label: gt({ context: "sidebar section" })`Working`, count: workingCount },
    { id: "unread", label: gt({ context: "filter for threads" })`Unread`, count: unreadCount },
    { id: "settled", label: gt({ context: "sidebar section" })`Settled`, count: 0 },
  ] as const;
  return (
    <div
      role="group"
      aria-label={gt`Filter threads`}
      className="mt-2 flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {chips.map(({ id, label, count }) => (
        <button
          key={id}
          type="button"
          aria-pressed={filter === id}
          onClick={() => onChange(filter === id ? "all" : id)}
          className={cn(
            "h-7 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            filter === id
              ? "bg-sidebar-foreground text-sidebar"
              : "bg-sidebar-control-surface text-sidebar-foreground hover:bg-sidebar-row-active",
          )}
        >
          {label}
          {count > 0 ? <span className="ms-1 tabular-nums opacity-70">{count}</span> : null}
        </button>
      ))}
    </div>
  );
}
