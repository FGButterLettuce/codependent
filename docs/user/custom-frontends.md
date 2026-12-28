# Custom frontends on desktop

Try an agent’s UI changes in your everyday Codependent window, or use your own build. Switching frontends reloads the window. Your servers and running agents keep working, and the desktop app keeps its connections and preferences. Save any unsent work first.

> **Only use code you trust.** A custom frontend runs with your desktop permissions. It can read conversations, access connected environments and run commands. That includes changes made later by agents and other contributors. Use custom frontends at your own risk.

## Watch your agent’s edits live

If your agent is editing Codependent on the same machine as your desktop app, paste this into its thread.

```text
I want to see your UI edits live in my running Codependent desktop app.
Reuse the Vite server for the worktree you're editing, or start one
with `vp run dev:web` from that worktree's root. Don't start a backend.
Send me the exact Local URL as soon as Vite is ready, and keep Vite
running while you work.
```

**If you’re an agent following this guide**, send the URL with instructions to open **View → Use Custom Frontend…** in the desktop app, paste the URL, and choose **Trust and Use** if the user trusts the checkout. For [Tailscale or LAN](#connect-over-tailscale-or-a-lan), also send the fingerprint when it appears in the server terminal so the user can compare it before confirming.

## Choose a frontend

Open **View → Use Custom Frontend…** in the desktop app. On Windows and Linux, tap **Alt** to show the menu. Paste a development server URL or a build folder path, then choose **Trust and Use**. Codependent remembers this choice on this device.

- **Live edits** — In a compatible Codependent checkout, run `vp run dev:web` and paste the **Local** URL. React and CSS changes usually appear without a page reload. Changes outside a component can reload the whole window.
- **Built files** — Paste the full path to the folder containing `index.html`, such as `~/projects/codependent/apps/web/dist`, or choose **Browse…**. Codependent watches the folder and reloads when the build changes.

Use a checkout compatible with your desktop app and servers. The URL option requires Codependent’s Vite plugin. For other build tools, use a build folder.

## Connect over Tailscale or a LAN

On the other machine, run `vp run dev:web --share` for Tailscale and use the HTTPS address of the shared web server. For a trusted LAN, run `vp dev --host <LAN-IP>` from `apps/web` and use the **Network** address. Only expose a development server to people you trust. Prefer HTTPS or Tailscale. Plain HTTP leaves source code and hot reload traffic visible to the network.

Paste the server’s root URL, without a path, pairing code or query string. Compare the fingerprint shown by Codependent with the one printed in the development server’s terminal. Cancel if they differ. A new identity at a saved address needs your approval again.

## Switch back or recover

**View → Restore Bundled Frontend** clears your saved choice. The desktop app owns this menu, so you can use it even if the custom page is blank or stuck.

If the current build disappears, the window reloads when `index.html` returns. You can also choose **Try again** after fixing a failed load. Both the load error page and the app’s crash screen offer **Use bundled frontend** to switch back.

If the development server stops, the window keeps the last page it loaded. Codependent reloads it when the same checkout's server is back. Restarting Vite therefore doesn't drop you back to the bundled frontend. If the saved source is missing or its identity changes at startup, the app also opens with the bundled frontend. The **View** menu still shows the saved source. Once it’s available, reopen **Use Custom Frontend…** and confirm the prefilled value, or restart Codependent.
