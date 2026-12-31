# DSH 0.4.0-rc.2 接口核对记录

核对日期：2026-12-31。先下载 npm 上已发布的 `@deepseek-ai/*@0.4.0-rc.2` 包读取源码/类型；随后又在同机全新 `DSH_HOME` 中实际安装并运行了 `@deepseek-ai/dsh@0.4.0-rc.2` Web profile。用户当前日常使用的 profile 仍是 `0.3.0-rc.3`。

| 接口 | 0.4.0-rc.2 核对结果 |
| --- | --- |
| `sidebar.panellist` | `@deepseek-ai/dsh-client-ui-sidebar` 仍以 root 作用域 list 注册。README 明确要求插件给 icon 组件传 `id`、`order`、locale-aware `label`；同一 `id` 寻址 layout 的 `main` keyed slot。 |
| `sidebar.panellist` 可见性 | 0.4 的 `createPanelPins()` 已简化为仅记录 unpinned id，初始为空；默认所有已注册面板直接显示，用户手动取消固定才进入 More。0.3 的 5 个直接入口上限在 0.4 已被移除。 |
| `slots.register` / `slots.inject` | `@deepseek-ai/dsh-client-ui-slots` 的类型仍有 `register`、`registerFactory`；`ctx.slots.inject(key, callback)` 由 `@deepseek-ai/dsh-client-ui-renderer` 的 Client registry 注册（0.4.0-rc.2 仍有该方法和相同签名）。 |
| `ctx.locale.register(ns, dicts)` | `@deepseek-ai/dsh-client-locale` 同时保留 `register(ns, {zh, en, ...})` 与 `register(ns, locale, dict)` 重载；`bind(ns)`、`subscribe` 仍存在。 |
| `ctx.connection.fetch.register(route)` | `@deepseek-ai/dsh-client-connection` 的 `HostConnectionFetch.register(route: ConnectionFetchRoute): () => Promise<void>` 未变；route 的 `path/methods/requestBody/fetch` 字段与 0.3 相同。精确 route 仍经过物理层 trust/authentication 检查。 |
| `ctx.tools.register(tool)` | `@deepseek-ai/dsh-tools` 仍为 `register(tool: ToolDefinition): () => void`；参数、output.render 与 execute 的用法与现有 Host 表面一致。 |
| 主题 token | `@deepseek-ai/dsh-client-ui-theme` 0.4.0-rc.2 中以下全部仍存在：`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1`、`--dsw-alias-bg-layer-2`、`--dsw-alias-bg-overlay`、`--dsw-alias-border-l1`、`--dsw-alias-border-l2`、`--dsw-alias-brand-primary`、`--dsw-alias-label-primary`、`--dsw-alias-label-secondary`、`--dsw-alias-state-success-primary`、`--dsw-alias-state-warn-primary`、`--dsw-alias-state-error-primary`、`--dsw-alias-state-idle-primary`、`--dsw-font-family`。 |

据此 `engines.dsh` 声明为 `^0.3.0-rc.3 || ^0.4.0-rc.1`（0.4 RC 线从 `0.4.0-rc.1` 放行；本段核对只覆盖 `0.4.0-rc.2`）。

## 0.4 实装运行（隔离 Web profile）

- 环境：Windows + 内置 Electron Node `v24.22.3`；`DSH_HOME` 指向独立临时目录；npm 安装 `@deepseek-ai/dsh@0.4.0-rc.2` 后运行 `dsh plugin --profile web add link:D:/project/DSH_project/plugins/dsh-shiji`，再以 `dsh --profile web --no-open --host 127.0.0.1 --port 8799` 启动（与用户当前 0.3 的 63346 分离，不改当前 profile）。
- 用该隔离 Host 打印的一次性登录链接在 headless Edge 进入，侧边栏直接显示 **时迹**，点击后实际渲染完整面板。空白状态显示「今日使用 / 时间带 / 关注的应用 / 应用时长 / 使用节奏」，没有运行时错误。
- 为检查有数据的状态，只向隔离 `DSH_HOME/shiji/usage.json` 写入了 25 天的合成演示数据并重启该隔离 Host。实际打开并检查了：总览（1 小时 47 分、5 个应用）、4 张关注卡、7 天节奏、14 天与 30 天切换、点击 12 月 30 日回看过去日期、应用管理弹窗（9 个应用、4/12 关注）、设置弹窗。以上截图保存在 `docs/screenshots/`，README 已注明是合成演示数据。
- 真实交互验证了写路径：在隔离 0.4 Web 设置中点击「5 分钟」，`usage.json` 的 `idleThresholdMs` 变为 300000；再点「2 分钟」恢复 120000。说明 `/api/dsh-shiji/action` 的 POST 在 0.4 上也正常。
- 该次实际渲染暴露并修复了两个视觉问题：弹窗根自动聚焦时被通用 `:focus-visible` 画出外框；14/30 天图表的边缘日期标签被裁切（改为可横向滚动、每柱至少 24px，并留 8px 内边距后复测）。0.4 浅色主题、1440×1120 视口下复看无此前问题。

尚未在 0.4 上单独验证：深色/其他主题、完整 Agent 工具调用、macOS；这些仍应由 CI/后续真机回查覆盖。当前 0.3 Desktop profile 的像素级验收仍受 Windows 锁屏限制，不能用上述 0.4 Web 结果替代。
