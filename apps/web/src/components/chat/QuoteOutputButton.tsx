import { TERMINAL_PALETTES, terminalOutputSpans } from "@t3tools/shared/terminalOutput";
import type { CommandOutputView } from "@t3tools/client-runtime/state/command-output";
import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import type { EnvironmentId, ThreadId, TurnItemId } from "@t3tools/contracts";
import { T, useGT } from "gt-react";
import { QuoteIcon } from "lucide-react";

import type { TerminalContextSelection } from "~/lib/terminalContext";
import { orchestrationEnvironment } from "~/state/orchestration";
import { useEnvironmentQuery } from "~/state/query";
import { Button } from "../ui/button";
import type { TurnItemSource } from "./timelineRowContext";

const QUOTED_LINES = 40;
const QUOTED_CHARS = 6_000;
const LABEL_MAX_CHARS = 40;

/** The end of a command's output, where it says what went wrong, as a terminal excerpt. */
export function outputExcerpt(input: {
  readonly itemId: string;
  readonly command: string | undefined;
  readonly output: string;
}): TerminalContextSelection | null {
  const text = terminalOutputSpans(input.output, TERMINAL_PALETTES.dark)
    .map((span) => span.text)
    .join("")
    .trimEnd();
  if (text === "") return null;
  const lines = text.split("\n");
  const start = Math.max(0, lines.length - QUOTED_LINES);
  const command =
    commandDisplayText(input.command ?? "")
      .trim()
      .split("\n", 1)[0] || "output";
  return {
    terminalId: input.itemId,
    terminalLabel:
      command.length > LABEL_MAX_CHARS ? `${command.slice(0, LABEL_MAX_CHARS - 1)}…` : command,
    lineStart: start + 1,
    lineEnd: lines.length,
    text: lines.slice(start).join("\n").slice(-QUOTED_CHARS),
  };
}

/** Beside a failed command: puts what went wrong in the message box, as a terminal selection is. */
export function QuoteOutputButton({
  command,
  itemId,
  output,
  onQuote,
}: {
  readonly command: string | undefined;
  readonly itemId: TurnItemId;
  readonly output: string | null | undefined;
  readonly onQuote: (selection: TerminalContextSelection) => void;
}) {
  const gt = useGT();
  const excerpt = output ? outputExcerpt({ itemId, command, output }) : null;
  if (excerpt === null) return null;
  return (
    <Button
      type="button"
      size="micro"
      variant="ghost-muted"
      className="shrink-0 self-center"
      aria-label={gt`Quote this failure in your message`}
      onClick={() => onQuote(excerpt)}
    >
      <QuoteIcon aria-hidden className="size-3" />
      <T>Quote</T>
    </Button>
  );
}

/** The same, where the output streams from the server instead of coming with the command. */
export function QuoteStreamedOutputButton({
  environmentId,
  threadId,
  source,
  ...props
}: Omit<React.ComponentProps<typeof QuoteOutputButton>, "output"> & {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly source?: TurnItemSource["commandOutput"] | undefined;
}) {
  const input = { threadId, itemId: props.itemId };
  const { data } = useEnvironmentQuery<CommandOutputView, unknown>(
    source ? source(input) : orchestrationEnvironment.v2.commandOutput({ environmentId, input }),
  );
  return <QuoteOutputButton {...props} output={data?.output.text} />;
}
