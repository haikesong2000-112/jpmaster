# 语言骚舒者 · 七国语言离线学习 App

[![Build Debug APK](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml)
[![CI](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml)
[![Latest APK](https://img.shields.io/badge/APK-v2.4-ff6b6b?logo=android&logoColor=white)](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Android 5.0+](https://img.shields.io/badge/Android-5.0%2B%20(API%2021%2B)-3ddc84?logo=android&logoColor=white)

![语言骚舒者 · 七国语言学习](docs/social-preview.png)

**语言骚舒者**（LangMaster，原名「日本語マスター / JPMaster」）是一款开源、**零第三方依赖**的离线多语言学习 Android 应用，一次学会 **7 种语言**：

🇯🇵 日语 · 🇪🇸 西班牙语 · 🇰🇷 韩语 · 🇫🇷 法语 · 🇩🇪 德语 · 🇷🇺 俄语 · 🇮🇹 意大利语

- **学习引擎（FSRS / SM-2 可切换）**：默认使用 **FSRS**（稳定性 / 难度 / 可提取性模型），可在设置里切回与旧版一致的 **SM-2**；旧记录自动无损迁移，已排好的到期时间不变。
- **复习队列上限与顺延提示**：到期词按 `due` 排序，每日复习上限可配（默认 60），超出上限的到期词明确提示并顺延，不会被静默截断。
- **语法练习**：语法页新增「🖊 语法练习」与「🔥 易错特训」——释义 / 句型 / 结构用法 / 用法辨析 / 例句辨析 5 种题型，即时解析、正确率统计、错题回顾与只练错题；错题同步进入 AI 易错上下文。
- **考试倒计时（7 门语言，始终可见）**：日语 JLPT 自动按官方 7 月 / 12 月第一个周日计算；DELE / TOPIK / DELF-DALF / Goethe-TestDaF / ТРКИ / CILS-CELI 未填写日期时按常见考季估算「下一场预计考期」（标明预计、以官方为准，随日期滚动），填写准确报名日期后按自定义考期覆盖；首页倒计时卡始终显示剩余天数、备考进度与阶段提示，目标等级随当前学习等级联动并逐语言校验。
- **字母与词句发音（离线即时）**：7 门语言的字母 / 假名 / 谚文字母共 **387 个字符全部内置离线音频**（`assets/letter_audio`），点击字母表或字母测验由原生 `speakLetter` 直接播放本地 mp3；内置单词与全部语法例句（1,373 条）另内置**离线词句音频**（`assets/offline_audio`），`speakNet` 优先本地播放——毫秒级响应、不依赖网络、不会漏读。
- **权威扩展大词库**：日语在线 eggrolls 一万词；其他 6 门语言除 200 词中文校准「官方推荐词库」外，新增**权威扩展大词库**（每语言 3,000–6,000 词，合计约 30,000 词）：延世韩国语词表（中文）、Goethe-Institut A1–B2、OpenRussian、Wiktionary + FrequencyWords、SpanishDictionaryCreator、subtlex-it + FreeDict；词库页一键下载，英文释义可用 AI 译中文。
- **UI 视觉升级 & 底部版权**：每门语言独立动态强调色，玻璃拟态顶栏 / 底栏、渐变封面、图标气泡快速入口、微动效与宽屏适配；全部页面底部标注 `© 2026 haikesong2000-112（语言骚舒者 / LangMaster）· MIT License`。
- **发音稳定性**：内置字母 / 单词 / 例句直接命中离线音频；在线语音对词组与整句优先 Google Translate TTS（双域名），单个单词有道优先 + Google 兜底（v2.4 修复有道对多词短语 / 整句返回 500 导致例句无声的问题）；缓存原子写入 + 文件头校验 + 损坏自动重下；MediaPlayer 失败自动回退系统 TTS，系统 TTS 支持语言代码回退。
- **AI 遗忘数据闭环**：AI 上下文自动携带当前语言的词库统计、**易错单词（错误 / 遗忘次数、间隔）与易错语法**，支持「🎯 易错词特训」；AI 生成词库有结构校验 + 失败重试 + 快照回滚。
- **安全**：v2.1 起签名密钥与密码**不再进入仓库**，CI 通过 GitHub Actions Secrets 注入私有签名；API Key 经 Android Keystore AES-GCM 加密保存、不随备份导出；桌面自动化脚本不再自动覆盖自身，令牌存 Windows 凭据管理器。
- **原生壳零依赖**：一个 Java 文件承载 WebView、多语言在线语音 / 系统 TTS、HTTP 桥与安全存储桥；前端为单页 HTML/CSS/JS，所有数据内置在 APK，断网也能学。
- **Gradle Wrapper + 云构建**：仓库自带 `gradlew`（Gradle 8.5），GitHub Actions 自动编译并发布 APK 到 Release `apk-latest`。

> 当前版本：**v2.4**（`versionCode 14` / `versionName "2.4"`）。包名仍为 `com.jpmaster.jp`。
> 签名密钥在 v2.1 已轮换：v1.9 / v2.0 使用的密钥曾随仓库公开，已作废；从旧版升级到 v2.1+ **需先卸载旧版一次**（建议先在旧版导出学习进度 JSON，安装后导入）。v2.1 → v2.2 → v2.3 → v2.4 及后续版本保持同一私有签名，可直接覆盖升级。

## 目录

- [支持的语言](#支持的语言)
- [功能特性](#功能特性)
- [学习引擎：FSRS / SM-2 与复习队列](#学习引擎fsrs--sm-2-与复习队列)
- [下载与安装](#下载与安装)
- [签名与发布（维护者）](#签名与发布维护者)
- [使用指南](#使用指南)
- [AI 编排与生成词库校验](#ai-编排与生成词库校验)
- [桌面自动化（已加固）](#桌面自动化已加固)
- [配置与数据格式示例](#配置与数据格式示例)
- [项目结构](#项目结构)
- [开发与测试](#开发与测试)
- [云构建与 CI 工作流](#云构建与-ci-工作流)
- [常见问题](#常见问题)
- [贡献指南](#贡献指南)
- [更新日志](#更新日志)
- [许可证与致谢](#许可证与致谢)

## 支持的语言

| 语言 | 代码 | 等级体系 | 内置词库 | 官方推荐词库（中文 200 词） | 权威扩展大词库（在线） | 内置语法 | 字母表 / 发音表 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 🇯🇵 日语（日本語） | `ja` | JLPT N5 → N1 | 421 词 | eggrolls JLPT 一万词（含例句 / 声调 / 频次）、elzup 英文词表 | —（日语在线词表已约 10,600 词） | 92 条 | 平假名 / 片假名 × 清音 / 浊音 / 拗音（内置离线音频） |
| 🇪🇸 西班牙语（Español） | `es` | CEFR A1 → C1 | 100 词 | `wordlists/es.json` · 200 词（每级 40） | 6,000 词 · 英文 · SpanishDictionaryCreator 高频 | 15 条 | 27 个字母 + 常见双写（内置离线音频） |
| 🇰🇷 韩语（한국어） | `ko` | CEFR A1 → C1 | 100 词 | `wordlists/ko.json` · 200 词 | 4,027 词 · **中文**+英文 · 延世韩国语 1–6 册（CC BY-SA 3.0） | 15 条 | 谚文辅音（松音 / 送气音）与元音（内置离线音频） |
| 🇫🇷 法语（Français） | `fr` | CEFR A1 → C1 | 100 词 | `wordlists/fr.json` · 200 词 | 6,000 词 · 英文 · FrequencyWords + Wiktionary | 15 条 | 26 个字母及法语读音（内置离线音频） |
| 🇩🇪 德语（Deutsch） | `de` | CEFR A1 → C1 | 100 词 | `wordlists/de.json` · 200 词 | 5,001 词 · 英文 · Goethe-Institut A1–B2（经 deutsch-karten） | 15 条 | 26 个字母 + 变元音 ä ö ü + ß（内置离线音频） |
| 🇷🇺 俄语（Русский） | `ru` | CEFR A1 → C1 | 100 词 | `wordlists/ru.json` · 200 词 | 5,900 词 · 英文 · OpenRussian（CC BY-SA 4.0） | 15 条 | 33 个西里尔字母（内置离线音频） |
| 🇮🇹 意大利语（Italiano） | `it` | CEFR A1 → C1 | 100 词 | `wordlists/it.json` · 200 词 | 3,170 词 · 英文 · subtlex-it + FreeDict（MIT） | 15 条 | 21 个本土字母 + 5 个外来字母（内置离线音频） |
| **合计** | 7 门 | — | **1021 词** | 6 语言各 200 词（另含日语在线词表） | **约 30,000 词**（6 语言扩展词库） | **182 条** | 7 套字母表 · 387 个字符离线发音 |

- 日语词库：N5 91 / N4 76 / N3 84 / N2 90 / N1 80；新增 6 门语言离线内置均为 A1–C1 **每级 20 词（共 100 词）**。
- **官方推荐词库**（其他 6 门语言）：`wordlists/<lang>.json` 每语言 200 词（A1–C1 每级 40 词），包含该语言全部内置 100 词 + **100 个新增高频词**，中文释义；词库页可「一键导入全部」或按等级下载。
- **权威扩展大词库**（其他 6 门语言）：`wordlists/rich/<lang>.json`，每语言 3,000–6,000 词（合计约 30,000 词），由上游权威开源词典整理而成（来源与许可写入文件元数据并在词库页展示）；韩语为中文释义（附英文），其余为英文释义（可用「🤖 全部译完」AI 译成中文或切换英文释义显示）；下载后按等级拆分入库，可单独删除。
- 每门语言还内置：默认问候语、专属系统提示词与提示词预设、语法辨析快捷提问、朗读示例句、AI 生成词库示例行与读音校验规则。

## 功能特性

| 模块 | 说明 |
| --- | --- |
| 🌐 多语言切换 | 首页顶部语言条一键切换 7 门语言；每门语言独立保存当前等级、单词记录、语法进度、字母表进度、收藏、联网 / AI 词库；切换时自动切换界面文案、字母表名称、AI 提示词与语音语言 |
| 📈 背单词（FSRS / SM-2） | 沉浸式全屏卡片 + 顶部控制条（学新词 / 复习 / 词义测验 / 拼写测验 / 中文·EN / 词→义·义→词）；四档评分写入调度器；到期复习队列按每日上限生成并给出顺延提示；8 种排序 + 单词本筛选 |
| 📐 语法学习与练习 | 每门语言离线内置语法点（日语 92 条、其余各 15 条）：句型、中文释义、结构 / 用法、易错说明与 2 组双语例句；等级筛选、跨等级搜索、收藏 / 未掌握 / 易错筛选、卡片自评、四选一测验与 AI 讲解；新增「🖊 语法练习」5 种题型（释义 / 句型 / 结构用法 / 用法辨析 / 例句辨析）+ 即时解析 + 「🔥 易错特训」+ 错题回顾与只练错题 |
| ✍️ 字母表 / 五十音 | 按语言显示五十音图、谚文字母、西里尔字母或拉丁字母表及读音；**387 个字符全部内置离线 mp3 发音（v2.3）**，点击字符 / 字母测验由原生 `speakLetter` 直接本地播放，毫秒级即时响应；点击累计次数；随机测验 + 正确率统计 |
| 🌐 词库中心 | 按语言隔离：日语在线下载 eggrolls JLPT 一万词（N5→N1 分库）；其他 6 门语言提供中文校准**官方推荐词库**（200 词，每级 40）+ **权威扩展大词库**（3,000–6,000 词，合计约 30,000 词，来源含延世韩国语、Goethe-Institut、OpenRussian、Wiktionary、FrequencyWords 等，按等级拆分入库、可删除）；所有语言支持自定义链接、粘贴导入（竖线 / CSV / JSON）、AI 按等级生成（结构校验 + 失败重试 + 撤销回滚）、英文释义一键译中文 |
| 🤖 AI 老师 | 任意 OpenAI 兼容接口；对话自动携带当前语言 + 词库统计 + **易错单词 / 易错语法**；快捷提问随语言变化并新增「易错词特训」；6 套提示词预设随语言生成；支持官方 `/models`、思考强度、最大输出 Token 与流式输出 |
| 🔐 API Key 安全 | Android 7.0+ 通过 Android Keystore AES-256-GCM 加密存入系统安全存储（API 21–22 退化为应用私有存储）；自动清理旧版 localStorage 明文 Key；导出备份永不包含 Key；浏览器预览环境回退本地存储并在界面说明风险 |
| 🔊 语音 | 默认在线语音（按语言下载 mp3 并本机缓存），失败回退系统 TTS（按 BCP-47 切换 Locale）或浏览器朗读；支持语速调节与试听。**字母 / 假名 / 谚文字母使用内置离线音频（`speakLetter`）**，点击毫秒级播放；单词 / 例句在线语音 7 种语言优先有道发音源，缓存原子写入 + 文件头校验 + 损坏重下，播放失败自动回退系统 TTS，系统 TTS 支持语言代码回退 |
| 🎨 UI 与版权 | 每门语言独立动态强调色、光晕背景、玻璃拟态顶栏 / 底栏、渐变封面、图标气泡快速入口、微动效与宽屏居中布局；所有页面底部与关于页标注 `© 2026 haikesong2000-112（语言骚舒者 / LangMaster）· 保留所有权利 · MIT License` |
| 🔤 Markdown 渲染 | `md.js` 零依赖渲染：标题 / 列表 / 表格 / 代码块、LaTeX 公式、Mermaid 图表、`chart` 数据图；流式输出节流重绘 |
| 🎯 考试倒计时 | 全部 7 门语言：JLPT（留空自动按官方 7 月 / 12 月首个周日，可自定义覆盖）、DELE、TOPIK、DELF / DALF、Goethe / TestDaF、ТРКИ（TORFL）、CILS / CELI（设置中按报名场次填写日期）；每门语言独立保存考期与目标等级，卡片显示剩余天数、考期、备考进度与分阶段提示，未设置时引导去设置 |
| ⚙️ 设置与备份 | 学习语言、每日新词目标、**每日复习上限**、**复习算法（FSRS / SM-2）**、主题、语音、释义语言、考试日期与目标等级（按语言独立）、进度导出 / 导入（不含 API Key） |

## 学习引擎：FSRS / SM-2 与复习队列

调度逻辑在独立纯模块 `app/src/main/assets/scheduler.js`，不依赖 DOM，可在 Node 中直接单测。

### 两种算法（可切换，进度互通）

| 算法 | 说明 |
| --- | --- |
| **FSRS（默认）** | 基于公开 FSRS-5 默认权重的轻量实现：为每张卡片维护稳定性 `S`、难度 `D`（1–10）、状态 `0 新卡 / 1 学习中 / 2 复习中 / 3 重学中`、遗忘次数 `lapses`；可提取性 `R(t,S) = (1 + 19/81 · t/S)^-0.5`；目标保持率 0.9，最大间隔 36500 天；新卡学习步骤：Again 1 分钟 / Hard 5 分钟 / Good 10 分钟 / Easy 直接毕业；复习成功按难度与可提取性增长稳定性，忘记进入重学（10 分钟）并按公式回退稳定性 |
| **SM-2（经典）** | 与 v1.9/v2.0 行为一致：忘记 → 10 分钟、`ease -0.22`、`reps=1`；模糊 → `iv<1` 取 0.5 天否则 `×1.25`（上限 60 天）、`ease -0.08`；认识 → `iv<1` 取 1 天否则 `×ease`（上限 180 天）；秒懂 → `iv<1` 取 3 天否则 `×ease×1.35`（上限 365 天）、`ease +0.14`；`ease` 范围 1.3–3.2 |

- 记录结构 `S.rec[wordId]` 兼容旧字段 `{ due, iv, ease, reps, wrong, fav, t }`，FSRS 额外写入 `s / d / state / lapses / step / last`；`iv` 始终同步为当前间隔（天），因此旧的「已掌握（iv ≥ 21 天）」等统计保持有效。
- **旧 SM-2 → FSRS 无损迁移**：缺少 `s/d` 的旧记录由 `ensureFSRS()` 按「旧间隔天数 ≈ 初始稳定性、旧 `ease` 映射为难度」推导，`last` 由 `due - iv` 反推，`due` 不变，首次复习从原到期时间继续；切换回 SM-2 同样兼容 FSRS 记录（`iv/due/ease` 已同步维护）。
- 设置页可随时在 **FSRS（推荐）** 与 **SM-2（经典）** 之间切换，切换本身不会丢失进度。

### 复习队列与每日上限

- `Scheduler.buildReviewQueue(words, rec, { now, dailyLimit, doneToday })`：筛选 `due ≤ now` 的单词，按 `due` 从早到晚排序，按「每日上限 − 今日已复习」截取，返回 `{ queue, dueTotal, deferred, remaining, limit }`。
- `S.set.reviewLimit` 默认 **60**，设置页可配置 10–500；首页显示「今日复习 x/上限」，词汇页计划卡显示「本轮 N 词 · 算法」。
- 当到期词超过今日额度时：首页提示、词汇页计划卡与复习入口都会显示「今日复习已达上限（X 词 / 已复习 Y），还有 N 个到期词顺延到明天」，**不会静默丢弃**。
- 新词队列：按每日新词目标取剩余额度，不再有 `Math.min(rest, 30)` 的隐式 30 词上限。

## 下载与安装

### 直接下载 APK

| 渠道 | 位置 |
| --- | --- |
| CI 最新构建 | [Releases → apk-latest](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest) → `jpmaster-debug.apk` |
| Actions Artifacts | 对应运行页面 → `jpmaster-apk`（zip 包，需解压） |

仓库不再归档 APK 文件（旧归档已随旧签名密钥移除）。安装要求：Android 5.0+（API 21+）。
Release `apk-latest` 每次构建都使用 GitHub Actions Secrets 中的同一把私有密钥签名，v2.1 之后的版本可直接覆盖升级。

> **从 v1.9 / v2.0 升级到 v2.1**：签名密钥已更换，请先在旧版「设置 → 导出学习进度」保存 JSON → 卸载旧版 → 安装 v2.1 → 在 v2.1「设置 → 导入」恢复数据。

### GitHub Actions 云构建

1. Fork 本仓库（或在本仓库操作）；在仓库 **Settings → Secrets and variables → Actions** 配置签名 Secrets（见[签名与发布](#签名与发布维护者)）。
2. 进入 **Actions → Build Debug APK → Run workflow**（向 `main` / `master` 推送也会自动触发）。
3. 等待约 1–4 分钟，在 Release `apk-latest` 下载 `jpmaster-debug.apk` 或下载 Artifacts `jpmaster-apk`。

### 本地构建

需要 JDK 17 与 Android SDK（`platforms;android-34`、`build-tools;34.0.0`）。Gradle 由仓库自带的 **Gradle Wrapper** 自动使用 8.5，无需自备 Gradle：

```bash
export ANDROID_HOME=/path/to/android-sdk       # Windows 下设置 ANDROID_HOME 环境变量
./gradlew --no-daemon assembleDebug            # Windows: gradlew.bat --no-daemon assembleDebug
# 产物：app/build/outputs/apk/debug/app-debug.apk
```

本地签名通过环境变量或工程根目录的 `keystore.properties`（已 `.gitignore`）提供，详见下一节；未提供时 debug 构建会回退到本机默认 debug 签名并输出警告（仅限本地开发，**不要用于发布**）。

## 签名与发布（维护者）

**仓库中不保存任何 keystore、密码或 APK 归档**；`.gitignore` 忽略 `keystore.properties`、`*.keystore`、`*.jks`、`signing/`，`npm test` 也会检查并拦截这些文件与旧密码残留。

### 签名配置来源

| 场景 | 方式 |
| --- | --- |
| 本地构建（环境变量） | `JPM_KEYSTORE_FILE`（keystore 路径）、`JPM_KEYSTORE_PASSWORD`、`JPM_KEY_ALIAS`、`JPM_KEY_PASSWORD` |
| 本地构建（文件） | 工程根目录 `keystore.properties`（已忽略，不提交）：`storeFile=../signing/jpm-release.keystore`、`storePassword=…`、`keyAlias=…`、`keyPassword=…` |
| CI 云构建 | GitHub Actions Secrets：`ANDROID_KEYSTORE_BASE64`（keystore 文件 base64）、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`；可选 `ANDROID_CERT_SHA256`（期望的证书 SHA-256，用于构建后强校验） |
| 维护者本机 | `桌面\语言骚舒者\signing\jpm-release.keystore` 与 `keystore.properties`；桌面自动化脚本不会读取、同步或上传此目录 |

- `.github/workflows/build-from-zip.yml` 会校验四项必需 Secrets，缺失即直接失败并提示缺少哪一项；随后解码注入环境变量、用 `./gradlew --no-daemon assembleDebug` 构建，并用 `keytool -printcert` 校验 APK 签名证书指纹（若配置了 `ANDROID_CERT_SHA256` 则强比对），绝不会发布未签名或使用 debug 签名的 APK。
- v2.1 使用的新签名证书 SHA-256 为 `AC:0D:DD:EE:EC:E7:87:30:BF:3E:BF:06:8B:CB:2B:B6:38:31:44:80:9D:CF:90:DE:ED:DD:AF:10:E4:26:61:B5`；旧密钥（v1.9 / v2.0）已作废，不再用于任何构建。
- 如需轮换密钥：重新生成 keystore（不入库）→ 更新本机 `signing\` 与仓库四项 Secrets + `ANDROID_CERT_SHA256` → 在发布说明标注 `BREAKING CHANGE` 提醒卸载重装。

## 使用指南

### 快速上手

1. 打开 App，首页顶部选择语言（🇯🇵 / 🇪🇸 / 🇰🇷 / 🇫🇷 / 🇩🇪 / 🇷🇺 / 🇮🇹）；界面文案、字母表与 AI 提示词随语言切换。
2. 选择等级（日语 N5→N1；其他语言 A1→C1），查看词库总量、已学、待复习、已掌握与今日进度（含复习上限）。
3. 进入 **单词**：点「开始学习」进入全屏卡片，轻点卡片显示释义，底部四档评分写入 FSRS / SM-2；可切到「复习」清到期词（受每日上限约束，超限顺延），或做「测验 / 拼写」。
4. 进入 **语法**：按等级浏览、搜索语法点，点开看详情，用「卡片学习」自评、「语法测验」检验，或用「🖊 语法练习」做 5 种题型的混合练习、「🔥 易错特训」专项练错题；完成页可查看易错回顾并「只练错题」。
5. 进入 **字母表**（日语为「五十音」）：点按字符听发音，或开始随机测验。
6. 进入 **词库**：查看当前语言词表；其他 6 门语言可在「🌐 官方推荐词库」中按等级或一键导入全部 200 词（下载走三镜像重试）；也可用 AI 生成 / 粘贴 / 自定义链接扩充。
7. 进入 **AI** 配置模型后即可提问。
8. 在 **设置** 中调整每日新词目标、每日复习上限、复习算法（FSRS / SM-2）、主题、语音、释义语言与考试日期（每门语言独立），并定期导出学习进度备份。

### 切换语言

- 首页顶部语言条或「设置 → 学习语言」均可切换；每门语言记住上次选择的等级（`S.langLv`），单词记录、语法记录、字母表进度、收藏与联网词库均按语言隔离。
- 单词 id：日语沿用 v1.9 的 `表記|かな`（旧进度无需迁移），其他语言为 `语言:单词|读音`，同一拼写在不同语言下互不冲突。

### 语法与字母表

- 语法浏览：顶部统计（语法总量 / 已学习 / 已掌握 / 练习正确率）、等级筛选、跨等级搜索、筛选 chip（全部 / ⭐ 收藏 / 未掌握 / 易错）；详情含句型、等级与状态、释义、结构 / 用法、说明与易错点、双语例句（可朗读）、练习记录、收藏、标记已掌握与带上下文的 AI 讲解；进度存 `S.grammar.rec[语法id]`（`g-n5-1` / `g-es-a1-1` 等）。
- 卡片学习与语法测验：卡片学习按「需巩固 / 模糊 / 已掌握」自评；语法测验为看语法选释义 / 看释义选语法双向四选一。
- **语法练习（v2.2 新增）**：`grammar-core.js` 生成 5 种题型——释义选择、句型选择、结构 / 用法、用法辨析（说明 / 易错点）、例句辨析；选项去重并优先同等级抽取，作答后显示对错与解析（句型 + 释义 + 易错说明）；答对 / 答错写入 `S.grammar.rec` 与 `S.grammar.practice`，并计入每日 `days.g`；完成页显示正确率与「易错回顾」，支持「🔁 只练错题」与「再来一轮」。「🔥 易错特训」按答错次数降序、未掌握优先出题。语法页与练习内均可切换「卡片学习 / 语法测验 / 语法练习」。
- 字母表：日语（平假名 / 片假名 × 清音 / 浊音 / 拗音）、韩语（辅音 / 元音）、俄语（33 个西里尔字母）、西班牙语 / 法语 / 德语 / 意大利语字母表及读音；点击即按当前语言朗读并累计次数，测验从 4 个选项中选正确读音。

### 考试倒计时（7 门语言）

- **日语 JLPT**：留空时自动计算每年 7 月 / 12 月第一个周日（`exam-core.js`），可显示下一场、备考进度与阶段提示；在设置里填写自定义考期可覆盖。
- **西班牙语 DELE / 韩语 TOPIK / 法语 DELF-DALF / 德语 Goethe-TestDaF / 俄语 ТРКИ（TORFL）/ 意大利语 CILS-CELI**：在「设置 → 考试日期」按你报名的场次填写日期；未填写时首页卡片显示「尚未设置考试日期 · 点击卡片去设置」并引导跳转设置。
- 每门语言独立保存 `{ date, level }`（`S.exams[lang]`，兼容并自动迁移旧版 `jlptDate / jlptLv`）；目标等级 chips 来自当前语言等级体系；卡片显示剩余天数、考期、目标等级、备考进度条（非自动考期以考前 120 天为进度起点）与按剩余天数变化的阶段建议；导出 / 导入备份包含 `exams`。

### 语音

- **字母表 / 五十音发音（v2.3 起离线即时）**：387 个字符的发音 mp3 随 APK 打包在 `assets/letter_audio/<lang>/`（文件名为 `md5(lang|char).mp3`）；点击字符或字母测验时 JS `speakLetter()` 调用原生 `BRIDGE.speakLetter()`，`extractLetterAsset()` 直接读取内置音频（首次复制到缓存）并由本地 MediaPlayer 播放——**无需联网、毫秒级响应、每个字符都有声音**；内置资源缺失时才回退在线语音 → 系统 TTS。`speakNet()` 也会先尝试命中内置字母音频。
- 在线语音（默认，用于单词 / 例句）：按当前语言从在线 TTS 源下载 mp3 并缓存。**日语**：有道词典发音 → 百度翻译 TTS → Google Translate TTS；**其他 6 门语言**：有道词典发音（`dictvoice?le=es|ko|fr|de|ru|it`，优先，实测可用）→ Google Translate TTS 两个域名；全部失败自动回退系统 TTS。同词秒播，连续点击会立即作废旧请求并中断旧连接。
- 缓存与容错：缓存先写 `.part` 临时文件再原子替换；使用缓存前校验文件头与大小，损坏或半截缓存自动删除并重新下载；MediaPlayer 解码失败 / 异常时删除坏缓存并回退系统 TTS。
- 系统 TTS：完全离线，按语言标签（`ja-JP` / `es-ES` / `ko-KR` / `fr-FR` / `de-DE` / `ru-RU` / `it-IT`）切换 Locale，不被支持时回退语言代码（如 `es`）；缺语音包或朗读失败会明确提示。
- 朗读文本会清理组合重音符（如俄语 U+0301）等字符，避免部分在线 TTS 合成失败。

### 数据备份与迁移

学习数据保存在 WebView `localStorage`（键 `jpmaster.v1`），卸载或清除应用数据会丢失。设置里「导出学习进度」默认不含联网词库词条（仅几十 KB），勾选「导出时包含词库词条」可完整备份；**导出的 JSON 永远不包含 API Key**（导入时保留本机已有 Key），导出包含 `langLv / exams / rec / grammar / libs / lastGen` 等字段。从 v1.9 / v2.0 升级到 v2.1+ 因签名轮换需卸载重装一次，请务必提前导出备份；v2.1 起可直接覆盖升级。

## AI 编排与生成词库校验

### 配置模型

在 **AI → 模型配置**：选择服务商预设（OpenAI / DeepSeek / OpenRouter / Moonshot / 通义千问 / 智谱 GLM / SiliconFlow / Groq / 本地 Ollama / 自定义，均为 OpenAI 兼容接口）→ 填 API Key → 点「获取最新」请求 `GET {base}/models` 或手填模型名 → 设置思考强度（`none` 不发送该参数 / `minimal` / `low` / `medium` / `high`）、最大输出 Token（512–32768 或「无限制」）与温度。

- **API Key 保护**：App 中由 `MainActivity` 的 `secureSet / secureGet / secureRemove` 桥保存到 Android Keystore AES-256-GCM 加密存储（Android 7.0+；Android 5.0–6.0 退化为应用私有 SharedPreferences 并写入日志）。启动时自动把旧版 localStorage 中的明文 Key 迁移进安全存储并清理明文；`saveAICfg` 保存到安全存储；`buildExport()` 始终移除 Key；重置数据时删除安全存储中的 Key。浏览器预览环境没有原生桥时会退回浏览器本地存储，界面上有明确风险说明。
- **提示词随语言切换**：`aiSys()` 优先使用用户自定义系统提示词；未自定义时使用当前课程的默认提示词（日语 / 西班牙语 / 韩语 / 法语 / 德语 / 俄语 / 意大利语各自独立）。6 套预设（标准老师 / 单词精讲 / 作文批改 / 会话陪练 / 翻译助手 / 出题机）按当前语言动态生成。
- **跨域降级**：服务商禁止浏览器直连（CORS）时自动改用原生 Java 桥 `HttpURLConnection` 请求（此时为非流式）。

### 遗忘数据 → AI 闭环

`libContext()` 每次对话都会附带（仅当前语言）：

- 当前语言、等级体系、复习算法与词库统计（总量、分级、当前等级已学 / 待复习、今日新学 / 复习、连续打卡）；
- **易错单词**：按「错误次数 ×2 + 遗忘次数」从高到低取最多 15 个，含 `单词|读音|释义|等级|错误 N 次|遗忘 N 次|当前间隔`，并优先加入词条样例；
- **易错语法**：按答错次数排序取最多 8 条；
- 联网 / AI 词库列表、用户提到的词条与当前等级样例（共最多约 40 条）。

快捷提问新增 **「🎯 易错词特训」**：要求 AI 只基于上述易错内容出 6 道练习题并给出薄弱点分析，形成「遗忘数据 → 针对性练习」闭环。

### AI 生成词库：校验、重试与回滚

1. 生成前读取已有词库（按「单词」与「单词|读音」双索引）避免重复；请求最多 2 次：若合格词条不足目标数量，自动把上次不合格原因统计（如「释义必须为中文」「读音不符合规则」「与现有词库重复」）附进提示词重试一次。
2. 每条经 `LibCore.validateGenRow()` 结构校验：字段齐全、单词 / 读音长度 ≤ 24、无 `U+FFFD`、释义必须包含中文、读音符合当前语言书写系统（日语假名 / 韩语罗马音 / 俄语西里尔字母+重音 / 拉丁字母）、不含 `|` 非法分隔符；随后经 `LibCore.cleanGenRow()` 归一化并去重。
3. 全部不合格则放弃入库，本地词库不改动；自检勘误结果再次校验，异常时回退到已通过校验的版本。
4. 入库前保存旧词库快照（`S.lastGen`），写入失败自动回滚；成功后词库页显示「↩ 撤销上次 AI 生成」按钮，可一键恢复到生成前状态。

## 桌面自动化（已加固）

仓库 `desktop/` 目录提供桌面自动化脚本（[desktop/README.md](desktop/README.md)），部署在桌面 `语言骚舒者\tools\`。

| 文件 | 作用 |
| --- | --- |
| `一键更新.cmd` / `auto-update.ps1` | 同步仓库 `main` 的工程源码到本地 `source\` → 下载 Release `apk-latest` 的最新 APK 到 `apk\`；仓库 `desktop/` 脚本有新版时**只提示，不自动覆盖** |
| `一键发布.cmd` / `auto-release.ps1` | 对比本地 `source\` 与仓库，有变化时**要求输入大写 `YES` 二次确认**后上传并等待 Actions 构建成功，再下载新 APK 到 `apk\`；无变化时只下载最新 APK |
| `保存令牌.cmd` / `set-token.ps1` / `read-token.ps1` | 把 GitHub 令牌安全写入 / 读取 Windows 凭据管理器（通用凭据 `LangMaster:GitHubToken`，输入隐藏） |
| `scripts-auto.mjs` | Node 核心（`release` / `update`；`watch` 需显式 `--allow-watch`，默认关闭且不推荐） |

安全约束：

- **不再使用明文令牌文件**：脚本只从环境变量 `GITHUB_TOKEN` / `GH_TOKEN` 或 Windows 凭据管理器读取令牌；旧的 `GitHub_Uploader\token.txt` 已迁移并删除，旧 `upload-to-github.ps1` 也改为优先读凭据管理器。
- **不再自动覆盖脚本自身**：`release` / `update` 不会下载或写入 `tools\` 下的任何文件；脚本更新需人工审查仓库 `desktop/` 后手动替换。
- **常驻监听默认关闭**：已移除 `监听自动发布.cmd` 与 `-Watch` 开关；如确需调试，`node tools\scripts-auto.mjs watch --allow-watch --interval 15 --dry-run`。
- **同步范围不含签名材料**：只同步 `app/**`、`build.gradle`、`settings.gradle`、`gradle.properties`，忽略 `build/`、`.gradle/`、`out/`、`*.iml`、`keystore.properties`、`*.keystore`、`*.jks` 与文档目录。
- 本地无需 JDK / Android SDK：上传后由 GitHub Actions 使用 Secrets 注入的私有签名密钥构建并发布。

```powershell
# 演练（不确认、不写入）
powershell -NoProfile -ExecutionPolicy Bypass -File tools\auto-release.ps1 -DryRun
powershell -NoProfile -ExecutionPolicy Bypass -File tools\auto-update.ps1 -DryRun
```

## 配置与数据格式示例

### 自定义词库（竖线文本）

格式为 `单词|读音|中文释义|词性|等级`（等级可省略，默认取当前选择的等级或归入「自定义」）：

```text
# 日语
無茶苦茶|むちゃくちゃ|乱七八糟|形2|N2
取り敢えず|とりあえず|姑且，暂时|副|N2

# 西班牙语
el aeropuerto|el aeropuerto|机场|名|A2
la estrella|la estrella|星星|名|A1

# 韩语（读音用罗马音）
도서관|doseogwan|图书馆|名|A2

# 法语 / 德语 / 意大利语
le fromage|le fromage|奶酪|名|A2
die Bibliothek|die Bibliothek|图书馆|名|A2
il treno|il treno|火车|名|A2

# 俄语（读音写带重音符号的单词）
книга|кни́га|书|名|A1
```

### JSON / CSV 词库

解析器（`lib-core.js`）自动识别常见字段别名（大小写不敏感）：

| 字段 | 可识别的列名示例 |
| --- | --- |
| 单词 | `word`、`kanji`、`japanese`、`expression`、`term`、`vocab`、`headword`、`spelling`、`表記` |
| 读音 | `kana`、`furigana`、`reading`、`yomi`、`hiragana`、`pronunciation`、`phonetic`、`音`、`読み`、`かな` |
| 释义 | `meaning`、`english`、`translation`、`definition`、`def`、`gloss`、`chinese`、`意味`、`释义`、`中文` |
| 词性 | `pos`、`partofspeech`、`part_of_speech`、`type`、`品詞`、`词性` |
| 等级 | `tags`、`level`、`jlpt`、`grade`、`n1`–`n5`、`a1`–`c1`、`等级`、`级别` |

- 支持每行竖线 / 制表符 / CSV（带表头自动识别；支持引号内逗号与 `""` 转义、BOM、空行、`#` 注释、重复行去重）；以 `{` 或 `[` 开头的内容只按 JSON 解析，损坏的 JSON 直接返回空，不会把字段碎片当词条；HTML 错误页与 `404` 文案直接忽略。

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

「设置 → 导出学习进度」生成的 JSON 结构（节选，数值仅用于说明字段含义）：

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
    "defLang": "zh",
    "scheduler": "fsrs",
    "reviewLimit": 60,
    "ai": { "provider": "openai", "base": "https://api.openai.com/v1", "key": "", "model": "gpt-4o-mini" }
  },
  "langLv": { "ja": "N5", "es": "A2", "ko": "A1" },
  "rec": {
    "会う|あう": { "due": 1797490000000, "iv": 1, "ease": 2.5, "reps": 1, "wrong": 0, "fav": false, "t": 1797400000000 },
    "es:la casa|la casa": {
      "due": 1797490000000, "iv": 1, "ease": 2.5, "reps": 1, "wrong": 0, "fav": false,
      "t": 1797400000000, "last": 1797400000000, "s": 3.173, "d": 5.283, "state": 2, "lapses": 0, "step": 0
    }
  },
  "days": { "2026-12-16": { "n": 20, "r": 8, "k": 0, "a": 1 } },
  "streak": 3,
  "grammar": { "rec": { "g-n5-1": { "seen": 1, "state": 2, "reps": 2, "right": 2, "wrong": 0, "fav": true, "last": 1797400000000 } } },
  "lastGen": { "id": "es:ai-a1", "name": "AI 生成 · A1", "lv": "A1", "lang": "es", "at": 1797400000000, "added": 20, "prev": null },
  "libs": { "es:ai-a1": { "name": "AI 生成 · A1", "lv": "A1", "lang": "es", "at": 1797400000000, "n": 20 } },
  "_note": "默认导出不含词库词条，可在「词库」页重新下载；API Key 不随备份导出，请重新填写"
}
```

- `rec`：单词学习记录，键为单词 id；`due` 为下次复习时间戳（毫秒），`iv` 为间隔天数，`ease` 为 SM-2 难度因子（FSRS 下同步映射自难度），FSRS 额外记录 `s / d / state / lapses / step / last`。
- `days`：每日计数（`n` 新学、`r` 复习、`k` 五十音 / 字母表、`a` AI）；`grammar.rec`：语法学习记录；`libs`：联网 / AI 词库元数据（含 `lang`）；`lastGen`：可用于撤销上次 AI 生成。
- 导入时会与本地已有数据合并；缺少 `rows` 的联网词库保留本地已有词条；不包含 API Key 的备份导入后保留本机原有 Key。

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
├── gradlew / gradlew.bat / gradle/wrapper/   # Gradle 8.5 Wrapper（无需自备 Gradle）
├── docs/
│   ├── RELEASE_NOTES_v1.9.md          # v1.9 发布说明（历史）
│   ├── RELEASE_NOTES_v2.0.md          # v2.0 发布说明（历史）
│   ├── RELEASE_NOTES_v2.1.md          # v2.1 发布说明（安全加固 / FSRS / AI 闭环）
│   ├── RELEASE_NOTES_v2.2.md          # v2.2 发布说明（发音修复 / 官方词库 / 语法练习 / 考试倒计时）
│   ├── RELEASE_NOTES_v2.3.md          # v2.3 发布说明（离线字母发音 / 权威扩展词库 / UI 升级 / 版权）
│   ├── RELEASE_NOTES_v2.4.md          # v2.4 发布说明（单词与例句发音修复 / 倒计时与等级显示修复）
│   └── social-preview.png             # 社交预览图（1280×640）
├── wordlists/                         # 6 门语言词库（在线下载）
│   ├── es.json / ko.json / fr.json / de.json / ru.json / it.json      # 官方推荐词库（200 词/语言，中文）
│   └── rich/                                                          # 权威扩展大词库（各 3,000–6,000 词，约 30,000 词）
│       └── es.json / ko.json / fr.json / de.json / ru.json / it.json
├── desktop/                           # 桌面自动化脚本（已加固，无自更新 / 无明文令牌）
│   ├── README.md
│   ├── scripts-auto.mjs               # Node 核心：release / update（watch 需 --allow-watch）
│   ├── auto-release.ps1 / auto-update.ps1
│   ├── read-token.ps1 / set-token.ps1 # Windows 凭据管理器读写
│   └── 一键发布.cmd / 一键更新.cmd / 保存令牌.cmd
├── .github/
│   ├── ISSUE_TEMPLATE/                # Issue 表单（Bug / 功能建议）与入口配置
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── build-from-zip.yml         # Secrets 注入签名 → Wrapper 构建 → 校验指纹 → 发布 apk-latest
│       └── ci.yml                     # JS 语法、数据、核心逻辑与工程/安全规范测试
├── tests/                             # Node 内置测试（node --test，共 53 个用例）
│   ├── helpers.mjs                    # 测试公共工具与课程数据加载器
│   ├── data.test.mjs                  # 7 门语言词库 / 语法 / 字母表 / 考试配置校验（1021 词 / 182 条）
│   ├── assets.test.mjs                # JS 语法、资源引用、多语言接线、md.js 渲染
│   ├── core.test.mjs                  # SM-2 / FSRS / 队列上限 / 脏数据解析 / wordId 隔离
│   ├── features.test.mjs              # 考试倒计时、语法练习生成、官方词库、发音修复静态检查
│   ├── v23.test.mjs                   # 387 字母离线音频、speakLetter 接线、权威扩展大词库、版权与 UI 升级
│   ├── v24.test.mjs                   # 1,373 词句离线音频、TTS 源顺序、全语言预计考期、等级校验与同步
│   └── project.test.mjs               # 版本一致性、无密钥入库、Wrapper、Secrets、桌面脚本安全
└── app/
    ├── build.gradle                   # applicationId / 版本号（2.4 / 14）/ 环境变量或 keystore.properties 签名
    └── src/main/
        ├── AndroidManifest.xml        # 应用名：语言骚舒者
        ├── java/com/jpmaster/jp/MainActivity.java   # WebView + 多语言 TTS + 在线语音 + HTTP / 剪贴板 / 安全存储桥
        ├── res/                                      # 各密度图标、自适应图标、配色
        └── assets/
            ├── ui.html                # 界面骨架与脚本加载顺序（含底部版权页脚）
            ├── style.css              # 深浅双主题样式 + v2.3 视觉升级
            ├── scheduler.js           # 调度层：SM-2 / FSRS / 复习队列（纯函数，可单测）
            ├── lib-core.js            # 解析与校验层：CSV / JSON / 读音规则 / AI 生成校验 / wordId
            ├── exam-core.js           # 考试倒计时：JLPT 自动考期 / 各考试预计考季 / 自定义考期 / 等级校验纯函数
            ├── grammar-core.js        # 语法练习：5 种题型生成与选项去重 / 易错优先
            ├── letter_audio/          # 字母表离线发音包：387 个 mp3 + manifest.json（按语言分目录）
            ├── offline_audio/         # 内置单词与语法例句离线发音包：1,373 条 mp3 + manifest.json（按语言分目录）
            ├── app.js                 # 界面编排与状态管理（多语言 / 学习 / 词库 / AI / 设置）
            ├── md.js                  # 迷你 Markdown + LaTeX + Mermaid + 图表渲染器
            ├── data_kana.js           # 日语五十音数据
            ├── data_vocab.js          # 日语内置词库 421 词
            ├── data_grammar.js        # 日语内置语法 92 条
            ├── data_es.js / data_ko.js / data_fr.js / data_de.js / data_ru.js / data_it.js
            │                          # 6 门语言课程数据（各 100 词 / 15 语法 / 字母表 / 考试配置 / 提示词）
            └── data_courses.js        # 课程注册表（汇总 7 门语言并补全默认值）
```

## 开发与测试

**环境要求**：Node.js ≥ 20（仅测试用，零依赖，无需 `npm install`）、JDK 17、Android SDK 34；Gradle 由 Wrapper 提供。

```bash
# 运行全部测试：语法检查 + 数据完整性 + 核心逻辑 + 功能（考试/语法练习/词库/字母音频/UI）+ 工程安全规范（共 46 个用例）
npm test
# 等价于：node --test tests/

# 只做 JS 语法检查（app.js / scheduler.js / lib-core.js / exam-core.js / grammar-core.js / md.js / 11 个数据脚本）
npm run check:js
```

测试覆盖内容：

- `tests/data.test.mjs`：日语语法 92 条、词库 421 词、五十音 6 段；7 门语言课程元数据、提示词与考试配置（JLPT 自动考期 / DELE / TOPIK / DELF-DALF / Goethe / ТРКИ / CILS-CELI）；6 门新增语言各 100 词（每级 20 词）五列格式 / 读音规则 / 去重；各 15 条语法（每级 3 条）字段与双语例句；全部课程字母表结构与读音对齐；汇总断言 1021 词 / 182 条语法。
- `tests/core.test.mjs`：SM-2 边界（ease 上下限、忘记重置 10 分钟、模糊 60 天 / 认识 180 天 / 秒懂 365 天上限）；FSRS 新卡四档、复习成功间隔增长、Again 重学、难度 / 稳定性上下限；旧 SM-2 → FSRS 无损迁移与幂等；复习队列按 due 排序 + 每日上限 + 顺延统计；脏 CSV / 嵌套 JSON / 损坏 JSON / HTML 错误页 / 404 文案解析；多语言读音规则；AI 生成校验 / 去重 / 归一化；七国 wordId 隔离。
- `tests/features.test.mjs`：JLPT 官方考期（2026-07-05 / 2026-12-06 / 2025-07-06 / 2025-12-07 等）、自动下一场、自定义考期覆盖 / 过期 / 无效日期回退；6 门语言考试未设置与已设置倒计时；7 门语言语法练习 5 种题型生成（4 选项去重、含正确答案、解析完整）、等级筛选、易错特训排序；`wordlists/*.json` 各 200 词 / 每级 40 词 / 读音规则 / 中文释义 / 去重 / 与内置 100 词互补（+100 新词）；发音修复静态检查（有道优先、cached 线程池、缓存完整性校验、损坏重下、MediaPlayer 失败回退、系统 TTS 语言回退）。
- `tests/v23.test.mjs`：7 门语言字母表全部 387 个字符离线音频覆盖校验（清单数量、`md5(lang|char).mp3` 命名一致、文件存在且 > 500B、MP3/Ogg/RIFF 文件头有效）；JS `speakLetter` 与原生 `speakLetter/extractLetterAsset` 接线检查；`wordlists/rich/*.json` 6 门语言扩展大词库（西 6000 / 韩 4027 / 法 6000 / 德 5001 / 俄 5900 / 意 3170，合计 ≥ 30,000 词）字段 / 等级 / 去重 / 元数据 / 释义语言（韩语中文占比 > 90%）；词库 UI 入口与 5 镜像；底部版权页脚、关于页版权、动态强调色与 UI 升级样式检查。
- `tests/assets.test.mjs`：全部 JS 资源通过 `node --check`；`ui.html` 引用、脚本顺序与多语言 / 设置 / 语法练习容器齐全；`app.js` 多语言、Scheduler / LibCore / ExamCore / GrammarCore 接线、易错词上下文、生成校验与撤销、安全存储与导出移除 Key、官方词库与语法练习函数；`md.js` 无 DOM 渲染。
- `tests/project.test.mjs`：版本号跨文件一致；仓库不得包含 keystore / `keystore.properties` / `.apk` / 旧密码与旧哈希；`build.gradle` 与工作流使用环境变量 / Secrets 签名且无明文密码；Gradle Wrapper 齐全；桌面脚本无 token.txt / 无自更新 / 默认关闭 watcher / 使用 Windows 凭据管理器；文档、官方 / 扩展词库、字母音频清单与模板齐全；仓库无构建产物目录。

### 提交与代码风格

- UTF-8（无 BOM）、LF 换行（`.cmd` / `.bat` 为 CRLF）；JavaScript 两空格缩进、单引号、分号；Java 四空格缩进；纯逻辑优先放入 `scheduler.js` / `lib-core.js` / `exam-core.js` / `grammar-core.js` 并补单元测试。
- 采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：`feat` / `fix` / `docs` / `refactor` / `test` / `ci` / `chore`，可带作用域。更多内容见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 云构建与 CI 工作流

`.github/workflows/build-from-zip.yml`（推送 `main` / `master` 或手动触发）：

1. **定位工程**：根目录存在 `settings.gradle` 与 `app/` 时直接使用；否则查找根目录下最新的 `*.zip` 解压。
2. **校验并注入签名密钥**：从 GitHub Actions Secrets 读取 `ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD`，缺失直接失败；解码 keystore 到 `$RUNNER_TEMP` 并通过 `JPM_KEYSTORE_*` 环境变量传给 Gradle；仓库与日志中不出现密钥内容。
3. **JDK 17 + Gradle Wrapper**：`actions/setup-java@v4` + `gradle/actions/setup-gradle@v3`，使用 `./gradlew --no-daemon assembleDebug` 构建（Wrapper 指向 Gradle 8.5）。
4. **Android SDK**：使用 runner 自带 `ANDROID_HOME`，缺少 `platforms/android-34` 时自动补装。
5. **校验 APK 签名**：`keytool -printcert` 读取证书 SHA-256 并输出；配置了 `ANDROID_CERT_SHA256` 时强比对，不一致则拒绝发布；随后上传 Artifacts `jpmaster-apk` 并发布到 Release `apk-latest`（名称「语言骚舒者 APK（最新构建）」）。

`.github/workflows/ci.yml`（推送 / PR 或手动触发）：Node 20 上运行 `npm test`（数据、核心逻辑、资源、安全与工程规范）。

## 常见问题

- **v2.1 安装时提示「应用未安装」/ 签名不一致**：v2.1 轮换了签名密钥，请先卸载旧版（建议先导出进度 JSON），安装 v2.1 后再导入。
- **朗读没声音 / 偶发不发音（v2.2 已修复）**：v2.2 起 7 种语言优先使用有道在线发音源，缓存损坏会自动重下，播放失败自动回退系统 TTS。若仍遇到个别词无声：确认已联网或切到「系统 TTS」并安装对应语言语音包；可在单词详情点 🔊 重试；也欢迎按 Bug 模板反馈具体单词与网络环境。
- **考试倒计时怎么设置**：日语 JLPT 留空即可自动按官方考期；其他语言到「设置 → 考试日期」按报名场次填写。每门语言保存独立考期与目标等级，点击首页倒计时卡上的等级 chips 可切换目标。
- **切换语言后界面没变化**：请通过首页顶部语言条或「设置 → 学习语言 → 保存设置」切换。
- **API Key 安全吗**：App 内通过 Android Keystore AES-GCM 加密保存，不写入明文存档、不随备份导出；Android 5.0–6.0 退化为应用私有存储；浏览器预览无原生桥时会退回浏览器本地存储（仅用于开发预览，请勿在公共设备保存真实 Key）。
- **FSRS 和 SM-2 数据会混吗 / 切换会丢进度吗**：不会；两种算法共用 `S.rec` 结构，切换时自动兼容 / 迁移，已排好的到期时间保留。
- **到期词太多复习不完**：每日复习上限默认 60，可在设置中调高（10–500）；超出上限的词会明确提示顺延到明天，不会丢失。
- **AI 生成词库失败**：会提示不合格原因统计并自动重试一次；仍不合格则放弃入库、不改动本地词库；入库后可用「↩ 撤销上次 AI 生成」回滚。
- **GitHub Actions 构建失败提示缺少 Secrets**：在仓库 Settings → Secrets and variables → Actions 配置四项签名 Secrets（见[签名与发布](#签名与发布维护者)）。
- **桌面「一键发布」提示未找到令牌 / 403**：运行 `保存令牌.cmd` 把令牌存入 Windows 凭据管理器（或临时设置 `GITHUB_TOKEN` 环境变量）；令牌需 Contents 读写权限。
- **桌面脚本为什么不自动更新了**：v2.1 起出于供应链安全移除了自更新，仓库 `desktop/` 有更新时脚本只打印提示，需人工审查后手动替换。
- **桌面「一键发布」提示等待构建超时**：到 GitHub Actions 查看「Build Debug APK」运行记录，常见原因是 Secrets 缺失或工作流被禁用。

## 贡献指南

欢迎提交 Issue 和 Pull Request！开始前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)（分支命名、提交规范、数据文件约定、签名配置、测试要求与 PR 检查清单）以及 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

- 报告 Bug：[新建 Bug Issue](https://github.com/haikesong2000-112/jpmaster/issues/new?template=bug_report.yml)
- 建议新功能：[新建功能建议](https://github.com/haikesong2000-112/jpmaster/issues/new?template=feature_request.yml)
- 发现问题请**不要**在公开 Issue 中粘贴 API Key、令牌、签名密钥或个人信息。

## 更新日志

完整历史见 [CHANGELOG.md](CHANGELOG.md)，各版本发布说明见 `docs/RELEASE_NOTES_v*.md`。

### v2.4（当前版本）

| 方向 | 改动 |
| --- | --- |
| 🔊 单词与例句发音 | 内置单词与全部语法例句 1,373 条离线 mp3（`assets/offline_audio`），`speakNet` 按「内置字母 → 内置词句 → 在线 TTS → 系统 TTS」优先本地播放；在线 TTS 识别词组 / 例句后改为 Google Translate TTS 双域名优先、有道兜底（整句不再请求有道），单个单词保持有道优先 + Google 兜底，修复部分单词与全部例句无法发音 |
| 🎯 倒计时与等级 | 7 门语言均有自动考期：JLPT 官方考期，DELE / TOPIK / DELF-DALF / Goethe / ТРКИ / CILS-CELI 未填日期时按常见考季估算下一场并标注「预计…以官方为准」，自定义日期覆盖；修复设置页 / 首页 / 倒计时卡等级不同步与跨语言非法等级残留（`ExamCore.pickLevel`、`setCourseLevel`、存档逐语言校验） |
| 🧪 测试 | 新增 `tests/v24.test.mjs`（离线词句音频全量校验、TTS 源顺序、预计考期、等级校验与同步接线），测试 46 → 53 个用例；版本升至 2.4 / versionCode 14 |

### v2.3

| 方向 | 改动 |
| --- | --- |
| 🔊 字母发音 | 7 门语言字母表全部 387 个字符内置离线 mp3 + `manifest.json`；原生 `speakLetter` / `extractLetterAsset` 直接本地播放（毫秒级、不依赖网络），`speakNet` 也优先命中；JS 字母表与测验统一走 `speakLetter`；补齐发音修复（有道优先、缓存校验、失败回退、系统 TTS 语言回退） |
| 📚 权威扩展大词库 | 新增 `wordlists/rich/*.json`（约 30,000 词）：西语 6,000、韩语 4,027（中文 + 罗马音）、法语 6,000、德语 5,001（Goethe A1–B2）、俄语 5,900（带重音）、意语 3,170；词库页「📚 权威扩展大词库」一键下载、按等级入库、可删除，元数据标注来源与许可 |
| 🎨 UI 与版权 | 每门语言动态主题强调色、径向光晕背景、玻璃拟态顶栏 / 底栏、渐变封面、图标气泡快速入口、统一 hover / active / focus 微动效与宽屏居中；全站底部新增 `© 2026 haikesong2000-112（语言骚舒者 / LangMaster）· 保留所有权利 · MIT License` 版权页脚并在关于页同步标注 |
| 🗂 历史归档 | 桌面 `语言骚舒者\历史版本源文件\` 保存 v1.9 / v2.0 / v2.1 / v2.2 / v2.3 源码快照与版本说明（剔除旧密钥与 APK 二进制） |
| 🧪 测试 | 新增 `tests/v23.test.mjs`（字母离线音频全量校验、富词库、版权与 UI 检查），测试 41 → 46 个用例；版本升至 2.3 / versionCode 13 |

### v2.2

| 方向 | 改动 |
| --- | --- |
| 🔧 发音修复 | 7 种语言在线 TTS 增加并优先有道发音源；线程池 cached + 请求取消 + 更短超时；缓存 `.part` 原子写入 + 文件头完整性校验 + 损坏自动重下；MediaPlayer 失败自动回退系统 TTS；系统 TTS 语言代码回退；清理组合重音符 |
| 📚 官方权威词库 | 新增 `wordlists/{es,ko,fr,de,ru,it}.json`：每语言 200 词（A1–C1 每级 40 词，含内置 100 词 + 100 新增高频词）；词库页支持按等级 / 一键全部导入、更新、删除，三镜像重试、幂等合并 |
| 🖊 语法练习 | 新增 `grammar-core.js` 与「语法练习 / 易错特训」：5 种题型（释义 / 句型 / 结构用法 / 用法辨析 / 例句辨析）、即时解析、正确率统计、易错回顾与只练错题；练习错题同步进入 AI 易错上下文 |
| 🎯 考试倒计时 | 新增 `exam-core.js`，全部 7 门语言支持考试倒计时（JLPT 自动考期；DELE / TOPIK / DELF-DALF / Goethe-TestDaF / ТРКИ / CILS-CELI 设置考期）；每语言独立保存考期与目标等级，未设置时引导去设置 |
| 🧪 测试 | 新增 `tests/features.test.mjs`（考试倒计时 / 语法练习 / 官方词库 / 发音静态检查），测试 33 → 41 个用例；版本升至 2.2 / versionCode 12 |

### v2.1

| 方向 | 改动 |
| --- | --- |
| 🔐 安全（P0） | 移除仓库内 keystore 与明文密码并轮换私有签名密钥（CI 从 Secrets 注入，校验签名指纹）；桌面脚本改用 Windows 凭据管理器 / 环境变量、移除脚本自更新、移除默认 watcher 快捷入口、发布需 `YES` 二次确认；API Key 改由 Android Keystore AES-GCM 保存、导出移除 Key |
| 📈 学习引擎（P1） | `scheduler.js` 提供 FSRS（默认）与 SM-2（可切换），旧记录无损迁移；复习队列按 due 排序 + 每日上限可配（默认 60）+ 超限顺延提示，不再静默截断 |
| 🤖 AI 编排（P2） | AI 上下文加入易错单词 / 易错语法与「易错词特训」；AI 生成词库结构校验 + 失败重试 + 自检回退 + 入库快照与撤销回滚 |
| 🏗 工程化（P3） | 抽取 `lib-core.js` 解析 / 校验层与 `scheduler.js` 调度层（可在 Node 单测）；6 门语言词库扩到各 100 词（总 1021 词）；新增 Gradle Wrapper（8.5）；测试 21 → 33 个用例（SM-2/FSRS 边界、脏数据解析、多语言 id 隔离、安全规范等） |

v2.0 详细发布说明见 [docs/RELEASE_NOTES_v2.0.md](docs/RELEASE_NOTES_v2.0.md)，v2.1 详见 [docs/RELEASE_NOTES_v2.1.md](docs/RELEASE_NOTES_v2.1.md)，v2.2 详见 [docs/RELEASE_NOTES_v2.2.md](docs/RELEASE_NOTES_v2.2.md)，v2.3 详见 [docs/RELEASE_NOTES_v2.3.md](docs/RELEASE_NOTES_v2.3.md)，v2.4 详见 [docs/RELEASE_NOTES_v2.4.md](docs/RELEASE_NOTES_v2.4.md)。

## 许可证与致谢

本项目基于 [MIT License](LICENSE) 开源。

- 日语词库数据来源：[5mdld/anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks)（eggrolls JLPT 一万词）、[elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list)；数据版权归各自作者所有。
- 西班牙语 / 韩语 / 法语 / 德语 / 俄语 / 意大利语官方推荐词库（`wordlists/*.json`）：参照开放高频词表 [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) 与 CEFR 常用词范围整理并人工校准中文释义、词性与读音。
- 权威扩展大词库（`wordlists/rich/*.json`）来源：[noe/SpanishDictionaryCreator](https://github.com/noe/SpanishDictionaryCreator)（西语）、[Open Yonsei Korean Vocabulary](https://github.com/Amulopapa67/open-yonsei-korean-vocabulary)（韩语，CC BY-SA 3.0）、[hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) + [pquentin/wiktionary-translations](https://github.com/pquentin/wiktionary-translations)（法语）、[hasharmujahid/deutsch-karten](https://github.com/hasharmujahid/deutsch-karten)（Goethe-Institut 词表 A1–B2，非商业学习用途）、[Badestrand/russian-dictionary](https://github.com/Badestrand/russian-dictionary)（OpenRussian，CC BY-SA 4.0）、[tomcumming/italian-vocab](https://github.com/tomcumming/italian-vocab)（MIT）；各词库文件内保留 `source / license / note` 元数据，版权归各上游作者 / 机构所有，如权利人提出异议我们会及时移除。
- 字母表离线发音（`assets/letter_audio`）在构建时由公开 TTS 接口生成并逐文件校验，仅用于帮助学习者听读字母，随 App 离线提供。
- 在线发音来自公开的免费发音接口（有道 / 百度 / Google），仅用于个人学习；AI 功能由用户自行配置的模型服务提供。
- © 2026 haikesong2000-112（语言骚舒者 / LangMaster）· MIT License。
