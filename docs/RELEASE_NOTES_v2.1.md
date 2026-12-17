# 语言骚舒者 v2.1 发布说明（安全加固 · FSRS · AI 闭环）

**发布日期**：2026-12-16
**版本号**：`versionName "2.1"` / `versionCode 11`
**应用名**：语言骚舒者（包名仍为 `com.jpmaster.jp`）
**系统要求**：Android 5.0+（API 21+），targetSdk / compileSdk 34
**签名**：**已轮换为全新的私有签名密钥**（证书 SHA-256 `AC:0D:DD:EE:EC:E7:87:30:BF:3E:BF:06:8B:CB:2B:B6:38:31:44:80:9D:CF:90:DE:ED:DD:AF:10:E4:26:61:B5`）。
旧密钥曾随仓库与文档公开，任何持有者都能签发「同签名官方版」，因此 v2.1 **作废旧密钥**：keystore 与密码不再入库，CI 通过 GitHub Actions Secrets 注入，本地签名材料只保留在维护者电脑的 `桌面\语言骚舒者\signing\`。

> ⚠️ **升级提示**：由于签名密钥已更换，从 v1.9 / v2.0 升级到 v2.1 **需要先卸载旧版、安装 v2.1**（会清空旧的本地学习数据，如需保留请先在旧版「设置 → 导出学习进度」保存 JSON，再在 v2.1 导入）。此后 v2.1 及后续版本保持同一签名，可直接覆盖升级。

## 下载

- CI 最新构建：[Releases → apk-latest](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest) → `jpmaster-debug.apk`
- 仓库不再归档 APK（旧归档已随旧密钥一并移除）。

## P0 · 安全硬伤修复

### 1. 明文 keystore 与密码彻底移出仓库

- 删除仓库内的 `jpm.keystore`、旧归档 APK，以及 README / 发布说明 / 构建脚本中的明文密码、旧证书指纹与旧 APK 哈希；`.gitignore` 忽略 `keystore.properties`、`*.keystore`、`*.jks`、`signing/`。
- 重新生成私有发布密钥（RSA 3072，PKCS12，独立随机口令），仅保存在维护者本机 `桌面\语言骚舒者\signing\`；桌面脚本不会读取、同步或上传它。
- `app/build.gradle` 改为从环境变量（`JPM_KEYSTORE_FILE` / `JPM_KEYSTORE_PASSWORD` / `JPM_KEY_ALIAS` / `JPM_KEY_PASSWORD`）或本机 `keystore.properties` 读取签名配置；两者都缺失时仅允许本地 debug 开发构建并输出警告。
- `.github/workflows/build-from-zip.yml` 删除「自动生成 keystore 并回写仓库」步骤，改为从 Secrets（`ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD`）解码注入；缺少任何一项直接失败；构建后校验签名证书指纹（可选 `ANDROID_CERT_SHA256` 精确比对），杜绝回退到 debug 签名。
- 旧的 `apk/jpmaster-debug-v1.9.apk`、`apk/jpmaster-debug-v2.0.apk` 已从仓库删除。

### 2. 桌面脚本供应链加固

- **令牌不再保存在 `token.txt`**：`scripts-auto.mjs` 只从环境变量 `GITHUB_TOKEN` / `GH_TOKEN` 或 Windows 凭据管理器读取（通用凭据 `LangMaster:GitHubToken`）；新增 `set-token.ps1` / `保存令牌.cmd`（输入隐藏，经 `CredWriteW` 写入）与 `read-token.ps1`（经 `CredReadW` 读取）。旧的 `GitHub_Uploader\token.txt` 已迁移并删除；旧 `upload-to-github.ps1` 也改为优先读凭据管理器。
- **移除脚本自动覆盖（自更新）**：`update` / `release` 只会提示仓库 `desktop/` 与本机脚本不同，绝不写入 `tools\` 下的脚本文件；需要更新脚本时由用户审查后手动替换。
- **常驻 watcher 默认关闭**：移除 `监听自动发布.cmd` 与 PowerShell 的 `-Watch` 开关；`scripts-auto.mjs watch` 必须显式加 `--allow-watch` 才能运行，且文档明确不推荐常驻。
- **发布前二次确认**：`一键发布.cmd` / `auto-release.ps1` 真正上传前要求输入大写 `YES`（`-Yes` 可跳过，`-DryRun` 仅演练）。
- 工程同步白名单不再包含 keystore / `keystore.properties`，避免签名材料被误传。

## P1 · 学习引擎升级

### 3. SM-2 → FSRS（可切换调度层）

- 新增零依赖纯模块 `app/src/main/assets/scheduler.js`：
  - `sm2`：与 v1.9/v2.0 完全一致的行为（保留兼容）；
  - `fsrs`：基于公开 FSRS-5 默认权重与公式的轻量实现（零第三方库），包含稳定性 `S`、难度 `D`、可提取性 `R(t,S) = (1 + 19/81 · t/S)^-0.5`、学习步骤（1 分钟 / 5 分钟 / 10 分钟）、重学步骤、目标保持率 0.9 与最大间隔 36500 天。
- 默认使用 **FSRS**，设置页新增「复习算法」可在 `FSRS（推荐）` 与 `SM-2（经典）` 间随时切换；`S.rec` 结构兼容旧字段（`due / iv / ease / reps / wrong / fav / t`），FSRS 额外写入 `s / d / state / lapses / step / last`。
- **旧进度无损迁移**：`ensureFSRS()` 对缺少 `s/d` 的旧 SM-2 记录按「旧间隔天数 ≈ 初始稳定性、旧 ease → 难度 1..10」推导，`due` 保持不变，首次复习从原到期时间继续；切换回 SM-2 同样可用。
- 单元测试覆盖 SM-2 边界（ease 1.3–3.2、间隔上限 60/180/365 天、忘记重置 10 分钟）、FSRS 状态转换与间隔增长、迁移幂等与保留 `due`。

### 4. 复习队列上限与顺延提示

- `Scheduler.buildReviewQueue(words, rec, { now, dailyLimit, doneToday })`：到期词按 `due` 从早到晚排序，结合**每日复习上限**（`S.set.reviewLimit`，默认 60，设置页可配 10–500）生成队列，并返回 `dueTotal / deferred / remaining`。
- 不再静默截断 30 个：超出上限的到期词会在首页提示、词汇页计划卡与复习入口明确显示「今日复习已达上限 / 还有 N 个到期词顺延到明天」；新词队列也移除了 `Math.min(rest, 30)` 的静默上限。
- 首页「今日复习 x/上限」实时显示进度。

## P2 · AI 编排与密钥保护

### 5. 遗忘数据 → AI 针对性练习闭环

- AI 上下文（`libContext`）新增【易错单词】（按错误次数 / 遗忘次数 / 间隔排序，含错误次数、遗忘次数、当前间隔）与【易错语法】（按答错次数排序），并附当前复习算法与词库统计。
- 新增快捷提问「🎯 易错词特训」：让 AI 只针对上下文中的易错内容出题并分析薄弱点；相关易错词也会优先进入词条样例，方便「讲解单词」。

### 6. AI 生成词库：结构校验 + 失败重试 + 回滚

- 生成后逐条做结构校验（字段完整性、长度、U+FFFD、释义必须含中文、按语言的读音规则、非法分隔符）与去重（与现有词库、批次内）；返回具体拒绝原因统计。
- 合格词条不足时自动带上失败原因**重试一次**（最多 2 次请求）；全部不合格则放弃入库，本地词库不改动。
- 自检勘误结果再次经过结构校验，异常时回退到已通过校验的版本；入库前保存快照，写入失败自动回滚；入库后可在词库页点击「↩ 撤销上次 AI 生成」恢复上一版本（`S.lastGen`）。
- 校验/解析逻辑抽取到 `app/src/main/assets/lib-core.js`（可在 Node 中直接单测）。

### 7. API Key 存储安全

- `MainActivity` 新增 `secureSet / secureGet / secureRemove` 桥：Android 7.0+ 使用 AndroidKeyStore 不可导出的 AES-256 密钥 + AES/GCM 加密后保存，API 21–22 退化为应用私有 SharedPreferences 并记录日志。
- 前端启动时把 localStorage 中已有的明文 Key 迁移到安全存储并从存档中清除；`saveState()` 在安全存储可用时不再写入明文 Key；**导出 JSON 永远移除 API Key**，导入时保留本机已有 Key。
- 关于页与 AI 设置明确说明风险与浏览器预览环境的回退行为。

## P3 · 工程化与内容

### 8. 数据层与 UI 层拆分

- 新增纯逻辑模块：`scheduler.js`（SM-2 / FSRS / 复习队列）、`lib-core.js`（CSV/JSON/竖线解析、等级识别、多语言读音校验、AI 生成校验、wordId 隔离）；`app.js` 只保留界面编排与状态管理，并委托给这两个模块。
- 6 门新增语言内置词库从每语言 50 词扩充到 **100 词**（A1–C1 每级 20 词），总计 **1021 词**（日语 421 + 6×100）、182 条语法。

### 9. Gradle Wrapper

- 新增 `gradlew`、`gradlew.bat`、`gradle/wrapper/gradle-wrapper.jar`、`gradle/wrapper/gradle-wrapper.properties`（Gradle 8.5）；CI 与本地构建统一使用 `./gradlew --no-daemon assembleDebug`，不再要求自备 Gradle 8.5。

### 10. 测试补强（21 → 33 个用例）

- 新增 `tests/core.test.mjs`：SM-2 边界（ease 下限 / 上限、模糊 60 天、认识 180 天、秒懂 365 天、忘记重置 10 分钟）、FSRS 状态与间隔增长/上限、SM-2→FSRS 迁移无损与幂等、复习队列排序 + 每日上限 + 顺延统计、脏 CSV（引号内逗号、BOM、空行、注释、重复行）、嵌套 JSON / 字段别名 / 损坏 JSON / HTML 与 404 文本容错、多语言读音规则、AI 校验与去重归一化、七国 wordId 隔离。
- 工程测试新增：仓库不得含 keystore / `keystore.properties` / `.apk` / 旧密码与旧哈希，Wrapper 文件齐全，工作流必须使用 Secrets 且无明文密码，桌面脚本不得自更新 / 读取明文令牌 / 提供默认 watcher。
- `tests/data.test.mjs` 更新为每语言 100 词（每级 20）、总计 1021 词。

## 验证情况

- `npm test`：33 个用例全部通过；`npm run check:js` 通过。
- 浏览器功能自测：7 门语言切换、FSRS / SM-2 切换、队列上限与顺延提示、易错词上下文、AI 生成校验与撤销、安全存储模拟、导出移除 Key 等均正常，无控制台错误。
- 本地构建：`gradlew --no-daemon assembleDebug`（使用本机 `signing\` 私有密钥）构建成功，`aapt dump badging` 确认为 `versionCode 11 / versionName 2.1`、应用名「语言骚舒者」；APK 签名证书 SHA-256 为 `AC:0D:DD:EE:EC:E7:87:30:BF:3E:BF:06:8B:CB:2B:B6:38:31:44:80:9D:CF:90:DE:ED:DD:AF:10:E4:26:61:B5`。
- GitHub Actions：使用 Secrets 注入签名构建成功并发布 Release `apk-latest`（签名证书同上）；CI 全部通过。
