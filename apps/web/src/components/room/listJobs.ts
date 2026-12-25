import { ROOM_JOB_MAX_CHARS, ROOM_SPLIT_MAX_JOBS, ROOM_SPLIT_MIN_JOBS } from "@t3tools/contracts";

const ITEM = /^( {0,3})(?:[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(\S.*)$/u;
const FENCE = /^\s*(?:```|~~~)/u;

/** The item as people read it, without the marks around it. */
const plain = (item: string): string =>
  item
    .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, "$1")
    .replace(/(\*\*|__|~~|`)(.+?)\1/gu, "$2")
    .trim();

/** The jobs in a message that holds a list, or null when there is no list worth sharing out. */
export function listJobs(text: string): string[] | null {
  const jobs: string[] = [];
  let fenced = false;
  for (const line of text.split(/\r?\n/u)) {
    if (FENCE.test(line)) fenced = !fenced;
    if (fenced) continue;
    const item = ITEM.exec(line);
    // What is indented under an item belongs to it.
    if (item === null || item[1]!.length > 1) continue;
    const job = plain(item[2]!);
    if (job === "") continue;
    jobs.push(
      job.length > ROOM_JOB_MAX_CHARS ? `${job.slice(0, ROOM_JOB_MAX_CHARS - 1).trimEnd()}…` : job,
    );
    if (jobs.length > ROOM_SPLIT_MAX_JOBS) return null;
  }
  return jobs.length < ROOM_SPLIT_MIN_JOBS ? null : jobs;
}

/**
 * The message without its list, for when the shared-out list stands under it. Null when the list
 * is the whole message, or holds more than its items say, so that nothing is lost.
 */
export function textWithoutJobs(text: string): string | null {
  const lines = text.split(/\r?\n/u);
  const isJob = (line: string) => (ITEM.exec(line)?.[1]?.length ?? 2) < 2;
  const first = lines.findIndex(isJob);
  const last = lines.findLastIndex(isJob);
  if (first === -1 || lines.some((line) => FENCE.test(line))) return null;
  if (lines.slice(first, last + 1).some((line) => line.trim() !== "" && !isJob(line))) return null;
  if (/^\s+\S/u.test(lines[last + 1] ?? "")) return null;
  const rest = [lines.slice(0, first), lines.slice(last + 1)]
    .map((part) => part.join("\n").trim())
    .filter((part) => part !== "");
  return rest.length === 0 ? null : rest.join("\n\n");
}
