# 语言骚舒者 · 七国语言离线学习 App

[![Build Debug APK](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml)
[![CI](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml)
[![Latest APK](https://img.shields.io/badge/APK-v2.0-ff6b6b?logo=android&logoColor=white)](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Android 5.0+](https://img.shields.io/badge/Android-5.0%2B%20(API%2021%2B)-3ddc84?logo=android&logoColor=white)

![语言骚舒者 · 七国语言学习](docs/social-preview.png)

**语言骚舒者**（原名「日本語マスター / JPMaster」，v2.0 起更名）是一款开源、**零第三方依赖**的离线多语言学习 Android 应用，一次学会 **7 种语言**：

🇯🇵 日语 · 🇪🇸 西班牙语 · 🇰🇷 韩语 · 🇫🇷 法语 · 🇩🇪 德语 · 🇷🇺 俄语 · 🇮🇹 意大利语

- **遗忘曲线（SM-2）**：所有语言共用同一套间隔重复引擎——忘记约 10 分钟后再见、模糊短间隔、认识正常间隔、秒懂长间隔（最长 365 天），到期自动进入复习队列。
- **每种语言功能一致**：背单词 / 词义测验 / 拼写测验、离线语法学习与测验、字母表（日语五十音、韩语谚文、俄语西里尔字母、拉丁字母表）与字母测验、词库扩展、AI 老师、语音朗读。
- **原生壳零依赖**：一个 Java 文件（`MainActivity.java`）承载 WebView、多语言在线语音 / 系统 TTS、HTTP 与剪贴板桥，只用 Android 系统 API；前端为单页 HTML/CSS/JS，所有数据内置在 APK，**断网也能学**。
- **桌面自动化**：`desktop/` 提供一键更新、一键发布与监听自动发布脚本，脚本自身也会从仓库自动更新（详见 [桌面自动化](#桌面自动化自动更新--自动发布)）。
- **云构建**：GitHub Actions 自动编译 APK 并发布到 Release `apk-latest`，固定签名 `jpm.keystore`，新版本可直接覆盖安装。

> 当前版本：**v2.0**（`versionCode 10` / `versionName "2.0"`）。包名仍为 `com.jpmaster.jp`、签名不变，v1.9 用户可直接覆盖升级，日语学习进度完整保留。

## 目录

- [支持的语言](#支持的语言)
- [功能特性](#功能特性)
- [遗忘曲线（SM-2）说明](#遗忘曲线sm-2说明)
- [下载与安装](#下载与安装)
- [使用指南](#使用指南)
- [桌面自动化（自动更新 + 自动发布）](#桌面自动化自动更新--自动发布)
- [AI 配置](#ai-配置)
- [词库联网与扩展](#词库联网与扩展)
- [配置与数据格式示例](#配置与数据格式示例)
- [项目结构](#项目结构)
- [开发与测试](#开发与测试)
- [云构建工作流](#云构建工作流)
- [常见问题](#常见问题)
- [贡献指南](#贡献指南)
- [更新日志](#更新日志)
- [许可证与致谢](#许可证与致谢)

## 支持的语言

| 语言 | 代码 | 等级体系 | 内置词库 | 内置语法 | 字母表 / 发音表 | 扩展词库 |
| --- | --- | --- | --- | --- | --- | --- |
| 🇯🇵 日语（日本語） | `ja` | JLPT N5 → N1 | 421 词 | 92 条 | 平假名 / 片假名 × 清音 / 浊音 / 拗音 | 在线下载 eggrolls JLPT 一万词（中文释义 + 例句 + 声调 + 真题频次）、elzup 英文词表 |
| 🇪🇸 西班牙语（Español） | `es` | CEFR A1 → C1 | 50 词 | 15 条 | 27 个字母 + 常见双写（ch / ll / rr） | AI 生成 / 粘贴导入 / 自定义链接 |
| 🇰🇷 韩语（한국어） | `ko` | CEFR A1 → C1 | 50 词 | 15 条 | 谚文辅音（松音 / 送气音）与元音 | AI 生成 / 粘贴导入 / 自定义链接 |
| 🇫🇷 法语（Français） | `fr` | CEFR A1 → C1 | 50 词 | 15 条 | 26 个字母及法语读音 | AI 生成 / 粘贴导入 / 自定义链接 |
| 🇩🇪 德语（Deutsch） | `de` | CEFR A1 → C1 | 50 词 | 15 条 | 26 个字母 + 变元音 ä ö ü + ß | AI 生成 / 粘贴导入 / 自定义链接 |
| 🇷🇺 俄语（Русский） | `ru` | CEFR A1 → C1 | 50 词 | 15 条 | 33 个西里尔字母（含读音提示） | AI 生成 / 粘贴导入 / 自定义链接 |
| 🇮🇹 意大利语（Italiano） | `it` | CEFR A1 → C1 | 50 词 | 15 条 | 21 个本土字母 + 5 个外来字母 | AI 生成 / 粘贴导入 / 自定义链接 |
| **合计** | 7 门 | — | **721 词** | **182 条** | 7 套字母表 | — |

每门语言还内置：默认问候语、专属系统提示词与提示词预设、语法辨析快捷提问、朗读示例句、AI 生成词库示例行与读音校验规则。

## 功能特性

| 模块 | 说明 |
| --- | --- |
| 🌐 多语言切换 | 首页顶部语言条一键切换 7 门语言；每门语言独立保存当前等级、单词记录、语法进度、字母表进度、收藏、联网 / AI 词库与正确率；切换时自动切换界面文案、字母表名称、AI 提示词与语音语言 |
| 📈 背单词（SM-2 遗忘曲线） | 「不背单词」风格全屏沉浸卡片 + 顶部控制条（学新词 / 复习 / 词义测验 / 拼写测验 / 中文·EN / 词→义·义→词）；四档评分写入 SM-2 间隔重复；到期复习队列；8 种排序（默认 / 读音升降 / 等级升降 / 未学优先 / 最近复习 / 真题高频（日语）/ 单词本优先）+ 单词本筛选 |
| 📖 单词详情 | 有道风格详情：大字词头、读音行（与拼写相同时自动省略）、发音、中文释义、词性 / 等级标签、收藏到单词本、AI 例句·助记·搭配，以及带当前单词上下文的 AI 对话 |
| 📐 语法学习 | 每门语言离线内置语法点（日语 92 条、其余各 15 条）：句型、中文释义、结构 / 用法、易错说明与 2 组双语例句；等级筛选、跨等级搜索、收藏 / 未掌握 / 易错筛选、语法详情（可朗读例句、AI 讲解）、卡片自评、四选一测验（双向出题）与正确率统计 |
| ✍️ 字母表 / 五十音 | 按语言显示五十音图、谚文字母、西里尔字母或拉丁字母表及读音；点击即按当前语言朗读；随机测验 + 正确率统计 |
| 🌐 词库中心 | 按语言隔离管理词库：日语在线下载 eggrolls JLPT 一万词（N5→N1 分库）；所有语言支持自定义链接、粘贴导入（竖线 / CSV / JSON）、AI 按等级生成词库并自动自检勘误、一键把英文释义译成中文 |
| 🤖 AI 老师 | 任意 OpenAI 兼容接口；对话带「当前学习语言 + 本机词库与学习数据」上下文；快捷提问随语言变化（语法辨析、出题、7 天计划、翻译、会话陪练等）；6 套提示词预设随语言自动生成；支持官方 `/models` 拉取模型、思考强度、最大输出 Token 可调、流式输出 |
| 🔤 Markdown 渲染 | `md.js` 零依赖渲染 AI 输出：标题 / 列表 / 表格 / 代码块、LaTeX 公式、Mermaid（flowchart / sequenceDiagram / pie）、`chart` 数据图表；流式输出节流重绘 |
| 🔊 语音 | 默认**在线语音**（按当前语言下载 mp3 并本机缓存，同词秒播；连续点击自动作废旧请求），失败回退**系统 TTS**（按 BCP-47 切换 Locale）或浏览器朗读；支持语速调节与「试听一句」 |
| 🎯 JLPT 倒计时 | 日语课程专属：自动计算每年 7 月 / 12 月第一个周日，显示剩余天数、备考进度条、目标等级与分阶段提示；其他语言自动隐藏该卡片与设置项 |
| ⚙️ 设置与备份 | 学习语言切换、每日目标、默认等级、深浅主题、释义语言（中文 / 英文）、语音来源与语速、进度导出 / 导入 JSON（含各语言进度与等级记忆）、清空数据、导入自定义词库 |

## 遗忘曲线（SM-2）说明

所有语言共用 `app.js` 中的 `gradeWord()` 简化 SM-2 算法，记录结构为 `S.rec[wordId] = { due, iv, ease, reps, wrong, fav, t }`：

| 评分 | 含义 | 难度因子 ease 变化 | 间隔 iv 变化 |
| --- | --- | --- | --- |
| 不认识（0） | 忘记 | `ease - 0.22`（下限 1.3） | 重置为 **10 分钟**（`10/1440` 天），`reps` 归 1 |
| 模糊（1） | 有印象但不牢 | `ease - 0.08`（下限 1.3） | `iv < 1` 取 0.5 天，否则 `iv × 1.25`（上限 60 天） |
| 认识（2） | 正常记住 | 不变 | `iv < 1` 取 1 天，否则 `iv × ease`（上限 180 天） |
| 秒懂（3） | 脱口而出 | `ease + 0.14`（上限 3.2） | `iv < 1` 取 3 天，否则 `iv × ease × 1.35`（上限 365 天） |

- 下次复习时间 `due = now + iv × 86400000`；`iv ≥ 21` 天的单词计入「已掌握」。
- 词义测验、拼写测验同样调用 `gradeWord()`（答对按「认识」、答错按「不认识」），与卡片学习共用同一条复习曲线。
- 首页 / 单词页会实时统计「已学 / 待复习 / 已掌握」，复习队列按 `due` 从早到晚取最多 30 个到期单词。
- 单词 id 规则：日语沿用 v1.9 的 `表記|かな`（旧进度无需迁移），其他语言为 `语言:单词|读音`，互不干扰。

## 下载与安装

### 方式一：直接下载 APK（推荐）

| 来源 | 位置 | 说明 |
| --- | --- | --- |
| Release `apk-latest` | [Releases → apk-latest](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest) | CI 每次构建自动更新 |
| 仓库归档 | [`apk/jpmaster-debug-v2.0.apk`](apk/jpmaster-debug-v2.0.apk) | v2.0 本地构建校验版：795,176 字节，SHA-256 `AC178A3EDAA3C168A8E4AF9138DB695EFDA7C02949EED8250AEE2704C87C3DA5` |
| 历史归档 | [`apk/jpmaster-debug-v1.9.apk`](apk/jpmaster-debug-v1.9.apk) | v1.9 日语语法版 |

安装要求：Android 5.0+（API 21+）。手机上点开 APK，按提示允许「安装未知来源应用」即可。
所有构建都使用仓库里的固定签名 `jpm.keystore`（证书 SHA-256 `8D:78:E2:07:74:D4:5E:2E:5C:BA:13:08:1B:D3:DA:2D:4E:E6:B5:D1:C6:5F:15:14:54:EB:F7:FB:00:96:EC:23`），与 v1.9 相同包名、相同签名，**可直接覆盖升级**，学习数据保留。

> 升级提示：从 v1.9 覆盖安装到 v2.0 后，日语单词 / 语法 / 五十音 / 词库进度全部保留；新增的 6 门语言进度独立存放在同一份本地存档中。

### 方式二：GitHub Actions 云构建（无需本地环境）

1. Fork 本仓库（或直接在本仓库操作）。
2. 进入 **Actions → Build Debug APK → Run workflow**（向 `main` / `master` 推送也会自动触发）。
3. 等待约 1–4 分钟，两种方式取 APK：
   - **Releases** 页 → 标签 `apk-latest` → 下载 `jpmaster-debug.apk`；
   - 或本次运行的 **Artifacts** → `jpmaster-apk`（zip 包，需解压）。

### 方式三：本地构建

需要 JDK 17、Gradle 8.5、Android SDK（`platforms;android-34` 与 `build-tools;34.0.0`）。仓库未附带 Gradle Wrapper，请使用本机 Gradle 8.5：

```bash
export ANDROID_HOME=/path/to/android-sdk       # Windows 下设置 ANDROID_HOME 环境变量
gradle --no-daemon assembleDebug
# 产物：app/build/outputs/apk/debug/app-debug.apk
```

> 根目录的 `jpm.keystore`（storepass / keypass 均为 `jpmPass123`，alias `jpm`）会被 `app/build.gradle` 自动用于 debug 与 release 签名；缺少它时退化为系统默认 debug 签名，升级将需要卸载重装。

## 使用指南

### 快速上手

1. 打开 App，首页顶部选择要学的语言（🇯🇵 / 🇪🇸 / 🇰🇷 / 🇫🇷 / 🇩🇪 / 🇷🇺 / 🇮🇹），界面文案、字母表与 AI 提示词会随语言切换。
2. 在首页选择等级（日语 N5→N1；其他语言 A1→C1），查看词库总量、已学、待复习、已掌握与今日进度。
3. 进入 **单词**：点「开始学习」进入全屏卡片，轻点卡片显示释义，底部四档评分（不认识 / 模糊 / 认识 / 秒懂）写入遗忘曲线；也可切到「复习」清到期单词，或做「测验 / 拼写」。
4. 进入 **语法**（日语 Tab 为「语法」）：按等级浏览或搜索语法点，点开看详情，用「卡片学习」自评或「语法测验」检验。
5. 进入 **字母表**（日语为「五十音」，其他语言为「字母」）：点按字符听发音，或开始随机测验。
6. 进入 **词库**：查看当前语言词表，导入 / 生成更多词汇；进入 **AI** 配置模型后即可提问。
7. 在右上角 **设置** 中调整目标、主题、语音、释义语言与 JLPT 日期（仅日语），并定期导出学习进度备份。

### 切换语言

- **首页顶部语言条**：点击任意语言即可立即切换，当前语言高亮。
- **设置 → 学习语言**：同样可以切换，保存设置后生效。
- 每门语言记住上次选择的等级（`S.langLv`），切回来时自动恢复；单词记录、语法记录、字母表进度、收藏与联网词库均按语言隔离，互不影响。

### 语法学习

- **浏览与筛选**：顶部统计（语法总量 / 已学习 / 已掌握 / 测验正确率）；等级筛选；搜索框自动跨当前语言全部等级匹配句型、释义、结构 / 用法、笔记与例句；筛选 chip：全部 / ⭐ 收藏 / 未掌握 / 易错。
- **语法详情**：大字句型、等级与状态徽章、释义、结构 / 用法、说明与易错点、双语例句（可朗读）、练习记录、收藏、标记已掌握、带语法上下文的「🤖 AI 讲解」。
- **卡片学习**：未掌握优先抽取最多 15 条；先回忆再看释义与例句，三档自评（需巩固 / 模糊 / 已掌握）。
- **语法测验**：每轮最多 12 题四选一，支持「看语法选释义 / 看释义选语法」双向切换，答错重置为需巩固。
- **进度保存**：`S.grammar.rec[语法id]`，id 形如 `g-n5-1`（日语）或 `g-es-a1-1`（其他语言）。

### 字母表 / 五十音

- 日语：平假名 / 片假名 × 清音 / 浊音·半浊音 / 拗音，共 6 个分类。
- 韩语：谚文辅音（松音 / 送气音）与元音（单元音 / 复合元音）。
- 俄语：33 个西里尔字母，附读音提示。
- 西班牙语 / 法语 / 德语 / 意大利语：字母表及字母读音 / 名称（西语含 ch、ll、rr；德语含 ä ö ü ß；意大利语含 5 个外来字母）。
- 点击字符即按当前语言朗读并累计点击次数；「开始测验」随机出字符，从 4 个读音选项中选出正确答案。

### 语音与朗读

- **在线语音**（默认）：按当前语言从在线 TTS 源下载 mp3 并缓存到本机（日语使用有道 / 百度 / Google 三个源；其他语言使用 Google Translate TTS 两个域名），二次同词直接播放；连续点击时旧请求自动作废。
- **系统 TTS**：完全离线，按语言标签（`ja-JP` / `es-ES` / `ko-KR` / `fr-FR` / `de-DE` / `ru-RU` / `it-IT`）切换 Locale；缺少该语言语音包时会提示安装或换用在线语音。
- **关闭**：不朗读。

### 数据备份与迁移

学习数据保存在 WebView `localStorage`（键 `jpmaster.v1`），卸载或清除应用数据会丢失。设置里「导出学习进度」默认不包含联网词库词条（仅几十 KB），勾选「导出时包含词库词条」可完整备份；导出 JSON 记录当前语言 `set.lang`、各语言等级记忆 `langLv`、全部语言的单词 / 语法 / 字母表进度与收藏，导入后自动切换到最后使用的语言。

## 桌面自动化（自动更新 + 自动发布）

仓库 `desktop/` 目录提供一套零依赖的桌面自动化脚本（[desktop/README.md](desktop/README.md)），在 Windows 桌面的 `语言骚舒者\tools\` 中运行：

| 文件 | 作用 |
| --- | --- |
| `一键更新.cmd` / `auto-update.ps1` | **自动更新**：先从仓库 `desktop/` 自动更新脚本自身 → 同步仓库 `main` 的工程源码到本地 `source\` → 下载 Release `apk-latest` 的最新 APK 到 `apk\` |
| `一键发布.cmd` / `auto-release.ps1` | **每次更新软件自动上传 GitHub**：对比本地 `source\` 与仓库，有变化即自动提交（`chore(release): 自动发布 vX.Y`）→ 等待 Actions 构建成功 → 自动下载新 APK 到 `apk\` |
| `监听自动发布.cmd` | 保持运行，监听 `source\` 变化，保存稳定后自动执行发布流程 |
| `scripts-auto.mjs` | Node 核心（`release` / `update` / `watch` 三种模式，支持 `--dry-run` 演练） |

- 令牌沿用 `桌面\GitHub_Uploader\token.txt`，也可放到 `tools\token.txt` 或用 `-TokenFile` 指定；脚本不会打印令牌。
- 本地无需 JDK / Android SDK：上传后由 GitHub Actions 用 `jpm.keystore` 固定签名构建并发布。
- **脚本自身自动更新**：每次运行 `update` 或 `release` 都会比较 `tools\` 文件与仓库 `desktop/` 的 Git blob SHA，有新版自动覆盖；仓库更新脚本后桌面端下次运行即生效。
- 仅同步 / 上传工程文件（`app/**`、`build.gradle`、`settings.gradle`、`gradle.properties`、`jpm.keystore`），自动忽略 `build/`、`.gradle/`、`out/`、`*.iml` 等构建产物，不会把仓库文档目录混进 `source\`。

```powershell
# 演练：只显示将要上传 / 同步的内容
powershell -NoProfile -ExecutionPolicy Bypass -File tools\auto-release.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File tools\auto-update.ps1 -DryRun
```

## AI 配置

在 App 内 **AI → 模型配置**：

1. **服务商预设**：OpenAI / DeepSeek / OpenRouter / Moonshot / 通义千问 / 智谱 GLM / SiliconFlow / Groq / 本地 Ollama / 自定义（OpenAI 兼容）。选中后 Base URL 自动填好，也可手填任意兼容接口。
2. **API Key**：只保存在本机 `localStorage`，不会上传到任何第三方服务器。
3. **获取最新模型**：点「获取最新」请求 `GET {base}/models`，按新旗舰优先排序，也可手动填写模型名。
4. **思考强度**：`none`（不发送该参数，最快）/ `minimal` / `low` / `medium` / `high`；非 `none` 时作为 `reasoning_effort` 发送（Claude / Gemini / GLM / Qwen 类同时附 `reasoning: {effort}`）。
5. **最大输出 Token**：512 / 1024 / 2048 / 4096 / 8192 / 16384 / 32768 / 无限制。「无限制」不传 `max_tokens`；o 系 / gpt-5 等推理模型自动改用 `max_completion_tokens`。
6. **提示词**：系统提示词随当前学习语言自动切换（如「专业西班牙语教师 / 专业韩语教师…」）；若用户手动修改了系统提示词，则始终优先使用自定义内容。6 套预设（标准老师 / 单词精讲 / 作文批改 / 会话陪练 / 翻译助手 / 出题机）按当前语言动态生成。
7. **跨域降级**：服务商禁止浏览器直连（CORS）时，自动降级通过原生 Java 桥（`HttpURLConnection`）请求，此时为非流式。

## 词库联网与扩展

- **日语 · 主数据源（中文 · 权威）**：[5mdld/anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks) 的「eggrolls JLPT 一万词」（`deck-source/notes.csv`，约 6.6 MB，N1–N5 共约 10,600 词），解析后按等级拆成 5 个库，包含中文释义、例句、声调与真题频次。
- **日语 · 备用数据源（英文）**：`elzup/jlpt-word-list` 的 `out/all.csv`，可用「🤖 一键把全部词库译成中文」写入中文释义。
- **镜像与重试**：`cdn.jsdelivr.net` → `raw.githubusercontent.com` → `ghproxy.net` 自动重试；网络层校验 HTTP 状态并过滤 HTML 错误页 / 404 文案。
- **其他 6 种语言**：词库页内置提示卡片，可用 **🤖 AI 生成词库**（按等级一次生成 1–200 词并自动自检勘误）、**📋 粘贴导入** 或 **🔗 自定义链接导入** 扩展词汇；AI 生成时按当前语言的读音规则校验（韩语罗马音、俄语西里尔字母 + 重音、拉丁字母等）。
- **词库隔离**：每个联网 / AI 词库记录所属语言（`lang`），切换语言时只加载当前语言的词库与内置词。

## 配置与数据格式示例

### 自定义词库（竖线文本）

格式为 `单词|读音|中文释义|词性|等级`（等级可省略，默认取当前等级或归入「自定义」）：

```text
# 日语
無茶苦茶|むちゃくちゃ|乱七八糟|形2|N2
取り敢えず|とりあえず|姑且，暂时|副|N2
```

```text
# 西班牙语
el aeropuerto|el aeropuerto|机场|名|A2
la estrella|la estrella|星星|名|A1
```

```text
# 韩语（读音用罗马音）
도서관|doseogwan|图书馆|名|A2
```

```text
# 法语 / 德语 / 意大利语
le fromage|le fromage|奶酪|名|A2
die Bibliothek|die Bibliothek|图书馆|名|A2
il treno|il treno|火车|名|A2
```

```text
# 俄语（读音写带重音符号的单词）
книга|кни́га|书|名|A1
```

粘贴时需选择对应等级（或让行尾第 5 列自动识别等级代码 `N5`–`N1` / `A1`–`C1`）。

### JSON / CSV 词库

解析器自动识别常见字段别名（大小写不敏感）：

| 字段 | 可识别的列名示例 |
| --- | --- |
| 单词 | `word`、`kanji`、`japanese`、`expression`、`term`、`vocab`、`headword`、`表記` |
| 读音 | `kana`、`furigana`、`reading`、`yomi`、`hiragana`、`pronunciation`、`音`、`読み`、`かな` |
| 释义 | `meaning`、`english`、`translation`、`definition`、`def`、`gloss`、`chinese`、`意味`、`释义`、`中文` |
| 词性 | `pos`、`type`、`品詞`、`词性` |
| 等级 | `tags`、`level`、`jlpt`、`grade`、`n1`–`n5`、`a1`–`c1`、`等级` |

JSON 示例：

```json
[
  { "word": "la casa", "kana": "la casa", "meaning": "房子", "pos": "名", "level": "A1" },
  { "word": "el libro", "kana": "el libro", "meaning": "书", "pos": "名", "level": "A1" }
]
```

CSV 示例（首行为表头）：

```csv
word,kana,meaning,pos,level
la casa,la casa,房子,名,A1
el libro,el libro,书,名,A1
```

### 进度导出 JSON

「设置 → 导出学习进度」生成的 JSON 结构（节选，示例数值仅用于说明字段含义）：

```json
{
  "ver": 2,
  "set": {
    "lang": "ja",
    "level": "N5",
    "goal": 20,
    "theme": "dark",
    "ttsMode": "online",
    "rate": 0.9,
    "defLang": "zh"
  },
  "langLv": { "ja": "N5", "es": "A2", "ko": "A1" },
  "rec": {
    "会う|あう": { "due": 1797490000000, "iv": 1, "ease": 2.5, "reps": 1, "wrong": 0, "fav": false, "t": 1797400000000 },
    "es:la casa|la casa": { "due": 1797490000000, "iv": 1, "ease": 2.64, "reps": 1, "wrong": 0, "fav": false, "t": 1797400000000 }
  },
  "days": { "2026-12-16": { "n": 20, "r": 8, "k": 0, "a": 1 } },
  "streak": 3,
  "grammar": {
    "rec": {
      "g-n5-1": { "seen": 1, "state": 2, "reps": 2, "right": 2, "wrong": 0, "fav": true, "last": 1797400000000 },
      "g-es-a1-1": { "seen": 1, "state": 1, "reps": 1, "right": 1, "wrong": 0, "fav": false, "last": 1797400000000 }
    }
  },
  "libs": { "es:ai-a1": { "name": "AI 生成 · A1", "lv": "A1", "lang": "es", "at": 1797400000000, "n": 20 } },
  "_note": "默认导出不含词库词条，可在「词库」页重新下载"
}
```

- `rec`：单词学习记录，键为单词 id（日语 `表記|かな`，其他语言 `语言:单词|读音`）；`due` 为下次复习时间戳（毫秒），`iv` 为间隔天数，`ease` 为难度因子。
- `days`：每日计数（`n` 新学、`r` 复习、`k` 五十音 / 字母表、`a` AI）；`grammar.rec`：语法学习记录；`libs`：联网 / AI 词库元数据（含 `lang`）。
- 导入时会与本地已有数据合并；缺少 `rows` 的联网词库会保留本地已有词条。

### AI 服务商 Base URL 示例

| 服务商 | Base URL |
| --- | --- |
| OpenAI 官方 | `https://api.openai.com/v1` |
| DeepSeek 官方 | `https://api.deepseek.com/v1` |
| OpenRouter | `https://openrouter.ai/api/v1` |
| Moonshot / Kimi | `https://api.moonshot.cn/v1` |
| 通义千问（兼容模式） | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| 智谱 GLM | `https://open.bigmodel.cn/api/paas/v4` |
| SiliconFlow 硅基流动 | `https://api.siliconflow.cn/v1` |
| Groq | `https://api.groq.com/openai/v1` |
| 本地 Ollama | `http://localhost:11434/v1` |

## 项目结构

```text
.
├── .editorconfig / .gitattributes / .gitignore
├── LICENSE / README.md / CONTRIBUTING.md / CODE_OF_CONDUCT.md / CHANGELOG.md
├── package.json                       # 仅用于 npm test（零依赖，Node 内置测试运行器）
├── build.gradle / settings.gradle / gradle.properties
├── jpm.keystore                       # 固定签名密钥（云构建与本地构建复用，有意提交）
├── apk/
│   ├── jpmaster-debug-v1.9.apk        # v1.9 归档 APK
│   └── jpmaster-debug-v2.0.apk        # v2.0 归档 APK（七国语言）
├── docs/
│   ├── RELEASE_NOTES_v1.9.md          # v1.9 发布说明
│   ├── RELEASE_NOTES_v2.0.md          # v2.0 发布说明（七国语言 / 遗忘曲线 / 桌面自动化）
│   └── social-preview.png             # 社交预览图（1280×640）
├── desktop/                           # 桌面自动化脚本（自动更新 + 自动发布）
│   ├── README.md                      # 桌面脚本使用说明
│   ├── scripts-auto.mjs               # Node 核心：release / update / watch
│   ├── auto-release.ps1 / auto-update.ps1
│   └── 一键发布.cmd / 一键更新.cmd / 监听自动发布.cmd
├── .github/
│   ├── ISSUE_TEMPLATE/                # Issue 表单（Bug / 功能建议）与入口配置
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── build-from-zip.yml         # 云构建 debug APK 并发布 apk-latest
│       └── ci.yml                     # JS 语法检查、数据完整性与工程一致性测试
├── tests/                             # Node 内置测试（node --test）
│   ├── helpers.mjs                    # 测试公共工具与课程数据加载器
│   ├── data.test.mjs                  # 7 门语言词库 / 语法 / 字母表校验
│   ├── assets.test.mjs                # JS 语法、资源引用、多语言接线、md.js 渲染
│   └── project.test.mjs               # 版本一致性、模板、工作流、桌面脚本规范
└── app/
    ├── build.gradle                   # applicationId / 版本号（2.0 / 10）/ 固定签名配置
    └── src/main/
        ├── AndroidManifest.xml        # 应用名：语言骚舒者
        ├── java/com/jpmaster/jp/MainActivity.java   # WebView + 多语言 TTS + 在线语音 + HTTP / 剪贴板桥
        ├── res/                                      # 各密度图标、自适应图标、配色
        └── assets/
            ├── ui.html        # 界面骨架与脚本加载顺序（含语言切换条）
            ├── style.css      # 深浅双主题样式（含多语言组件）
            ├── app.js         # 业务逻辑：课程切换 / SM-2 / 词库 / 语法 / 字母表 / AI / 设置
            ├── md.js          # 迷你 Markdown + LaTeX + Mermaid + 图表渲染器
            ├── data_kana.js   # 日语五十音数据
            ├── data_vocab.js  # 日语内置词库 421 词
            ├── data_grammar.js# 日语内置语法 92 条
            ├── data_es.js     # 西班牙语课程（50 词 / 15 语法 / 字母表 / 提示词）
            ├── data_ko.js     # 韩语课程（50 词 / 15 语法 / 谚文字母 / 提示词）
            ├── data_fr.js     # 法语课程
            ├── data_de.js     # 德语课程
            ├── data_ru.js     # 俄语课程
            ├── data_it.js     # 意大利语课程
            └── data_courses.js# 课程注册表（汇总 7 门语言并补全默认值）
```

## 开发与测试

**环境要求**：Node.js ≥ 20（仅测试用，零依赖，无需 `npm install`）、JDK 17、Gradle 8.5、Android SDK 34。

```bash
# 运行全部测试：语法检查 + 数据完整性 + 工程一致性（共 21 个用例）
npm test
# 等价于：node --test tests/

# 只做 JS 语法检查（app.js / md.js / 11 个数据脚本）
npm run check:js
```

测试覆盖内容：

- `tests/data.test.mjs`：日语语法 92 条、词库 421 词、五十音 6 段；7 门语言课程元数据与提示词；6 门新增语言各 50 词（每级 10 词）五列格式 / 读音规则 / 去重；各 15 条语法（每级 3 条）字段与双语例句；全部课程的字母表行结构与读音对齐；汇总断言 721 词 / 182 条语法。
- `tests/assets.test.mjs`：全部 JS 资源通过 `node --check`；`ui.html` 引用与脚本加载顺序、多语言容器齐全；`app.js` 多语言核心函数与 SM-2 逻辑保持；`md.js` 在无 DOM 环境下渲染标题、粗体、代码、列表、表格与 LaTeX。
- `tests/project.test.mjs`：版本号（`versionName` / `getVersion()` / `package.json` / `CHANGELOG.md` / 发布说明 / README）一致；Manifest 应用名「语言骚舒者」与签名配置；文档、模板、`desktop/` 自动化脚本齐全；工作流 YAML 基本规范；仓库不残留构建产物目录。

### 代码风格

- 文本文件统一 UTF-8（无 BOM）、LF 换行，由 `.editorconfig` 与 `.gitattributes` 约束。
- JavaScript 使用两空格缩进、单引号、语句末尾分号；新增函数请在注释中说明职责与参数含义。
- 数据文件（`data_*.js`）中的字符串统一用单引号；法语、意大利语撇号请使用排版撇号 `’`（U+2019），避免与 JS 单引号冲突。
- Java / Gradle 使用四空格缩进；桥接方法（`@JavascriptInterface`）请写清用途。
- 新增语言：在 `data_xx.js` 中定义完整课程对象（词库、语法、字母表、提示词、读音规则等）并挂到 `window.COURSE_EXTRA`，在 `data_courses.js` 的 `order` 中登记，在 `ui.html` 中引入脚本，并补充 `tests/` 用例。
- 修改 `app.js` 或数据文件后请先跑 `npm test`；改动 Java 或 Gradle 配置后请按「方式三」本地构建一次确认 APK 可编译。

### 提交与分支规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：`feat` / `fix` / `docs` / `refactor` / `test` / `ci` / `chore`，可带作用域，如 `feat(lang): …`、`fix(speech): …`。分支命名与 PR 流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 云构建工作流

`.github/workflows/build-from-zip.yml`（推送 `main` / `master` 或手动触发）：

1. **定位工程**：根目录存在 `settings.gradle` 与 `app/` 时直接使用；否则查找根目录下最新的 `*.zip` 解压。
2. **固定签名**：缺少 `jpm.keystore` 时用 `keytool` 生成（RSA 2048，storepass `jpmPass123`，alias `jpm`），并自动提交回仓库；之后每次构建都复用它。
3. **JDK 17 + Gradle 8.5**（`actions/setup-java@v4` + `gradle/actions/setup-gradle@v3`）。
4. **Android SDK**：使用 runner 自带的 `ANDROID_HOME`，缺少 `platforms/android-34` 时用 `sdkmanager` 自动补装。
5. `gradle --no-daemon assembleDebug` → 收集 debug APK → 上传 Artifacts `jpmaster-apk` → 发布到 Release `apk-latest`（名称「语言骚舒者 APK（最新构建）」）。

`.github/workflows/ci.yml`（推送 / PR 到 `main` / `master` 或手动触发）：在 Node 20 上运行 `npm test`，执行前端资源、数据与工程规范检查。

桌面端 `desktop/` 脚本的 `release` 流程正是复用这套工作流：推送源码 → 等待本工作流构建成功 → 下载 `apk-latest` 中的 APK 到本地 `apk\`。

## 常见问题

- **朗读没声音**：默认使用「在线语音」，需要联网；断网或免费发音源不可用时，可在设置里切到「系统 TTS」，并确认系统已安装对应语言的语音包（日语 / 西班牙语 / 韩语 / 法语 / 德语 / 俄语 / 意大利语）。部分品牌手机需在 系统设置 → 文字转语音 中下载语音数据。
- **切换语言后界面没变化**：请确认点击的是首页顶部语言条或「设置 → 学习语言 → 保存设置」；切换后标题栏、首页封面、Tab 名称与字母表都会更新。
- **找不到某门语言的语法 / 字母表**：每门语言的语法条目数与字母表分区不同（例如韩语有辅音 / 元音两个分类，俄语 33 个字母分 6 行）；在对应 Tab 中切换等级或分类即可。
- **AI 报 401 / 404**：检查 API Key、Base URL（一般以 `/v1` 结尾）与模型名是否正确。
- **拉不到模型列表**：部分服务商不开放 `/models`，直接填写模型名即可。
- **升级要卸载重装**：说明构建时缺少固定签名，确认仓库根目录有 `jpm.keystore` 且 Actions 具备 `contents: write` 权限。
- **数据会丢吗**：学习数据存在 WebView `localStorage`，卸载即清空，请定期「导出学习进度」保存 JSON。
- **桌面「一键发布」提示未找到令牌 / 403**：确认 `桌面\GitHub_Uploader\token.txt` 存在、令牌有 Contents 读写权限且未过期；工作流文件更新还需 Workflows 权限。
- **桌面「一键发布」提示等待构建超时**：到 GitHub Actions 页面查看「Build Debug APK」运行记录；确认工作流未被禁用、仓库 Actions 额度正常。
- **下载词库提示解析失败**：解析器会显示下载到的首行内容；若为 HTML 错误页或 404 文案，通常是镜像暂时不可用，重试或切换镜像即可。

## 贡献指南

欢迎提交 Issue 和 Pull Request！开始之前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)（分支命名、提交规范、数据文件约定、测试要求与 PR 检查清单）以及 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

- 报告 Bug：[新建 Bug Issue](https://github.com/haikesong2000-112/jpmaster/issues/new?template=bug_report.yml)
- 建议新功能：[新建功能建议](https://github.com/haikesong2000-112/jpmaster/issues/new?template=feature_request.yml)
- 发现安全问题：请勿在公开 Issue 中粘贴 API Key、签名密钥或个人信息，通过仓库维护者私下联系。

## 更新日志

完整历史见 [CHANGELOG.md](CHANGELOG.md)，各版本发布说明见 `docs/RELEASE_NOTES_v*.md`。

### v2.0（当前版本）

| 改动 | 说明 |
| --- | --- |
| 🌐 新增 6 门语言 | 在日语基础上新增西班牙语、韩语、法语、德语、俄语、意大利语；每门语言 50 个内置词（每级 10 词）、15 条语法（每级 3 条）、独立字母表、问候语、系统提示词与快捷提问 |
| 📈 遗忘曲线覆盖全部语言 | 所有语言共用简化 SM-2 间隔重复（忘记 10 分钟、模糊短间隔、认识正常间隔、秒懂长间隔、最长 365 天），词义测验与拼写测验同样计入复习曲线；单词 id 按语言隔离，日语旧进度沿用 |
| 🎨 更名「语言骚舒者」 | 应用名、桌面图标名称（AndroidManifest label）、页面标题、关于页与品牌文案统一更新；包名 `com.jpmaster.jp` 与固定签名不变，可直接覆盖升级 |
| 🔧 代码优化与重构 | 新增课程注册表 `data_courses.js` 与多语言数据文件；`app.js` 以「课程运行时」统一驱动等级 / 词库 / 语法 / 字母表 / AI 提示词 / 词库下载命名；`MainActivity.java` 支持多语言 TTS 与在线语音缓存；移除硬编码的日语提示词与快捷提问常量 |
| 🖥 桌面自动化 | 新增 `desktop/` 脚本：一键更新（自动同步源码 + 下载 APK + 脚本自更新）、一键发布（检测变化自动上传 GitHub 并等待构建、下载新 APK）、监听自动发布；脚本自身从仓库 `desktop/` 自动更新 |
| ✅ 测试增强 | 测试用例 13 → 21 个：覆盖 7 门语言词库 / 语法 / 字母表、多语言界面容器、课程隔离函数、桌面脚本规范等 |

v1.9 的「语法学习模块」详细发布说明见 [docs/RELEASE_NOTES_v1.9.md](docs/RELEASE_NOTES_v1.9.md)，v2.0 详见 [docs/RELEASE_NOTES_v2.0.md](docs/RELEASE_NOTES_v2.0.md)。

## 许可证与致谢

本项目基于 [MIT License](LICENSE) 开源。

- 日语词库数据来源：[5mdld/anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks)（eggrolls JLPT 一万词）、[elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list)；数据版权归各自作者所有。
- 西班牙语 / 韩语 / 法语 / 德语 / 俄语 / 意大利语的词库、语法、字母表与提示词为本项目内置原创整理，欢迎通过 Issue 校对指正。
- 在线发音来自公开的免费发音接口，仅用于个人学习；AI 功能由用户自行配置的模型服务提供。
