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

/**
 * An invite sent through the tunnel service. Its code is worth nothing without a ticket for the
 * account it was made for, so a link that leaks opens nothing.
 */
const INVITED_SUBJECT_PREFIX = "codependent-invited:";

/** One printable line: the name is shown to people and written into the agent's prompt. */
export const normalizeMemberName = (name: string): string =>
  name
    .replace(/[\p{C}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, MEMBER_NAME_MAX_LENGTH)
    .trim();

export const memberSubject = (name: string): string =>
  `${MEMBER_SUBJECT_PREFIX}${normalizeMemberName(name)}`;

export const isMemberSubject = (subject: string): boolean =>
  subject.startsWith(MEMBER_SUBJECT_PREFIX);

export const invitedSubject = (name: string): string =>
  `${INVITED_SUBJECT_PREFIX}${normalizeMemberName(name)}`;

export const isInvitedSubject = (subject: string): boolean =>
  subject.startsWith(INVITED_SUBJECT_PREFIX);

/** Who an invited person is once they are in: a member like any other. */
export const joinedSubject = (subject: string): string =>
  isInvitedSubject(subject)
    ? `${MEMBER_SUBJECT_PREFIX}${subject.slice(INVITED_SUBJECT_PREFIX.length)}`
    : subject;

/** The person behind a session, the host included. */
export function personForSubject(
  subject: string,
  hostName: string,
): MemberMessageAttribution | undefined {
  if (!isMemberSubject(subject)) {
    return { name: normalizeMemberName(hostName) || "Host", host: true };
  }
  const name = normalizeMemberName(subject.slice(MEMBER_SUBJECT_PREFIX.length));
  return name === "" ? undefined : { name };
}

/**
 * Who a session posts as. The host is named only once someone else has joined, so a person working
 * alone sees no names.
 */
export function memberForSession(input: {
  readonly subject: string;
  readonly activeSubjects: ReadonlyArray<string>;
  readonly hostName: string;
}): MemberMessageAttribution | undefined {
  if (!isMemberSubject(input.subject) && !input.activeSubjects.some(isMemberSubject)) {
    return undefined;
  }
  return personForSubject(input.subject, input.hostName);
}

/** What the room adds to a message is the server's to say. */
function withoutRoom(
  context: OrchestrationMessageContext | undefined,
): OrchestrationMessageContext | undefined {
  if (context?.room === undefined) return context;
  const { room: _claimed, ...rest } = context;
  return rest;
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

/**
 * Stamps the sender on every client command that carries a person's words, and drops the fields
 * only the server may set, which would show those words as an agent's or a scheduled task's.
 */
export function commandWithMember(
  command: OrchestrationV2Command,
  member: MemberMessageAttribution | undefined,
): OrchestrationV2Command {
  if (command.type === "message.dispatch") {
    const {
      context: sent,
      scheduledTaskId: _scheduledTaskId,
      senderThreadId: _senderThreadId,
      linkedSender: _linkedSender,
      notification: _notification,
      delegatedCompletion: _delegatedCompletion,
      idleCompaction: _idleCompaction,
      ...rest
    } = command;
    const context = contextWithMember(withoutRoom(sent), member);
    return context === undefined ? rest : { ...rest, context };
  }
  if (command.type === "thread.metadata.update") {
    const { continuation: _continuation, ...rest } = command;
    return rest;
  }
  if (command.type === "queued-run.edit") {
    const { member: _claimed, context: sent, ...rest } = command;
    const context = withoutRoom(sent);
    return {
      ...rest,
      ...(context === undefined ? {} : { context }),
      ...(member === undefined ? {} : { member }),
    };
  }
  if (command.type === "runtime-request.respond") {
    const { member: _claimed, ...rest } = command;
    return member === undefined ? rest : { ...rest, member };
  }
  return command;
}
