# 时迹 · Shiji

**把注意力，放回时间里。**

时迹是 DeepSeek Harness（DSH）的左侧栏插件：它在后台记录你每天在各应用上的真实停留时长，并用一条 24 小时时间带、关注应用卡片和每日节奏，把「时间去了哪里」讲清楚。

![时迹界面示意插画](docs/preview.svg)

## 主要能力

- **今日 / 当天总览**：使用时长、应用数量、最常用应用，以及可逐段悬停查看的 24 小时「时间带」。
- **此刻**：显示当前前台应用与连续使用时长，可一键关注、暂停或继续记录。
- **关注的应用**：固定展示你最在意的软件，并带上近 7 天迷你柱状图。
- **应用时长**：按使用时长排序，支持「全部 / 已关注」筛选；点击星标即可关注或取消关注。
- **使用节奏**：7 / 14 / 30 天趋势，点击任意柱子跳到当天；日期可向前回看。
- **本地设置**：自动记录开关、1 / 2 / 5 / 10 分钟空闲停表阈值、CSV 导出、二次确认清空记录。
- **自适应界面**：所有颜色来自 Harness 的实时主题 token，自动适配明暗主题、字体与强调色；窄面板自动改为单列。
- **双语**：简体中文与 English。
- **零运行时依赖**：没有第三方 npm 运行依赖、没有安装脚本、没有原生编译步骤、没有联网请求。

## 快速开始

安装后，在 DSH 左侧栏的「更多」里找到 **时迹**。当前 0.3 的侧栏直接入口默认只显示前几个，打开「更多」后点击该行右侧的图钉，即可把时迹固定到左侧栏；0.4 默认直接显示所有已注册面板。

```sh
# npm 正式发布后
dsh plugin --profile <你的 profile> add @jiayuanzhang-space/dsh-shiji

# 或者直接从 GitHub 安装
dsh plugin --profile <你的 profile> add github:JiaYuanZhang-space/dsh-shiji
```

本地开发目录可以在 DSH 的 **插件 → 添加插件** 里选择，或交给 `plugin_manager` 的 `install_bundle`。当前工作区内的包已安装到本机 desktop profile 并立即生效。

### 第一次使用

1. 切到任意软件几秒，再回到时迹；「此刻」和「应用时长」就会出现它。
2. 在「关注的应用」里点 **管理应用**，或在任意应用行点星标，固定你最在意的软件。
3. 不需要记录时，点 **此刻** 卡片里的「暂停记录」，或在设置里关闭「自动记录」。
4. 在设置里可把空闲停表改为 1 / 2 / 5 / 10 分钟，也可导出 CSV 备份。

## 界面示意

![时迹界面示意插画：时间带、此刻与关注应用](docs/preview.svg)

上图为插件相同的无文字功能示意插画（也用于 Plugin Manager 详情页）。实际面板的底色、卡片、文字与强调色全部取自当前 Harness 主题，并跟随主题切换；不会写死深色或浅色。

## 实机渲染

以下截图来自**隔离的 DSH 0.4.0-rc.2 Web 兼容测试实例**（浅色主题）。为检查有数据的状态，实例内使用了合成演示数据，不是你的真实使用记录；截图由已安装的插件实际渲染后截取，不是示意图。当前 0.3 Desktop 窗口的视觉验收仍待桌面解锁后确认。

![时迹总览：今日时间带、关注应用与节奏](docs/screenshots/01-overview.png)

![回看过去某一天与 30 天节奏](docs/screenshots/02-past-day.png)

![关注应用管理弹窗](docs/screenshots/03-app-picker.png)

![时迹设置弹窗](docs/screenshots/04-settings.png)

## 它怎样计时

