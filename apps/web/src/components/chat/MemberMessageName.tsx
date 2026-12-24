import { cn } from "~/lib/utils";

const MEMBER_COLORS = [
  "text-sky-600 dark:text-sky-300",
  "text-amber-700 dark:text-amber-300",
  "text-emerald-600 dark:text-emerald-300",
  "text-rose-600 dark:text-rose-300",
  "text-violet-600 dark:text-violet-300",
  "text-orange-600 dark:text-orange-300",
  "text-lime-700 dark:text-lime-300",
  "text-pink-600 dark:text-pink-300",
] as const;

const assignedColors = new Map<string, number>();

/**
 * Starts from the name, so a person usually keeps one color everywhere, then moves past colors
 * other people already have. Colors repeat only once there are more people than colors.
 */
export function memberColorClassName(name: string): string {
  let index = assignedColors.get(name);
  if (index === undefined) {
    let hash = 0;
    for (const character of name) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
    index = hash % MEMBER_COLORS.length;
    const taken = new Set(assignedColors.values());
    if (taken.size < MEMBER_COLORS.length) {
      while (taken.has(index)) index = (index + 1) % MEMBER_COLORS.length;
    }
    assignedColors.set(name, index);
  }
  return MEMBER_COLORS[index]!;
}

/** The sender's name above their message, once more than one person uses the environment. */
export function MemberMessageName({ name }: { readonly name: string }) {
  return (
    <p className={cn("me-1 text-2xs font-medium", memberColorClassName(name))} dir="auto">
      {name}
    </p>
  );
}
