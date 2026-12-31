# Changelog

All notable changes to Shiji are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-31

### Added

- First release of 时迹 / Shiji, a local foreground app-time panel for DeepSeek Harness.
- Left-sidebar entry and main panel registered through official `sidebar.panellist` and `main` slots.
- 24-hour time ribbon, right-now card, followed apps with seven-day sparklines, app ranking with filters, and 7 / 14 / 30-day rhythm chart.
- App picker and settings dialogs: automatic recording, 1 / 2 / 5 / 10-minute idle stop, CSV export, confirmed clear-all, focus trap, Escape handling, focus restoration.
- One source of truth for paused, idle, starting, stalled, offline, error and recording states; stalled/offline states stop claiming to record and hide the live streak. Restarting the sampler drops the previous worker's observation.
- Persistent in-dialog and page-level action errors, expandable raw sampler diagnostics, and a modal focus trap that survives disabled or removed controls.
- Windows sampler (persistent built-in PowerShell + `GetForegroundWindow` / `GetLastInputInfo`) and macOS sampler (persistent built-in JXA + `NSWorkspace`, CoreGraphics idle with `ioreg` fallback).
- Local atomic ledger under `$DSH_HOME/shiji/usage.json`, 180-day retention, corrupt-file preservation, midnight splitting, sleep-gap guard, sample coalescing, automatic sampler retry.
- Authenticated local routes `/api/dsh-shiji/state`, `/api/dsh-shiji/action`, `/api/dsh-shiji/export.csv`.
- Agent tools `shiji_report` and `shiji_manage` sharing the panel's engine operations.
- Chinese and English UI and plugin metadata, theme-token-only styling, original icon and text-free feature illustration.
- Marketplace screenshots rendered from the real panel in an isolated DSH 0.4.0-rc.2 Web instance (light theme, synthetic demo data, labelled in the READMEs).
- 14/30-day charts scroll horizontally with at least 24px-wide targets and edge padding; the modal root no longer shows a focus outline when it receives initial focus.
- Marketplace documents: localized detail docs, feature illustration, README files, privacy statement, MIT license, listing YAML, CI and release workflows, verification script and real-Host integration tests.

### Verified

- DSH `0.3.0-rc.3` on Windows 11: installed into the desktop profile and exercised.
- Interface contract checked against published `0.4.0-rc.2` packages; 0.4 RC range declared from `0.4.0-rc.1`.
- Isolated DSH `0.4.0-rc.2` Web profile: installed, authenticated, opened the real panel in empty and seeded states, switched 7/14/30-day ranges and past dates, opened both dialogs, and verified an idle-threshold write; macOS and the locked Windows Desktop pixel review remain pending.
- 32 automated tests pass, including stale/offline state, focus-trap, persistent-error, responsive-context and restart-reset regressions.