- 每 **5 秒** 读取一次当前前台应用（应用显示名、可执行文件或 bundle 标识），只在**应用切换**或跨天时切分区间；相同应用的相邻采样会合并。
- **空闲停表**：超过所选阈值没有键鼠输入，就不计入使用时长；重新有输入后自动恢复。默认 2 分钟。
- **休眠与卡顿**：超过正常采样间隔的空档不会补记成使用时长。
- **跨午夜**：一次采样区间跨过本地 0 点时，会按两天分别入账。
- **采样粒度**：切换应用时最多有一个采样间隔（约 5 秒）的归属误差，适合个人回顾，不是取证级计时。
- **只管应用**：不区分同一应用里的网站、文档或项目；不读取窗口标题、网址、截图、剪贴板或键盘输入。
- **只在本机**：数据写入 `$DSH_HOME/shiji/usage.json`（默认 `~/.arcuchi/shiji/usage.json`），保留最近 180 天。关闭插件或退出 DSH 后采样停止；DSH 未运行期间不计时。

## 数据、安全与隐私

- 只保存：应用显示名、应用标识（Windows 可执行文件路径或 macOS bundle id）、平台、当天累计毫秒、当天区间，以及最近出现过的应用。
- 不采集：窗口标题、网页地址、文件内容、截图、键鼠内容、账号、定位。
- **无网络代码**：插件不发起任何外部请求，不上传、不遥测。Host 只通过公开的 `ctx.connection.fetch.register` 在 DSH 的登录态 `/api` 通道注册路由；界面用同源 `fetch('/api/dsh-shiji/...')` 调用这些路由。
- 界面每次只展示已安装插件自己的状态；不读取其他插件的 DOM 或样式，不替换应用根节点。
- 重置或损坏的旧数据文件会先保留为 `usage.json.corrupt-<时间戳>.bak`，再重新开始记录。
- 删除记录：设置 → 清空全部记录（需二次确认；保留关注列表和设置），或直接删除上述数据文件。
- 更完整说明见 [PRIVACY.md](PRIVACY.md)。

## 平台支持

| 平台 | 实现 | 状态 |
| --- | --- | --- |
| Windows 10 / 11 | 系统自带的 Windows PowerShell 5.1 常驻进程；`GetForegroundWindow` + `GetLastInputInfo` | 已在 DSH Desktop `0.3.0-rc.3` 实机验证（Windows 11） |
| macOS 11+ | 系统自带的 `/usr/bin/osascript -l JavaScript`；`NSWorkspace.frontmostApplication`，空闲时间优先取 CoreGraphics，失败时回退 `ioreg` | 代码、解析单测与 macOS CI 冒烟已准备；开发机为 Windows，发布前以 CI 或真机结果为准 |

没有原生插件、驱动、管理员权限或第三方安装。macOS 需要已登录的图形会话；如果企业策略限制了自动化，前台应用识别可能受影响，面板会显示采样错误并自动重试。

### DSH 版本兼容

```json
{ "engines": { "dsh": "^0.3.0-rc.3 || ^0.4.0-rc.1" } }
```

- 当前运行 `0.3.0-rc.3` 已安装并实测。
- 已按 `0.4.0-rc.2` 发布包的 Client slot、主题 token、Host `connection.fetch.register` 与工具注册契约核对，并在隔离的 0.4.0-rc.2 Web profile 中实装打开面板、切换范围/日期、打开弹窗及验证一次设置写入；0.4 系列 RC 从 `0.4.0-rc.1` 起放行（`rc.1` 未单独运行）。
- 未验证的 `0.5+` 不会凭猜测放宽；等 DSH 发布后跑兼容性检查，再更新 `engines.dsh`。
- 插件只使用公开的 `sidebar.panellist`、`main`、`locale`、Host 侧 `connection.fetch.register`、`tools` 和客户端 slot 注入，不导入 Harness 的私有 Client 包。Client 不调用 `connection.fetch`，而是对同源路由发普通 `fetch`。
- 0.4.0-rc.2 的逐项接口核对见 [docs/COMPATIBILITY-0.4.md](docs/COMPATIBILITY-0.4.md)。

