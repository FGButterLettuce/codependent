import { FORK_REPOSITORY } from "@t3tools/shared/forkName";
import { T } from "gt-react";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

/** Setup steps for another computer: install Codependent there, then run `command`. */
export function InstallT3Commands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">
        <a
          className="underline underline-offset-2 hover:text-foreground"
          href={`https://github.com/${FORK_REPOSITORY}/releases/latest`}
          target="_blank"
          rel="noreferrer noopener"
        >
          github.com/{FORK_REPOSITORY}
        </a>
      </p>
      <p className="text-xs text-muted-foreground">
        <T>Then</T>
      </p>
      <CommandBlock command={command} />
    </div>
  );
}
