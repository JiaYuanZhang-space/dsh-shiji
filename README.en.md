# Shiji · App time

**Know where your attention goes.**

Shiji is a left-sidebar plugin for DeepSeek Harness (DSH). It records how long you actually spend in each app, then turns that into a calm overview: a 24-hour time ribbon, followed-app cards, and a daily rhythm chart.

![Shiji interface illustration](docs/preview.svg)

## What it does

- **Overview for today or any selected day**: total time, app count, top app, and an interactive 24-hour time ribbon.
- **Right now**: the current foreground app and current streak, with one-click follow, pause, and resume.
- **Followed apps**: pin the apps you care about with a seven-day sparkline on each card.
- **App time**: sorted by duration, filterable by followed/all; tap the star on any row to follow or unfollow.
- **Daily rhythm**: 7 / 14 / 30-day totals. Select a bar to open that day.
- **Local settings**: automatic recording, a 1 / 2 / 5 / 10-minute idle-stop threshold, CSV export, and a two-step clear-records flow.
- **Theme adaptive**: every colour comes from live Harness theme tokens, including custom themes and the host font; the layout switches to one column in narrow panels.
- **English and Simplified Chinese**.
- **Zero runtime dependencies**: no third-party npm runtime packages, no install scripts, no native compilation, no network requests.

## Get started

After installation, open **Shiji** from **More** in the DSH left sidebar. On 0.3 only the first few direct panel rows are shown by default; use the pin icon on Shiji's row to keep it in the sidebar. On 0.4 every registered panel is shown directly by default.

```sh
# once published to npm
dsh plugin --profile <your-profile> add @jiayuanzhang-space/dsh-shiji

# or straight from GitHub
dsh plugin --profile <your-profile> add github:JiaYuanZhang-space/dsh-shiji
```

For local development, add the directory through **Plugins → Add plugin** or `plugin_manager.install_bundle`. The checkout in this workspace is already linked into the local desktop profile.

### First run

1. Switch to any app for a few seconds, then return to Shiji. It appears under **Right now** and **App time**.
2. Open **Manage apps** under **Followed apps**, or tap the star beside any app row.
3. Press **Pause recording** on the Right-now card, or turn off **Automatic recording** in settings.
4. Change the idle threshold in settings if 2 minutes is not right for you; export a CSV any time.

## Interface illustration

![Shiji interface illustration: the time ribbon, right-now card, and followed apps](docs/preview.svg)

This text-free illustration also serves as the plugin detail feature image. The actual panel takes its background, cards, text, brand accent, and font from the live Harness theme and follows theme changes, so it never hard-codes dark or light.

## Rendered interface

These screenshots come from an **isolated DSH 0.4.0-rc.2 Web compatibility instance** in the light theme. The instance used synthetic demo data to exercise populated states; it is not your real usage history. They were captured from the installed plugin as actually rendered, not from a mockup. Pixel-level review of the current 0.3 Desktop window still needs the desktop to be unlocked.

