# 时迹隐私说明 / Shiji privacy statement

## 中文

时迹只做一件事：在本机统计你今天在各个应用上的停留时间。

### 保存什么

- 应用显示名（例如 `Zed`、`微信`）
- 应用标识：Windows 上为可执行文件路径的小写标识，macOS 上为 bundle identifier（取不到时用应用名）
- 平台（`win32` / `darwin`）
- 每日各应用的使用毫秒数与合并后的时间段
- 最近出现过的应用及其最后出现时间
- 你的关注列表、暂停状态与空闲停表阈值
- 数据格式版本

### 不保存、不读取什么

- 不读取窗口标题、网页地址、文档名、文件内容
- 不截屏、不录屏、不读取剪贴板
- 不记录键鼠内容；Windows 只用 `GetLastInputInfo` 读取「距上次输入多少毫秒」，macOS 只用系统空闲时间 API
- 不读取账号、通讯录、位置或其他插件的数据
- 插件没有第三方运行依赖，没有遥测，也不发起任何网络请求

### 数据在哪里

所有数据在一个 JSON 文件中：

`$DSH_HOME/shiji/usage.json`（默认 `~/.arcuchi/shiji/usage.json`）

应用与 DSH 使用同一个操作系统账号权限，因此能读取该文件的人也能读取它。时迹不加密这个文件。

### 保留与删除

- 自动保留最近 180 天的日记录；更早的日记录在下一次载入时移除。
- 设置 → 清空全部记录：删除所有日期的使用记录，保留关注列表与设置，需二次确认。
- 直接删除 `usage.json` 也会清除全部历史。
- 载入到损坏或格式不兼容的文件时，会将它另存为 `usage.json.corrupt-<时间戳>.bak`，再以空记录启动。
- 停用插件或退出 DSH 后停止采样。DSH 未运行时不会记录时间。

### 网络与权限

- 面板使用的 `/api/dsh-shiji/*` 路由通过 DSH 的 `ctx.connection.fetch.register` 注册，受 DSH 的登录态保护；界面用同源 `fetch` 调用，插件没有额外监听端口。
- Windows：使用系统自带的 Windows PowerShell 5.1 常驻进程和 `user32.dll` 的 `GetForegroundWindow`、`GetLastInputInfo`；不需要管理员权限。
- macOS：使用系统自带的 `/usr/bin/osascript`（JXA）读取 `NSWorkspace.frontmostApplication`；空闲时间优先使用 CoreGraphics，失败时回退 `ioreg` 命令。不需要第三方安装。系统或企业策略对自动化/录屏/辅助功能的限制可能影响采样，届时面板会显示采样错误。
- 导出 CSV 只在你点击时由本机生成并通过浏览器下载，不会上传到任何服务器。

## English

Shiji does one thing: it measures, locally, how long you spend in each app today.

### Stored

- App display name (for example `Zed` or `WeChat`)
- App identifier: a lowercase executable-path identity on Windows, or the bundle identifier on macOS (falling back to app name)
- Platform (`win32` / `darwin`)
- Per-app daily totals in milliseconds and merged time intervals
- Recently seen apps and when they were last seen
- Your watch list, paused state, and idle-stop threshold
- Schema version

### Never read or stored

- Window titles, web addresses, document names, or file contents
- Screenshots, screen recordings, or clipboard contents
- Keystroke or mouse content. Windows only reads "milliseconds since last input" via `GetLastInputInfo`; macOS only asks the system for idle time.
- Accounts, contacts, location, or another plugin's data
- No third-party runtime dependencies, no telemetry, and no outbound network requests

### Location

Everything is in one JSON file at `$DSH_HOME/shiji/usage.json` (default `~/.arcuchi/shiji/usage.json`), readable by anyone who can read files as your OS account. Shiji does not encrypt it.

### Retention and deletion

- Daily records are retained for 180 days; older days are removed at load.
- Settings → Clear all records deletes usage for every date, keeps the watch list and settings, and requires confirmation.
- Deleting `usage.json` also removes all history.
- A corrupt or incompatible file is preserved as `usage.json.corrupt-<timestamp>.bak` before recording starts fresh.
- Sampling stops when the plugin is disabled or DSH quits. Time while DSH is not running is not counted.

### Network and permissions

- The panel's `/api/dsh-shiji/*` routes are registered through DSH's `ctx.connection.fetch.register` and inherit DSH's login protection; the UI calls them with same-origin `fetch`. No extra port is opened.
- Windows uses the built-in Windows PowerShell 5.1 child process and `user32.dll` (`GetForegroundWindow`, `GetLastInputInfo`). No administrator rights are needed.
- macOS uses built-in `/usr/bin/osascript` (JXA) to read `NSWorkspace.frontmostApplication`; idle time prefers CoreGraphics and falls back to `ioreg`. No third-party install is needed. System or enterprise automation/screen-recording/accessibility policies may affect sampling; the panel will show a sampling error if that happens.
- CSV export is generated locally on click and downloaded by the browser. Nothing is uploaded.
