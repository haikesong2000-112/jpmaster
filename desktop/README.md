# 语言骚舒者 · 桌面自动化脚本（自动更新 + 自动发布）

放在桌面 `语言骚舒者\tools\` 目录下，与 `source\`（本地源码）、`apk\`（下载的 APK）配合使用。仓库内对应目录为 `desktop/`，**脚本自身会自动从仓库 `desktop/` 拉取更新**。

## 目录约定

```text
桌面\语言骚舒者\
├─ source\        本地 Android 工程源码（app\、build.gradle、settings.gradle、gradle.properties、jpm.keystore）
├─ apk\           最新构建的 APK（jpmaster-debug-v2.0.apk 等）与 latest.json
└─ tools\         本目录脚本（scripts-auto.mjs、auto-release.ps1、auto-update.ps1、三个 .cmd）
```

令牌沿用 `桌面\GitHub_Uploader\token.txt`（也可放到 `tools\token.txt`，或用 `-TokenFile` 指定）。脚本不会打印令牌。

## 三个入口

| 入口 | 作用 |
| --- | --- |
| `一键更新.cmd` | **自动更新**：先从仓库 `desktop/` 更新脚本自身 → 把仓库 `main` 的工程源码同步到本地 `source\`（新增 / 覆盖 / 删除多余文件）→ 下载 Release `apk-latest` 的最新 APK 到 `apk\` |
| `一键发布.cmd` | **自动上传并构建**：对比本地 `source\` 与仓库 `main`，有差异就自动提交到 GitHub → 等待 GitHub Actions「Build Debug APK」构建成功 → 自动下载新 APK 到 `apk\`；源码没变化时只下载最新 Release APK |
| `监听自动发布.cmd` | **保存即发布**：每 15 秒检查 `source\` 是否有改动，写入稳定后自动执行一次「发布」流程（保持窗口开启；`Ctrl+C` 或关窗退出） |

## 常用参数（PowerShell）

```powershell
# 演练：只显示将要上传 / 同步的内容，不写入任何文件
powershell -NoProfile -ExecutionPolicy Bypass -File .\auto-release.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File .\auto-update.ps1 -DryRun

# 指定工作目录 / 仓库 / 令牌文件 / 等待构建超时（秒）
.\auto-release.ps1 -Workspace "C:\Users\你\Desktop\语言骚舒者" -Repo "haikesong2000-112/jpmaster" -Branch main -TokenFile "C:\path\token.txt" -TimeoutSec 900

# 监听间隔与测试次数（默认无限循环）
.\auto-release.ps1 -Watch -IntervalSec 15
```

也可以直接调用 Node 核心：

```text
node tools\scripts-auto.mjs release --workspace 桌面\语言骚舒者 [--dry-run]
node tools\scripts-auto.mjs update  --workspace 桌面\语言骚舒者 [--dry-run]
node tools\scripts-auto.mjs watch   --workspace 桌面\语言骚舒者 --interval 15 --max-checks 0
```

## 工作原理

1. **工程文件范围**：仅同步 `app/**`、`build.gradle`、`settings.gradle`、`gradle.properties`、`jpm.keystore`；自动忽略 `build/`、`.gradle/`、`out/`、`*.iml` 等构建产物，不会把仓库的 `README.md`、`docs/`、`desktop/` 等文档目录混进 `source\`。
2. **差异比较**：按 Git blob SHA 与仓库 `main` 现有文件树比较，只提交真正变化的文件，提交信息形如 `chore(release): 自动发布 v2.0`；删除的工程文件也会同步删除。
3. **构建与分发**：提交后由仓库的 `.github/workflows/build-from-zip.yml` 自动用固定签名 `jpm.keystore` 构建 APK 并发布到 Release `apk-latest`；脚本轮询 Actions 运行结果，成功后通过 GitHub API 下载 `jpmaster-debug.apk` 保存为 `apk\jpmaster-debug-v<版本>.apk`，同时写 `apk\latest.json`（版本、大小、SHA-256、来源提交）。
4. **脚本自更新**：每次 `update` 都会比较 `tools\` 中的文件与仓库 `desktop/` 的 Git blob SHA，有新版自动覆盖；`release` 也会先尝试静默自更新。
5. **依赖**：只需要 Node.js 20+（优先复用 `桌面\GitHub_Uploader\runtime\node.exe`）与 GitHub 令牌（Contents: Read and write；脚本本身更新不需要额外权限）。本地无需安装 JDK / Android SDK，APK 由 GitHub Actions 云构建。

## 常见问题

- **提示未找到令牌**：确认 `桌面\GitHub_Uploader\token.txt` 存在且未过期；或复制到 `tools\token.txt`。
- **提示 403 / Resource not accessible**：令牌缺少 Contents 读写权限，或仓库开启了分支保护不允许直接推送。
- **等待构建超时**：打开 `https://github.com/haikesong2000-112/jpmaster/actions` 查看「Build Debug APK」运行状态；确认工作流文件未被禁用。
- **监听没有触发**：`watch` 只监听本地 `source\` 的工程文件变化；修改后需等待下一次检查且文件稳定（约 1 个间隔周期）才会触发。
