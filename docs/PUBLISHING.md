# 发布与官方市场上架清单

> 这里假设 GitHub 账号/组织为 `JiaYuanZhang-space`、npm 包为 `@jiayuanzhang-space/dsh-shiji`，与当前 manifest 一致。如果实际发布身份不同，先在 `package.json` 的 `name`、`repository`、`homepage`、`bugs`、`cordis.patch.yml`、`index.js` 的 `name`、`client.js` 的模块 id、`locale/*.json` 的标题/路径说明、`README` 与 `market/*.yml` 中统一替换。

## 已就绪的项目

- `package.json`：`type: module`、`main/exports`、`dsh.bundle.patch`、`dsh.client`、`engines.dsh`、`files`、MIT、repository、无 install/postinstall 脚本。
- `cordis.patch.yml`：单行插入 `id: shiji`。
- `locale/zh.json` / `locale/en.json`：Plugin Manager 所需标题、描述与详情路径。
- `icon.svg`：原创 36×36 线性时钟图标；`assets/icon-180.png`、`assets/icon-512.png` 供商店/仓库卡片使用。
- `docs/DETAIL.md` 与 `docs/DETAIL.zh.md`：各一行、指向同一张自包含无文字 `docs/preview.svg`（640×300）。
- 已附 `screenshots.json`：4 张由已安装插件在隔离的 DSH 0.4.0-rc.2 Web 实例中实际渲染后截取的截图（浅色主题、合成演示数据，README 已注明来源）；`docs/DETAIL*.md` 另用 `docs/preview.svg` 作为无文字功能示意图。
- `README.md`、`README.en.md`、`PRIVACY.md`、`CHANGELOG.md`、`LICENSE`。
- `market/JiaYuanZhang-space__dsh-shiji.yml`：awesome-dsh-plugin 收录条目（`category: usage`）。
- `.github/workflows/ci.yml`：Windows + macOS 的测试、校验和真实采样冒烟；`release.yml`：标签触发的 GitHub Release 附件。

## 发布前本地检查

> **上架门禁**：本机自动化已通过，也已用隔离的 DSH 0.4.0-rc.2 Web 实例完成真实渲染、交互和截图（浅色主题）；但开发时 Windows 桌面停在锁屏，当前 0.3 Desktop profile 的窗口尚未做像素验收，也没有本机 macOS 运行结果。首次对外发布前，先让 GitHub Actions 的 `macos-latest` 测试与 `smoke:watcher` 变绿，并在解锁后的 Desktop 面板里检查明暗主题、弹窗、空态与键盘焦点。两项都未完成时不要把 1.0.0 当稳定版宣传，可先发 `1.0.0-rc.1` 并保持“候选”措辞；locale 与 listing 中的 macOS 描述也要等 CI 通过后再改为“已支持”。

```sh
npm ci
npm test
npm run verify
npm pack --dry-run
```

确认：

1. `npm pack --dry-run` 列表包含 `client.js`、`index.js`、`engine.js`、`platform.js`、`watchers/`、`locale/`、`docs/`、`docs/screenshots/`、`screenshots.json`、`README*`、`LICENSE`、`PRIVACY.md`、`icon.svg`、`market/`；不要把 `node_modules` 打进去。
2. `screenshots.json` 应为 1–8 张实际渲染后截取的截图（当前 4 张来自 DSH 0.4 Web 隔离实例，浅色、演示数据；README 已注明）。路径均相对于项目根且文件存在；`npm run verify` 会检查格式与尺寸。如重截或补充，保留来源说明，不要用示意图冒充截图。
3. 版本号变更同步更新 `CHANGELOG.md`；如需新 DSH 版本支持，先验证再修改 `engines.dsh`。
4. Windows 上 `npm run smoke:watcher` 输出 2 条合法 JSON；macOS 可运行同一命令，或等 GitHub Actions `macos-latest` 结果。

## 1. 创建 GitHub 仓库并推送

仓库地址必须与 `package.json#repository`、`homepage` 和 `market/*.yml` 一致：

```sh
git init
git add .
git commit -m "feat: release Shiji 1.0.0"
gh repo create JiaYuanZhang-space/dsh-shiji --public --source . --push
gh repo edit JiaYuanZhang-space/dsh-shiji --add-topic dsh-plugin --add-topic dsh
```

在 GitHub 仓库页面确认：

