import {
  MEMBER_NAME_MAX_LENGTH,
  type MemberMessageAttribution,
  type OrchestrationMessageContext,
  type OrchestrationV2Command,
} from "@t3tools/contracts";
import * as Duration from "effect/Duration";

/** A friend may still have to install things, so an invite outlasts a link for your own device. */
export const MEMBER_INVITE_TTL = Duration.hours(1);

/**
 * A person's name lives in the subject of the pairing link the host made for them. The session the
 * link creates keeps that subject, so a client cannot choose or change the name it posts under.
 */
export const MEMBER_SUBJECT_PREFIX = "codependent-member:";

/** One printable line: the name is shown to people and written into the agent's prompt. */
export const normalizeMemberName = (name: string): string =>
  name
    .replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, MEMBER_NAME_MAX_LENGTH)
    .trim();

export const memberSubject = (name: string): string =>
  `${MEMBER_SUBJECT_PREFIX}${normalizeMemberName(name)}`;

export const isMemberSubject = (subject: string): boolean =>
  subject.startsWith(MEMBER_SUBJECT_PREFIX);

/**
 * Who a session posts as. The host is named only once someone else has joined, so a person working
 * alone sees no names.
 */
export function memberForSession(input: {
  readonly subject: string;
  readonly activeSubjects: ReadonlyArray<string>;
  readonly hostName: string;
}): MemberMessageAttribution | undefined {
  if (isMemberSubject(input.subject)) {
    const name = normalizeMemberName(input.subject.slice(MEMBER_SUBJECT_PREFIX.length));
    return name === "" ? undefined : { name };
  }
  if (!input.activeSubjects.some(isMemberSubject)) return undefined;
  return { name: normalizeMemberName(input.hostName) || "Host", host: true };
}

/** Replaces any sender name a client put in the context with the one its session holds. */
export function contextWithMember(
  context: OrchestrationMessageContext | undefined,
  member: MemberMessageAttribution | undefined,
): OrchestrationMessageContext | undefined {
  if (context === undefined && member === undefined) return undefined;
  const { member: _claimed, ...rest } = context ?? { version: 1 as const, records: [] };
  return member === undefined ? rest : { ...rest, member };
}

/** Stamps the sender on every client command that carries a person's words. */
export function commandWithMember(
  command: OrchestrationV2Command,
  member: MemberMessageAttribution | undefined,
): OrchestrationV2Command {
  if (command.type === "message.dispatch") {
    const { context: sent, ...rest } = command;
    const context = contextWithMember(sent, member);
    return context === undefined ? rest : { ...rest, context };
  }
  if (command.type === "queued-run.edit") {
    const { member: _claimed, ...rest } = command;
    return member === undefined ? rest : { ...rest, member };
  }
  return command;
}
