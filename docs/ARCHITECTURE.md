# 时迹架构与兼容说明

## 目标与边界

时迹回答一个个人问题：**今天的时间花在了哪些应用上？** 它不追踪网站、文档、项目、键盘输入或截图，也不提供云端同步与团队监控。

产品约束：

- 只在 DSH 运行期间、且插件处于启用状态时采样。
- 只保存应用身份与时长/区间；数据仅在本机。
- 采样不应让用户时刻感知：不抢焦点、不弹系统窗口、不做常驻服务安装。
- 不增加运行时依赖与原生构建步骤。
- 外观必须属于当前 Harness：只用公开 slot 与实时主题 token。

## 数据流

```
OS 前台应用 + 系统空闲毫秒
        │  (5 秒一次，JSON line)
        ▼
platform.js ──持久子进程──► Windows PowerShell / macOS osascript JXA
        │
        ▼
ShijiEngine (engine.js)
  ├─ 前台变化：切分并合并区间
  ├─ 空闲 > 阈值：停表，不补记
  ├─ 采样间隔 >> 正常：休眠/卡顿空档，不补记
  ├─ 跨本地 0 点：拆成两天
  ├─ 关注列表 / 设置 / 最近应用
  └─ 原子写入 $DSH_HOME/shiji/usage.json（约 8 秒合并写入 + 变更即写）
        │
        ├── GET  /api/dsh-shiji/state      展示快照
        ├── POST /api/dsh-shiji/action     同一组方法
        ├── GET  /api/dsh-shiji/export.csv 本机导出
        ├── tool shiji_report              同一快照的裁剪输出
        ├── tool shiji_manage              同一组方法
        ▼
client.js（手写 ModuleLoader 工厂）
  ├─ sidebar.panellist → 原创时钟图标
  └─ main (key=shiji)  → 时迹主面板
        │  仅同源 fetch，5 秒轮询（页面隐藏时暂停轮询）
        ▼
React 18 组件 + 组件内 <style>（卸载即移除；全部颜色取主题 token）
```

### 时间记账

设采样间隔为 `I`（5000ms），本次与上次有效采样时间差为 `dt`。

- 若 `dt <= max(2.5I, I+2s)`，则把 `dt` 记到**本次**观察到的前台应用，区间为 `[t-dt, t]`。
- `dt` 更大视为休眠或进程停顿：本次不补记；下一条有效采样重新开始累计。
- 若暂停、空闲、无前台应用或当前应用无名称：清空“上一次有效采样”指针，第一条恢复采样不补记，第二条起继续。
- 同应用的相邻区间在 2 个采样间隔内自动合并。
- 跨本地 0 点的区间会拆成两段，分别写入对应日期。
- 桌面锁屏/登录界面（Windows 的 `LockApp`、`LogonUI`）不会作为应用上报；读取不到前台窗口时上报 `key:null`。
- 首次样本只用于建立基准，不回溯计时；正常可见切换的最大误差约为一个采样间隔。

### 状态快照

`buildSnapshot` 是纯函数，接收引擎状态与请求的 `date` / `rangeDays`，产生 UI 需要的派生数据：

- `summary`、`selectedDate`、`today`、`dayStart` / `dayEnd`（Host 本地 0 点边界）
- `apps`（所选日期，按时长降序，含占比与 tone）
- `watchlist`（关注应用在所选日期的时长与以该日结尾的 7 天序列）
- `timeline`（所选日期的合并区间）
- `history`（以所选日期结尾的 7 / 14 / 30 天总量）
- `catalog`（最近出现、关注、已知应用；按关注优先、最后出现时间排序）
- `status`（采样阶段、当前应用、空闲/暂停、当前连续起点、平台、告警）

客户端使用 Host 返回的 `dayStart`/`dayEnd` 将区间画到时间带上，不依赖浏览器所在时区，因此通过其他时区的浏览器访问 DSH 时时间带仍对应当天。

### 数据形状（v1）

