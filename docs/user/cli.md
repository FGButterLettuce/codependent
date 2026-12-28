# CLI reference (`codependent`)

The `codependent` command runs and manages Codependent servers, remote access, threads, workflows, and diagnostics. Run `codependent --help` or `codependent <command> --help` for full flags.

## Running and connecting

| Command                     | Description                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `codependent [path]`        | Start a foreground server and open the web app (optionally in a project directory).                                      |
| `codependent serve`         | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).             |
| `codependent app [path]`    | Open a directory as a project/thread in the running desktop app.                                                         |
| `codependent status`        | Show how other devices can reach this host (`--json`).                                                                   |
| `codependent invite <name>` | Invite someone you trust to this machine's threads. They can run agents and commands as you (`--tailscale`, `--ttl 1d`). |
| `codependent pair`          | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                            |

## Threads, projects, and workflows

| Command                | Description                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `codependent thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-codependent-thread). |
| `codependent project`  | Manage projects on the host (e.g. `codependent project add <path> --track <folder>`).                                                                                                                                               |
| `codependent workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                              |

## Environments, auth, themes, and policy

| Command                   | Description                                                                                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `codependent environment` | Name this environment on every device (`codependent environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `codependent auth`        | Manage pairing codes and sessions (`pairing create`, `session list/revoke/issue`).                                                                                                             |
| `codependent theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                            |
| `codependent policy`      | Validate, inspect, and generate MDM/GPO templates for managed policies (`check`, `show`, `settings`, `templates`).                                                                             |

## Diagnostics and maintenance

| Command                     | Description                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `codependent doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `codependent browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `codependent browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `codependent trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