## 给 Agent 的工具

时迹把 UI 的同一套操作暴露为两个工具，供你在对话里直接询问或调整：

| 工具 | 作用 |
| --- | --- |
| `shiji_report` | 按日期读取使用时长、应用排行、关注列表和历史（默认 7 天，可选 14 / 30 天） |
| `shiji_manage` | 关注/取消关注应用、暂停/继续记录、修改空闲停表阈值 |

清空记录、导出 CSV 等破坏性或文件输出操作只留在设置面板里，由用户确认。

## 开发与测试

仓库根目录就是插件目录 `plugins/dsh-shiji`。

```sh
npm ci
npm test              # 引擎、Host 路由/工具、真实 Host 面的客户端交互、静态约束
npm run verify        # 市场与包元数据校验
npm run smoke:watcher # 启动当前系统的真实前台采样器并读取两条样本
```

本机验证范围：

- 引擎单测：前台采样累计、暂停/继续、空闲停表、休眠空档、跨午夜、持久化、损坏文件备份、关注上限、清单导出、采样器重试。
- Host：`/state`、`/action`、`/export.csv` 和两个工具直接走同一个引擎，含参数校验与错误码。
- Client：使用 jsdom + React 实际渲染完整面板，连接真实 Host surface，覆盖关注/取消关注、弹窗焦点圈与 Escape、暂停、空闲阈值、二次确认清空及焦点归还、日期切换、7/14/30 天切换、断网重试与离线降级、采样停滞状态、持续错误提示、英文界面和主题 token 静态检查。这里的 `fetch` 是同源桩，直接调用真实 Host surface，**不经过 Desktop 登录态的 HTTP 信任层**。
- Windows 实际 `createSystemSampler()` 冒烟：持续输出合法的采样 JSON；验证时系统停在锁屏，因此 `key` 为 `null`、`idleMs` 很大，插件正确不把它记成应用。
- **隔离 0.4 Web 实装验证**：在全新的 `DSH_HOME` 中安装 `@deepseek-ai/dsh@0.4.0-rc.2` 与本地 link 插件，另开 `127.0.0.1:8799` Web 实例并用一次性登录链接进入；实际打开时迹，检查了空态、合成数据总览、应用管理、设置、7/14/30 天与过去日期切换，并据此修复了弹窗焦点外框和 14/30 天边缘标签裁切。详见 [docs/COMPATIBILITY-0.4.md](docs/COMPATIBILITY-0.4.md)。
- **尚未在本机完成的**：macOS 真机运行；以及系统停在 Windows 锁屏、CUA 前台访问被拒绝期间，当前 0.3 Desktop profile 中已安装窗口的像素级验收。实时 Host 中已确认 `shiji` 槽位为 active、后台采样子进程已启动；解锁后仍建议在 Desktop 窗口亲眼确认一次。正式发布前请让 macOS CI 冒烟通过，再宣传已支持 macOS。

更完整的设计与兼容说明见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 发布到插件市场

本仓库已备好：

- `dsh.bundle` / `dsh.client` 清单与 `cordis.patch.yml`
- 中英双语 `locale/*.json`、原创 `icon.svg`、双份单图 `docs/DETAIL*.md`（同一张无文字 `docs/preview.svg`）
- 4 张从隔离 DSH 0.4 Web 实例截取的具体界面截图（`screenshots.json` 与 `docs/screenshots/`；README 已标明合成演示数据）
- `README.md` / `README.en.md`、`LICENSE`、`PRIVACY.md`、`CHANGELOG.md`
- 可复制的收录条目 `market/JiaYuanZhang-space__dsh-shiji.yml`
- `.github/workflows/ci.yml`（Windows + macOS）与 npm 发布说明

发布顺序与命令见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。`npm run verify` 会检查清单、语言资源、详情图、图标、截图尺寸与兼容范围。

## 许可

[MIT](LICENSE) © 2026 JiaYuanZhang-space