```json
{
  "version": 1,
  "settings": { "paused": false, "idleThresholdMs": 120000 },
  "watchlist": ["win:c:/apps/zed/zed.exe"],
  "apps": { "win:c:/apps/zed/zed.exe": { "name": "Zed", "detail": "Zed.exe", "platform": "win32" } },
  "recent": { "win:c:/apps/zed/zed.exe": 1798600000000 },
  "days": {
    "2026-12-30": {
      "apps": { "win:c:/apps/zed/zed.exe": 5400000 },
      "intervals": [["win:c:/apps/zed/zed.exe", 1798600000000, 1798600600000]]
    }
  }
}
```

归一化时：

- 仅接受 `win:` / `mac:` 前缀的合法应用 key 与真实日历日期。
- 拒绝控制字符、`__proto__` 之类的对象键、非有限数字；限制单日累计长度、区间数量、名称长度。
- 只保留 180 天以内的日记录；`watchlist` 最多 12 个；最近应用最多 40 个。
- 去除不再被任何日期、关注或最近记录引用的应用元数据。
- 损坏或版本不认识的文件先重命名为 `.corrupt-<时间戳>.bak`，记录从空状态开始；这个事实通过 `status.warning = "data_reset"` 在 UI 中告知。

写入是序列化的“临时文件 + rename”原子替换；失败会将脏标记恢复并在下一次采样/退出前重试。变更（关注、暂停、阈值、清空）立即落盘并等待完成；采样状态约每 8 秒合并落盘，退出时再次刷盘。

## 采样器实现

### Windows

`watchers/windows-watcher.ps1` 是常驻 PowerShell 5.1 脚本，首次启动时 `Add-Type` 编译一个内联 C# 小类：

- `GetForegroundWindow()`、`GetWindowThreadProcessId()` 获取前台窗口所属进程。
- `Get-Process`、`FileVersionInfo.FileDescription` 得到显示名，失败时退回进程名；`MainModule.FileName` 的 basename 用作展示详情，完整路径小写化并加 `win:` 前缀作为去重 key。
- `GetLastInputInfo` 与 `Environment.TickCount` 算出自上次输入以来的毫秒数。
- 读取不到进程（例如刚退出的提权进程）或前台是 `LockApp` / `LogonUI` 时输出空 key，仍带 `idleMs`。
- 以 UTF-8 输出一行 JSON，循环间隔为 5 秒并扣除本次执行耗时。

Node 侧用 `readline` 逐行解析；`stderr` 仅保留尾部用于报告启动失败原因。Node 使用 `windowsHide: true`、`stdio: ['ignore','pipe','pipe']`，不创建控制台窗口。

### macOS

`watchers/macos-watcher.js` 通过 `/usr/bin/osascript -l JavaScript` 常驻执行：

- `NSWorkspace.sharedWorkspace.frontmostApplication` → `localizedName`、`bundleIdentifier`、`executableURL.lastPathComponent`。
- key 为 `mac:` + 小写 bundle id；无 bundle id 时退回 `mac:name:` + 小写名称。
- 空闲毫秒优先从 `CGEventSourceSecondsSinceLastEventType(0, 0xFFFFFFFF)` 获取；若桥接调用不可用，回退 `ioreg -c IOHIDSystem` 读取 `HIDIdleTime`（纳秒）。
- 与 Windows 相同：每 5 秒输出一行 JSON，仅含应用身份、显示名与空闲时间。

macOS 守护进程由 Node 直接 `spawn('/usr/bin/osascript', [...])`，不经过 shell 拼接，不写临时脚本，不调用 `System Events`，因此不主动申请辅助功能权限。它需要已登录的图形会话；无显示器或未登录用户时可能只得到空 key。

### 故障恢复

- 子进程 `error` 或非正常退出 → `onError(message)`。
- 引擎置 `status.phase='error'`，用 2s、4s、8s、16s、30s 封顶的退避自动重启；手动 `watcher.restart` 动作会清零退避立即重启。
- 任一有效样本会清除错误并回到 `running`。
- UI 同时提供错误提示条、重试按钮与“此刻”卡内重试入口。
- 插件卸载/停用/进程退出时清理计时器并停止子进程；`ctx.effect` 的清理函数会等待最终刷盘。

## DSH 集成面

### Host

```js
export const inject = ['connection', 'tools']
```

