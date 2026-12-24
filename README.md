<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/github/hello-dark.svg" />
    <img src="./assets/github/hello-light.svg" width="880" alt="Codependent, with four of the agent faces reacting around the logo" />
  </picture>
</p>

<p align="center"><strong>A group chat for coding with friends.</strong> Share one live thread with Claude Code or Codex.</p>

<picture>
  <source media="(max-width: 640px)" srcset="./assets/github/chat-small.svg" />
  <img src="./assets/github/chat.svg" width="880" alt="The thread moves from Priya’s Mac to Sam’s and back. Sam asks Walter to add confetti to the build. Priya says only if it passes. Walter wishes she’d said that sooner. The friends clap for Walter, shoo him away and talk on their own." />
</picture>

<p align="center"><strong><a href="https://github.com/FGButterLettuce/codependent/releases/latest">Download for Mac</a></strong> · <a href="https://fgbutterlettuce.github.io/codependent/">Website</a></p>

> Unofficial fork based on the T3 Code source code. Not affiliated with, endorsed by, or maintained by T3 Tools, Inc. Please don't report problems with this fork to them.

I made this so I can work on coding tasks with a few people I trust, all in one chat. T3 Code
already existed, so I forked it and added the group chat part.

Everyone runs it on their own computer and links up with the others. You all see the same thread
live, and the agent knows who said what. You pick whose computer a thread runs on, and you can move
it to someone else's later.

Everyone gets a colour and a picture. You can give the agent a name, a colour and one of 24 animated
faces. You can clap for it or send it away so you can talk.

![All 24 agent faces taking turns reacting, from Grit’s grin to Trio’s three eyes](./assets/github/cast.svg)

## Before you invite anyone

**An invite gives that person your computer.** They see every thread in your Codependent, and they
can run commands and read files as you. Only invite people you'd hand your laptop to.

If there are files they shouldn't reach, run Codependent on a spare machine or under a separate user
account.

## Get it running

You need macOS 13 or later, and Claude Code or Codex signed in on your Mac.

1. Download the `.dmg` from the [latest release](https://github.com/FGButterLettuce/codependent/releases/latest).
   Take `arm64` if your Mac has an M chip, or `x64` if it has an Intel one.
2. Open it and drag Codependent into Applications.
3. Open Codependent. Apple hasn't checked it, so macOS blocks it the first time. Go to **System
   Settings → Privacy & Security**, scroll down and click **Open Anyway**.
4. Install [Tailscale](https://tailscale.com/download) and sign in. It's a free private network
   between your computers, and it's how your friends' computers find yours.

You can keep T3 Code installed too. Codependent has its own data in `~/.codependent` and doesn't pick
up your T3 Code threads.

## Link up with your friends

1. Click **Invite people** at the bottom of the sidebar. If it asks, turn on sharing.
2. Type their name. You get a message to paste to them, and the link in it works once and lasts an
   hour.
3. They open the link in a browser. If they have the app, they paste it under **Join someone**.
4. They invite you back the same way, so you can run threads on their computer too.

If you and your friend have separate Tailscale accounts,
[share your computer](https://tailscale.com/kb/1084/sharing) with them in Tailscale as well. Someone
with two devices needs two invites.

### Remove someone

1. In **Settings → Sharing & access**, revoke each of their devices and any invite they haven't used.
2. In **Settings → Environments**, unlink their computers.
3. Delete scheduled tasks and webhooks they made. Those keep running after the person is gone.
4. Stop sharing your computer with them in Tailscale.

They could run commands as you, so the app can't prove they left nothing behind. If you stop trusting
someone, change the passwords and keys that account could reach.

## Choose the computer

- For a **new thread**, pick the computer under the message box.
- For a **running thread**, press Command K and choose **Continue on another machine**. The conversation,
  the names and your uncommitted work go with it. Both computers need a copy of the same Git
  repository, and they have to be linked first.

The agent uses the plan of whoever's computer it's running on. Check that your plan's terms are fine
with the way you share it.

## Update

Download the new version and drag it over the old one. Your threads stay where they are, and macOS
asks for **Open Anyway** again.

## Good to know

- There's no Codependent account and it doesn't send me any usage data. The agents still talk to
  Anthropic or OpenAI the way they normally do.
- The app checks two public lists on GitHub for AI models and their prices.
- Your links to friends' computers and the built-in browser's logins are saved in files only your
  Mac user can read. They aren't in the macOS keychain.
- When a thread moves to your computer, the names on its older messages are whatever the other
  computer reported.
- The download is only for Macs. Anyone can still join a thread from a browser.

## Build it yourself

You need Node 26, pnpm and Git. This runs Codependent in a browser, which is also the way to use it
on Linux.

```sh
git clone --depth 1 https://github.com/FGButterLettuce/codependent.git && cd codependent
./bin/codependent build
ln -s "$PWD/bin/codependent" ~/.local/bin/codependent
CODEPENDENT_NAME=Sam codependent serve --tailscale-serve --tailscale-serve-port 8444
```

Then invite people from the terminal.

```sh
codependent invite Priya --tailscale --tailscale-serve-port 8444
```

The Mac app and this version both use `~/.codependent`, so run one or the other. To make the `.dmg`
you also need Rust.

```sh
node scripts/build-desktop-artifact.ts --platform mac --target dmg --arch arm64
```

Most of the group chat lives in [`members.ts`](./apps/server/src/auth/members.ts).

## License

[MIT](./LICENSE), the same as T3 Code. The license doesn't cover T3 Code's names and logos, see
[TRADEMARK.md](./TRADEMARK.md).
