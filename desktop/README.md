# 语言骚舒者 · 桌面自动化脚本（自动更新 + 自动发布）

放在桌面 `语言骚舒者\tools\` 目录下，与 `source\`（本地源码）、`apk\`（下载的 APK）配合使用。仓库内对应目录为 `desktop/`。

> **安全模型（v2.1 起）**
> - 令牌**不再保存为 `token.txt`**：读取顺序为环境变量 `GITHUB_TOKEN` / `GH_TOKEN` → Windows 凭据管理器（通用凭据 `LangMaster:GitHubToken`）。用 `保存令牌.cmd`（`set-token.ps1`）录入，输入过程隐藏。
> - **脚本不会自动覆盖自身**：`update` / `release` 发现仓库 `desktop/` 与本机脚本不同时只会打印提示，需你自行审查仓库文件后手动更新。
> - **常驻监听默认关闭**：不再提供「监听自动发布」快捷入口；`scripts-auto.mjs watch` 必须显式加 `--allow-watch` 才会运行，不建议日常开启。
> - 「一键发布」在真正上传前会要求输入大写 `YES` 二次确认（加 `-Yes` 可跳过，`-DryRun` 只演练不确认）。

## 目录约定

```text
桌面\语言骚舒者\
├─ source\        本地 Android 工程源码（app\、build.gradle、settings.gradle、gradle.properties）
├─ apk\           最新构建的 APK（jpmaster-debug-v2.1.apk）与 latest.json
├─ signing\       私有签名材料（jpm-release.keystore、keystore.properties）——仅保存在本机，不提交仓库
└─ tools\         本目录脚本（scripts-auto.mjs、auto-release.ps1、auto-update.ps1、read-token.ps1、set-token.ps1、三个 .cmd）
```

## 首次配置令牌

```powershell
# 方式一（推荐）：存入 Windows 凭据管理器，输入隐藏、不落盘明文
.\tools\保存令牌.cmd
# 或
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\set-token.ps1

# 方式二：只在当前终端会话设置环境变量
$env:GITHUB_TOKEN = "github_pat_xxx"
```

令牌需要仓库 Contents 读写权限（上传工程源码）；如需修改脚本请勿依赖自动更新，人工审查后同步即可。

## 入口

| 入口 | 作用 |
| --- | --- |
| `一键更新.cmd` | 同步仓库 `main` 的工程源码到 `source\`（新增 / 覆盖 / 删除多余文件）→ 下载 Release `apk-latest` 的最新 APK 到 `apk\`；若仓库脚本有新版会**提示但不覆盖** |
| `一键发布.cmd` | 对比本地 `source\` 与仓库 `main`，有差异则确认后自动提交 → 等待 GitHub Actions「Build Debug APK」成功 → 自动下载新 APK 到 `apk\`；源码没变化时只下载最新 Release APK |
| `保存令牌.cmd` | 把 GitHub 令牌安全存入 Windows 凭据管理器（覆盖旧值；`set-token.ps1 -Delete` 可删除） |

> 旧版 `监听自动发布.cmd` 已移除。确有需要可用 `node tools\scripts-auto.mjs watch --allow-watch --interval 15 --dry-run` 手动调试。

## 常用参数（PowerShell）

```powershell
# 演练：只显示将要上传 / 同步的内容，不写入任何文件、不确认
powershell -NoProfile -ExecutionPolicy Bypass -File .\auto-release.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File .\auto-update.ps1 -DryRun

# 指定工作目录 / 仓库 / 等待构建超时（秒）；-Yes 跳过交互确认（谨慎）
.\auto-release.ps1 -Workspace "C:\Users\你\Desktop\语言骚舒者" -Repo "haikesong2000-112/jpmaster" -Branch main -TimeoutSec 900
```

也可以直接调用 Node 核心：

```text
node tools\scripts-auto.mjs release --workspace 桌面\语言骚舒者 [--dry-run]
node tools\scripts-auto.mjs update  --workspace 桌面\语言骚舒者 [--dry-run]
```

## 工作原理

1. **工程文件范围**：仅同步 `app/**`、`build.gradle`、`settings.gradle`、`gradle.properties`；自动忽略 `build/`、`.gradle/`、`out/`、`*.iml`、`keystore.properties`、`*.keystore`、`*.jks` 等，不会把签名材料、仓库文档目录或构建产物上传 / 混入 `source\`。
2. **差异比较**：按 Git blob SHA 与仓库 `main` 现有文件树比较，只提交真正变化的文件，提交信息形如 `chore(release): 自动发布 v2.1`；删除的工程文件也会同步删除。
3. **构建与分发**：提交后由仓库的 `.github/workflows/build-from-zip.yml` 使用 GitHub Actions Secrets 中的私有签名密钥构建 APK 并发布到 Release `apk-latest`；脚本轮询 Actions 运行结果，成功后下载 `jpmaster-debug.apk` 保存为 `apk\jpmaster-debug-v<版本>.apk`，同时写 `apk\latest.json`（版本、大小、SHA-256、来源提交）。
4. **本地不接触签名密钥**：云构建所需 keystore 只存在于仓库维护者的本机 `signing\`（本地构建用）与 GitHub Actions Secrets（云端构建用），仓库与脚本中均不保存 keystore / 密码。
5. **依赖**：只需要 Node.js 20+（优先复用 `桌面\GitHub_Uploader\runtime\node.exe`）与 GitHub 令牌（Contents: Read and write）。本地无需安装 JDK / Android SDK。

## 常见问题

- **提示未找到令牌**：运行 `保存令牌.cmd` 存入凭据管理器，或临时设置环境变量 `GITHUB_TOKEN`。
- **提示 403 / Resource not accessible**：令牌缺少 Contents 读写权限，或仓库开启了分支保护不允许直接推送。
- **等待构建超时**：打开 `https://github.com/haikesong2000-112/jpmaster/actions` 查看「Build Debug APK」运行状态；常见原因是仓库 Secrets 中缺少签名配置（工作流会直接报错并说明缺少哪一项）。
- **脚本提示仓库 desktop/ 有更新**：出于安全考虑不会自动替换，请自行比较仓库文件后手动更新 `tools\` 下的脚本。