- `ctx.connection.fetch.register({ path, methods, requestBody, fetch })` 注册 3 条 `/api/dsh-shiji/*` 路由；自动走 DSH 登录态。
- `ctx.tools.register(...)` 注册 `shiji_report` 与 `shiji_manage`。
- 没有公开 HTTP 端口、没有 `eval`、没有动态代码、没有网络调用。
- `createHostSurface(engine)` 是纯工厂，测试与运行时使用同一组路由/工具定义。

### Client

- `dsh.client`：`platform: web`，`immediately: true`，只 inject `@deepseek-ai/dsh-client-ui-slots` 与 `@deepseek-ai/dsh-client-locale`。这两个只是激活顺序声明，不导入它们的源码或私有包。
- `client.js` 是 `window.__ModuleLoader__.load({ id, factory(require) })` 工厂，仅 `require('react')`。
- `apply(ctx)`：
  - `ctx.effect(() => ctx.locale.register('shiji', { zh, en }))`
  - `ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name:'sidebar.panellist', id:'shiji', order:28, label:() => t('nav'), locale:'shiji' }, SidebarIcon))`
  - `ctx.slots.inject('main', () => ctx.slots.register({ name:'main', key:'shiji', locale:'shiji', inject: () => ({ t, localeService: ctx.locale }) }, ShijiPanel))`
- 样式全部在组件内返回的 `<style>` 中，类名统一 `sj-` 前缀，无全局样式、无对其他插件 DOM 的查询。
- 颜色全部派生自 live token：`--dsw-alias-bg-base`、`bg-layer-1/2`、`bg-overlay`、`border-l1/2`、`brand-primary`、`label-primary/secondary`、`state-success/warn/error/idle-primary`、`--dsw-font-family`。没有十六进制或 rgb 字面色。主题切换无需重新加载。
- 弹窗内联在面板根节点外、`position:fixed` 覆盖层：记录焦点、Tab 循环、Escape 关闭、点击遮罩关闭、关闭后恢复焦点；背景内容使用 `inert`。
- 无 Portal / ReactDOM 依赖。

### 兼容性范围

`engines.dsh = "^0.3.0-rc.3 || ^0.4.0-rc.1"`。

为什么不是 `>=0.3.0`：

- SemVer 的预发布规则会让 `>=0.3.0` 拒绝 `0.3.0-rc.3` 本身；必须显式写出 RC 下界。
- `^0.3.0-rc.3` 覆盖 0.3 RC 以及 0.3 稳定/补丁，不跨到 0.4。
- `^0.4.0-rc.1` 覆盖 0.4 RC、0.4 稳定与补丁。
- 不对未验证的 0.5+ 宣称兼容；DSH 每次 minor 会发布 breaking changes，盲放范围是不诚实的。

核对来源：运行中的 `@deepseek-ai/dsh@0.3.0-rc.3` 包、live Client `Slots.listSubTree`、`Theme.listTokens`、`Service` 契约，以及 npm 上 `@deepseek-ai/dsh@0.4.0-rc.2` 对应包下载后的源码/类型。另在全新 `DSH_HOME` 的隔离 0.4.0-rc.2 Web profile 中实装并打开了真实面板，检查空态、合成数据总览、弹窗、7/14/30 天切换、选择过去日期和一次设置写入；0.4 的逐项结论见 [COMPATIBILITY-0.4.md](COMPATIBILITY-0.4.md)。外部 API 只使用以上列出的公开扩展点。

## 已知限制

- 5 秒一次的前台采样意味着切换时刻有最多约 5 秒的不确定性；对大多数个人回顾足够准确，但不做审计级计时。
- Windows 上部分 UWP/Store 应用会以宿主进程名出现；提权窗口在主进程无权读取模块路径时退化为进程名。
- macOS 的 `CGEventSourceSecondsSinceLastEventType` 若在当前系统版本不可桥接，会回退到 `ioreg`，后者的刷新频率可能略低。
- 同一台机器同时启动两个都启用了时迹的 DSH Host 会各自采样、各写同一个数据文件；最后一个写入者生效。正常单实例桌面使用不会遇到；建议不要并行多开写同一 profile 数据。
- 不记录 DSH 未运行期间的使用，也不跨设备同步。
- `catalog` 包含所有历史已知应用，极端情况下可很长，但滚动弹窗可处理；`recent` 最多 40，watch 最多 12。
