<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/codependent/lockup-dark.svg" />
    <img src="./assets/codependent/lockup-light.svg" width="480" alt="Codependent" />
  </picture>
</h1>

<p align="center">A group chat where the other member is a coding agent.</p>

> Unofficial fork based on the T3 Code source code. Not affiliated with, endorsed by, or maintained
> by T3 Tools, Inc. Please don't report problems with this fork to them.

A few people who trust each other share coding threads. Everyone runs Codependent on their own
computer. Everyone sees the same thread live, each message carries its sender's name, and the agent
knows who said what. A thread runs on one person's computer and can move to another's.

## Before you invite anyone

**An invite gives that person your computer.** They see every thread in your Codependent, and they
can run commands and read files as your user account. Permissions limit what the app offers them;
they are not a sandbox, because an agent or a terminal can do whatever your account can.

To keep a machine's private files out of reach, run Codependent under a separate user account, or on
a spare box or VM that holds only the shared projects.

## Set up a computer

You need Node 26, pnpm, Git, and at least one signed-in agent such as Claude Code or Codex.

```sh
git clone <this repository> codependent && cd codependent
./bin/codependent build
ln -s "$PWD/bin/codependent" ~/.local/bin/codependent
```

Start it from the folder that holds your projects, under the name your friends should see:

```sh
CODEPENDENT_NAME=Sam codependent serve --tailscale-serve --tailscale-serve-port 8444
```

It keeps its data in `~/.codependent` and listens on port 3883, so it can run beside an installed
T3 Code.

## Connect your circle

1. Everyone installs [Tailscale](https://tailscale.com) and turns on MagicDNS and HTTPS certificates.
   Either join one tailnet, or keep your own and
   [share just the one machine](https://tailscale.com/kb/1084/sharing).
2. Invite each person by name. The link works once and lasts an hour.

   ```sh
   codependent invite Priya --tailscale --tailscale-serve-port 8444
   ```

3. Priya opens **Settings → Environments → Add environment** in her own Codependent and enters the
   host and code from the link. Or she opens the link in a browser.
4. Do the same the other way round, so each of you can reach the other's machine.

Someone with several devices needs one invite per device. Use the same name each time.

To remove a person, revoke their sessions in **Settings → Sharing & access**. Do it for every device.

## Choose the computer

- **New thread:** pick the machine under the message box.
- **Running thread:** first link the machines in **Settings → Environments**. Then open the command
  palette and choose **Continue on another machine**. The conversation, the names and uncommitted Git
  work go along. Both machines need the same repository.

The agent uses the subscription signed in on the computer it runs on. Check that your provider's
terms allow the way you share it.

## Differences from upstream

- People have names, set by the host's invite. A client cannot pick the name it posts under.
- Its own data folder, port, service name, name and logo.
- No analytics, and no in-app updates: those would install the official release over this fork.
- `up`, `update`, `install` and `service` are refused for the same reason.

The web app is the supported client. The desktop and mobile apps are unchanged upstream code: they
still carry upstream branding, and mobile does not show names. Don't distribute builds of them.

## Update

```sh
git pull && ./bin/codependent build
```

Maintainers: `git fetch upstream --tags`, then merge a release tag. Most of the group chat lives in
[`members.ts`](./apps/server/src/auth/members.ts).

## License

[MIT](./LICENSE), as upstream. Upstream's names and logos are not covered by it; see
[TRADEMARK.md](./TRADEMARK.md).