![Shiji overview: today's ribbon, followed apps and rhythm](docs/screenshots/01-overview.png)

![Reviewing a past day with a 30-day rhythm](docs/screenshots/02-past-day.png)

![Followed-app manager dialog](docs/screenshots/03-app-picker.png)

![Shiji settings dialog](docs/screenshots/04-settings.png)

## How time is counted

- Every **five seconds** Shiji reads the foreground app's display name and executable or bundle identifier. Adjacent samples of the same app merge into one interval.
- **Idle stop**: after the chosen time without mouse or keyboard input, time stops counting. It restarts on fresh input. The default is two minutes.
- **Sleep and stalls**: a gap longer than a normal sampling interval is never back-filled as usage.
- **Midnight**: an interval crossing local midnight is split across both days.
- **Granularity**: an app switch can be attributed with up to one sampling interval (about five seconds) of error. This is a personal review tool, not forensic accounting.
- **App level only**: it does not distinguish websites, documents, or projects inside one app. It never reads window titles, URLs, screenshots, clipboard content, or keyboard input.
- **Local only**: data lives at `$DSH_HOME/shiji/usage.json` (default `~/.arcuchi/shiji/usage.json`) and is kept for 180 days. Sampling stops when the plugin is disabled or DSH quits; time while DSH is not running is not counted.

## Data, security and privacy

- Stored: app display name, app identifier (Windows executable path or macOS bundle id), platform, daily totals in milliseconds, intervals for the day, and recently seen apps.
- Never collected: window titles, web addresses, file content, screenshots, keystrokes, accounts, or location.
- **No network code.** The plugin makes no outbound requests and has no telemetry. The Host registers routes on DSH's authenticated `/api` channel through the public `ctx.connection.fetch.register`; the panel calls those same-origin `/api/dsh-shiji/...` routes with ordinary `fetch`.
- The UI does not read another plugin's DOM or CSS and does not replace the app root.
- An unreadable data file is preserved as `usage.json.corrupt-<timestamp>.bak` before recording starts fresh.
- Delete data from Settings → Clear all records (confirmed; watch list and settings stay), or remove the data file directly.
- Full statement: [PRIVACY.md](PRIVACY.md).

## Platform support

| Platform | Implementation | Status |
| --- | --- | --- |
| Windows 10 / 11 | Persistent built-in Windows PowerShell 5.1 child process; `GetForegroundWindow` + `GetLastInputInfo` | Verified on Windows 11 with DSH Desktop `0.3.0-rc.3` |
| macOS 11+ | Built-in `/usr/bin/osascript -l JavaScript`; `NSWorkspace.frontmostApplication`; idle time prefers CoreGraphics and falls back to `ioreg` | Implementation, parser tests, and a macOS CI smoke job are included; the development machine is Windows, so confirm with the first macOS CI run or a Mac before release |

No native addon, driver, admin rights, or third-party installation is required. macOS needs a logged-in graphical session. If an enterprise policy blocks automation, foreground detection may be affected; the panel shows the sampling error and retries automatically.

### DSH compatibility

```json
{ "engines": { "dsh": "^0.3.0-rc.3 || ^0.4.0-rc.1" } }
```

- Installed and tested on the running `0.3.0-rc.3`.
- Checked against the `0.4.0-rc.2` published packages for Client slots, theme tokens, Host `connection.fetch.register`, and tool registration, then installed and opened in an isolated 0.4.0-rc.2 Web profile to switch ranges/dates, open dialogs, and verify one settings write. The 0.4 RC line is allowed from `0.4.0-rc.1` (`rc.1` itself was not run).
- Unverified `0.5+` is intentionally not opened by guesswork. Re-run the compatibility check after a DSH release and update `engines.dsh`.
- Only public extension points are used: `sidebar.panellist`, `main`, `locale`, Host-side `connection.fetch.register`, `tools`, and Client slot injection. No private Harness Client package is imported. The Client does not call `connection.fetch`; it uses ordinary same-origin `fetch`.
- See [docs/COMPATIBILITY-0.4.md](docs/COMPATIBILITY-0.4.md) for the item-by-item 0.4.0-rc.2 interface check.

## Agent tools

The same operations shown in the panel are available to the agent:

| Tool | Purpose |
| --- | --- |
| `shiji_report` | Read total time, app ranking, followed apps, and history for a date (7 days by default; 14 or 30 available) |
| `shiji_manage` | Follow/unfollow an app, pause/resume recording, or change the idle threshold |

Destructive or file-output actions (clearing records, CSV export) remain in the settings panel for the user to confirm.

## Development and verification

The plugin directory is `plugins/dsh-shiji`.

```sh
npm ci
npm test              # engine, Host routes/tools, real Host + Client integration, static constraints
npm run verify        # marketplace and package metadata checks
npm run smoke:watcher # spawn the real platform sampler and read two samples
```

What is verified on this machine:

- Engine: foreground accumulation, pause/resume, idle stop, sleep gap, midnight split, persistence, corrupt-file preservation, watch-list limit, CSV safety, sampler retry.
- Host: `/state`, `/action`, `/export.csv`, and both tools operate on the same engine, including validation and structured errors.
- Client: jsdom + React render the complete panel against a real Host surface, covering follow/unfollow, modal focus trapping and Escape, pause, idle threshold, confirmed clear with focus restoration, date navigation, 7/14/30-day change, disconnected retry and offline degradation, a stalled sampler state, persistent action errors, English locale, and a static theme-token check. That test `fetch` is a same-origin stub calling the real Host surface; it does **not** exercise the Desktop login/trust HTTP layer.
- Windows `createSystemSampler()` smoke keeps producing valid JSON samples; the desktop was locked during verification, so they correctly had `key: null` and a large `idleMs` and were not recorded as app usage.
- **Isolated 0.4 Web run**: in a fresh `DSH_HOME`, `@deepseek-ai/dsh@0.4.0-rc.2` was installed with this local link plugin, booted on a separate `127.0.0.1:8799` Web instance, and opened with its one-time login link. The actual Shiji panel was checked in empty and synthetic-data states, including app management, settings, 7/14/30-day ranges and selecting a past day. That run exposed and fixed a modal focus outline and clipped 14/30-day edge labels. See [docs/COMPATIBILITY-0.4.md](docs/COMPATIBILITY-0.4.md).
- **Not yet done on this machine**: a real macOS run; and a pixel-level review of the current 0.3 Desktop window while Windows is on the lock screen and CUA foreground access is refused. The live Host shows the `shiji` slot as active and the background sampler child running; after unlocking, one visual check in the Desktop window is still recommended. Get the macOS CI smoke green before advertising macOS as verified.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the architecture and compatibility notes.

## Marketplace readiness

This package already contains the manifest (`dsh.bundle` + `dsh.client`), `cordis.patch.yml`, bilingual `locale/*.json`, an original `icon.svg`, one-image detail documents (`docs/DETAIL*.md` using `docs/preview.svg`), four screenshots captured from the isolated DSH 0.4 Web instance (`screenshots.json` and `docs/screenshots/`; the README labels the synthetic demo data), README files, MIT license, privacy statement, changelog, a copy-ready listing entry `market/JiaYuanZhang-space__dsh-shiji.yml`, and CI for Windows and macOS.

See [docs/PUBLISHING.md](docs/PUBLISHING.md) for the release order and commands. `npm run verify` checks the manifest, locale files, feature image, icon, screenshot dimensions, and compatibility range.

## License

[MIT](LICENSE) © 2026 JiaYuanZhang-space