- `assets/icon-180.png` 在 `main` 分支可直接访问，且地址与 listing 的 `icon:` 一致。
- 仓库公开可见、创建已满 **1 天**（awesome-dsh-plugin 的 CI 会检查）。
- Actions 的 Windows 与 macOS job 都通过；macOS job 同时验证 `windows-watcher` 之外的另一条采样路径。
- `screenshots.json` 中每个路径没有 `..` 或绝对路径，且都存在于 `main`；当前 4 张来自 0.4 Web 隔离实例、使用演示数据。

## 2. 发布到 npm（推荐）

`dsh plugin add` 与插件市场都以 npm 版本为最顺滑的安装来源。

```sh
npm login
npm publish --access public
npm view @jiayuanzhang-space/dsh-shiji version dist.tarball
```

注意：

- `npm publish` 的 `prepack` 会运行 `npm run verify`。
- 新发布版本可能处于 npm/pnpm 的 supply-chain release-age 等待期；需要立刻安装验证时可写明版本：`dsh plugin --profile <name> add @jiayuanzhang-space/dsh-shiji@1.0.0`。
- 初次发布后确认 `dist-tags.latest` 是 `1.0.0` 且 `dist.tarball` 可下载；如果镜像还显示占位版本，先不要提交收录，等镜像同步或触发同步。
- 在一个**干净 profile** 里再安装一次并打开左侧栏，确认 Plugin Manager 页的标题、描述、预览图与图标显示正确。不要把当前链接目录的 profile 当作 npm 安装验证。

## 3. 创建 GitHub Release 附件（可选，但建议保留）

```sh
git tag v1.0.0
git push origin v1.0.0
```

仓库的 `release.yml` 会运行测试与校验，构建 `dsh-shiji.tgz` 并挂到对应 Release。listing 目前选 npm 作为主要来源；如果未来不发布 npm，可在 YAML 中加：

```yaml
tarball: https://github.com/JiaYuanZhang-space/dsh-shiji/releases/latest/download/dsh-shiji.tgz
```

文件名必须与 Release 附件一致且保持不含版本号，以免下一次发版后 404。

## 4. 提交 awesome-dsh-plugin（dsh-market 与 Discover 索引的源目录）

1. Fork `https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`。
2. 将本仓库的 `market/JiaYuanZhang-space__dsh-shiji.yml` 放到 fork 的 `data/plugins/JiaYuanZhang-space__dsh-shiji.yml`。
3. 不要手动编辑该仓库生成的 README。
4. 提交 PR；CI 会核对 `dsh.bundle`、仓库年龄、描述行与格式，维护者会读源码与描述是否一致。

官方市场 / dsh-market 收录检查：

- 包名、仓库 URL 和目录 slug 三者一致：`JiaYuanZhang-space__dsh-shiji.yml`。
- 描述只用已实现功能，不写「最」「最强」等夸张词；英文一行以句号结尾。
- 分类 `usage`（个人使用时长与效率），不要选 `ui` 仅因为带面板。
- GitHub 仓库已加 `dsh-plugin` topic。
- npm 包的 `repository` 精确指回该 GitHub 仓库。

## 5. 发布后回查

- 在 DSH 的插件页搜索 `Shiji`，确认标题、描述、详情图、图标、作者与版本。
- 用英文与中文界面各打开一次详情页，检查预览图没有横向溢出。
- 在浅色、深色主题各打开一次主面板，确认文字、卡片边界、时间带、弹窗都正常；窄窗口（≤700px 面板宽度）应变成单列。
- 实测：切到另一个应用 10–15 秒 → 回到时迹 → 该应用出现在列表、时间带出现区段；关注后固定在卡片区；暂停后时长不再增加；恢复后继续；空闲 1 分钟后停表；导出 CSV 有表头与行；清空需要确认。

## 版本与兼容升级

DSH 每次升级后：

1. 在当前新版本上启动插件，确认 `sidebar.panellist` 与 `main` 注册成功、无 Client 错误。
2. 运行 `Slots.listSubTree` 核对这两个 slot 与字段；运行 `Theme.listTokens` 核对用到的 token 是否仍存在。
3. 在 Windows/macOS 真机或 CI 验证采样器；`npm test` 与 `npm run verify`。
4. 更新 `engines.dsh`、`CHANGELOG.md`、版本号；把新版本的兼容检查结果写入 README，不凭猜测放开未验证的 minor 范围。
