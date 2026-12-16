# 日本語マスター · JPMaster

[![Build Debug APK](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/build-from-zip.yml)
[![CI](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/haikesong2000-112/jpmaster/actions/workflows/ci.yml)
[![Latest APK](https://img.shields.io/badge/APK-v1.9-ff6b6b?logo=android&logoColor=white)](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Android 5.0+](https://img.shields.io/badge/Android-5.0%2B%20(API%2021%2B)-3ddc84?logo=android&logoColor=white)

![日本語マスター · JPMaster](docs/social-preview.png)

**日本語マスター（JPMaster）** 是一款开源、**零第三方依赖**的离线日语学习 Android 应用，面向 JLPT **N5 → N1** 备考：

- **原生壳**：一个 Java 文件（`MainActivity.java`）承载 WebView、系统 TTS、在线语音缓存与 HTTP / 剪贴板桥，只用 Android 系统 API，不引入任何第三方库。
- **单页前端**：`ui.html` + `style.css` + `app.js` + 迷你 Markdown/LaTeX/Mermaid 渲染器 `md.js`，连同数据一起打包在 APK 内，**断网也能背单词、看语法、练五十音**。
- **AI 增强（可选）**：任意 OpenAI 兼容接口，支持流式输出、模型列表拉取、AI 例句 / 助记 / 出题 / 翻译词库 / 语法讲解。
- **云构建**：GitHub Actions 自动编译 debug APK 并发布到 Release `apk-latest`，固定签名 `jpm.keystore`，新版本可直接覆盖安装。

> 当前版本：**v1.9**（`versionCode 9` / `versionName "1.9"`），新增「语法学习」模块（内置 N5→N1 共 **92 条**语法点）。

## 目录

- [功能特性](#功能特性)
- [下载与安装](#下载与安装)
- [使用指南](#使用指南)
- [AI 配置](#ai-配置)
- [词库联网](#词库联网)
- [配置与数据格式示例](#配置与数据格式示例)
- [项目结构](#项目结构)
- [开发与测试](#开发与测试)
- [云构建工作流](#云构建工作流)
- [常见问题](#常见问题)
- [贡献指南](#贡献指南)
- [更新日志](#更新日志)
- [许可证与致谢](#许可证与致谢)

## 功能特性

| 模块 | 说明 |
| --- | --- |
| 📐 语法学习（v1.9） | **完全离线**收录 JLPT N5→N1 共 **92 条**语法点（N5 20 / N4 20 / N3 20 / N2 16 / N1 16），每条含句型、中文释义、接续、用法笔记与 2 组日汉对照例句；支持等级筛选、跨等级关键词搜索、收藏 / 未掌握 / 易错筛选、语法详情弹层（可朗读例句、AI 讲解）、卡片自评学习、四选一测验（双向出题）与正确率统计 |
| 📚 背单词 | 「不背单词」风格全屏沉浸卡片 + 顶部控制条（学新词 / 复习 / 词义测验 / 拼写测验 / 中文·EN / 词→义·义→词）；简化 **SM-2** 间隔重复；卡片内 AI 例句；8 种排序（默认 / 假名升降 / 等级升降 / 未学优先 / 最近复习 / 真题高频 / 单词本优先）+ 单词本筛选 |
| 📖 单词详情 | 点击词库任意单词查看有道风格详情：大字词头、声调、假名、发音、中文释义（可对照英文原文）、例句、学习记录，可收藏到单词本，也可直接在详情页向 AI 提问（自动带上该词上下文） |
| 🌐 词库中心 | 内置 **421 词**（N5 91 / N4 76 / N3 84 / N2 90 / N1 80）；联网下载 **eggrolls JLPT 一万词**（中文释义 + 例句 + 声调 + 真题频次，N1–N5 约 10,600 词）；支持自定义链接 / 粘贴 / CSV / JSON / 竖线文本 / AI 生成词库，一键把英文释义全部译成中文 |
| ✍️ 五十音图 | 平假名 / 片假名 / 浊音半浊音 / 拗音全套；点击即朗读；随机测验 + 正确率统计 |
| 🤖 AI 能力 | ① AI 日语老师（对话 / 快捷提问 / 随消息附带词库与学习概况）② AI 例句·助记·搭配（带缓存）③ AI 生成词库（按等级批量造词 + 自检勘误）④ AI 翻译词库释义 ⑤ AI 7 天学习计划 ⑥ 语法 AI 讲解；支持官方 `/models` 拉取模型、思考强度、提示词预设、最大输出 Token 可调 |
| 🔤 Markdown 渲染 | `md.js` 零依赖渲染 AI 输出：标题 / 列表 / 表格 / 代码块、LaTeX 公式（`$...$`、`$$...$$`）、Mermaid（flowchart / sequenceDiagram / pie）、`chart` 数据图表；流式输出时节流重绘 |
| 🔊 语音 | 默认**在线语音**（从免费发音接口下载 mp3 并缓存本机，同词秒播），失败自动回退**系统 TTS**；可关闭语音，支持语速调节与「试听一句」 |
| 🎯 JLPT 倒计时 | 按官方「每年 7 月 / 12 月第一个周日」自动计算下一场考试，显示剩余天数、备考进度条、目标等级与分阶段提示；可在设置中自定义考期 |
| ⚙️ 设置与备份 | 每日目标、默认等级、深浅主题、语音来源与语速、释义语言（中文 / 英文）、进度导出 / 导入 JSON、清空数据、导入自定义词库 |

## 下载与安装

### 方式一：直接下载 APK（推荐）

| 来源 | 位置 | 说明 |
| --- | --- | --- |
| Release `apk-latest` | [Releases → apk-latest](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest) | CI 每次构建自动更新 |
| 仓库归档 | [`apk/jpmaster-debug-v1.9.apk`](apk/jpmaster-debug-v1.9.apk) | v1.9 本地构建校验版：744,001 字节，SHA-256 `80DB956ADA2147F250DD617530CB7F4A4DF4053FE272EB20059C41843933BB18` |

安装要求：Android 5.0+（API 21+）。手机上点开 APK，按提示允许「安装未知来源应用」即可。
所有构建都使用仓库里的固定签名 `jpm.keystore`，后续升级可直接覆盖安装，无需先卸载（会保留学习进度）。

### 方式二：GitHub Actions 云构建（无需本地环境）

1. Fork 本仓库（或直接在本仓库操作）。
2. 进入 **Actions → Build Debug APK → Run workflow**（向 `main` / `master` 推送也会自动触发）。
3. 等待约 3–5 分钟，两种方式取 APK：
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

1. 打开 App，首页显示连续打卡、今日进度、JLPT 倒计时与各等级学习统计。
2. 在底部导航进入 **单词**：先选等级（N5→N1），再点「开始学习」进入全屏卡片；轻点卡片显示释义，底部四档评分（不认识 / 模糊 / 认识 / 秒懂）写入 SM-2 复习计划。
3. 在 **语法** 页按等级浏览或搜索语法点，点开查看详情；也可用「卡片学习」自评或「语法测验」检验掌握程度。
4. 在 **五十音** 页点按假名听发音，或切换到测验模式。
5. 在 **词库** 页下载联网词表、粘贴自定义词库或让 AI 生成词库；在 **AI** 页配置模型后即可提问。
6. 在 **首页 → 设置**（齿轮）里调整每日目标、主题、语音与释义语言，并定期「导出学习进度」。

### 语法学习（v1.9）

- **浏览与筛选**：顶部统计（语法总量 / 已学习 / 已掌握 / 测验正确率）；等级筛选 N5–N1 或全部；搜索框会自动跨全部等级匹配句型、释义、接续、笔记与例句；筛选 chip：全部 / ⭐ 收藏 / 未掌握 / 易错。
- **语法详情**：点击任意语法点查看大字句型、等级与状态徽章、释义、接续、用法笔记、日汉对照例句（可朗读）、练习记录（对 / 错 / 复习次数）、收藏、标记已掌握，以及带语法上下文的「🤖 AI 讲解」。
- **卡片学习**：按未掌握优先抽取最多 15 条；先看句型回忆，再显示释义与例句，底部三档自评（需巩固 / 模糊 / 已掌握）。
- **语法测验**：每轮最多 12 题四选一，支持「看语法选释义 / 看释义选语法」双向切换，答错重置为需巩固。
- **进度保存**：记录在 `S.grammar.rec[语法id]`（id 形如 `g-n5-1`，`state`：0 需巩固 / 1 学习中 / 2 已掌握），随 localStorage、导出 / 导入与重置数据同步。

### 语音与朗读

- **在线语音**（默认）：点词时联网下载 mp3 并缓存到本机，二次同词直接播放；连续点击时旧请求会自动作废，不会「播成上一个词」。
- **系统 TTS**：完全离线，需系统安装日语语音包（系统设置 → 文字转语音 → 日语）；语速可调。
- **关闭**：不朗读。

### 数据备份与迁移

学习数据保存在 WebView `localStorage`（键 `jpmaster.v1`），卸载或清除应用数据会丢失。建议定期在设置里「导出学习进度」并保存 JSON。导出默认**不包含**联网词库词条（文件仅几十 KB），需要完整备份时可勾选「导出时包含词库词条」。

## AI 配置

在 App 内 **AI → 模型配置**：

1. **服务商预设**：OpenAI / DeepSeek / OpenRouter / Moonshot / 通义千问 / 智谱 GLM / SiliconFlow / Groq / 本地 Ollama / 自定义（OpenAI 兼容）。选中后 Base URL 自动填好，也可手填任意兼容接口。
2. **API Key**：只保存在本机 `localStorage`，不会上传到任何第三方服务器。
3. **获取最新模型**：点「获取最新」请求 `GET {base}/models`，按新旗舰优先排序，也可手动填写模型名。
4. **思考强度**：`none`（不发送该参数，最快）/ `minimal` / `low` / `medium` / `high`；非 `none` 时作为 `reasoning_effort` 发送（Claude / Gemini / GLM / Qwen 类同时附 `reasoning: {effort}`）。
5. **最大输出 Token**：512 / 1024 / 2048 / 4096 / 8192 / 16384 / 32768 / 无限制。「无限制」不传 `max_tokens`；o 系 / gpt-5 等推理模型自动改用 `max_completion_tokens`。
6. **提示词**：可自由编辑，内置 6 套预设（标准日语老师 / 单词精讲 / 作文批改 / 会话陪练 / 翻译助手 / 出题机）。
7. **跨域降级**：服务商禁止浏览器直连（CORS）时，自动降级通过原生 Java 桥（`HttpURLConnection`）请求，此时为非流式。

## 词库联网

- **主数据源（中文 · 权威）**：[5mdld/anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks) 的「eggrolls JLPT 一万词」（`deck-source/notes.csv`，约 6.6 MB，N1–N5 共约 10,600 词，据 2010–2025 年 JLPT 真题整理）。每行是一张 Anki 卡片，解析器按牌组名判定等级与真题频次，抽取表記、声调、词性、かな、中文释义与例句，并清洗 HTML 标签与实体。
- **备用数据源（英文）**：`elzup/jlpt-word-list` 的 `out/all.csv`（表头 `expression,reading,meaning,tags`），下载后可用「🤖 一键把全部词库译成中文」写入中文释义 `zh`（保留英文原文，可随时切换）。
- **镜像与重试**：`cdn.jsdelivr.net` → `raw.githubusercontent.com` → `ghproxy.net` 自动重试；网络层校验 HTTP 状态并过滤 HTML 错误页 / 404 文案。
- **入口**：一键下载中文词表（按等级拆成 5 个库）、单等级下载、自定义链接 / 粘贴导入、AI 生成词库、删除词库后自动重建。

## 配置与数据格式示例

### 自定义词库（竖线文本）

「设置 → 导入自定义词库」或「词库 → 粘贴导入」，按行粘贴，字段顺序：`表記|かな|中文释义|词性|等级`（等级可省略，默认取当前等级）：

```text
無茶苦茶|むちゃくちゃ|乱七八糟|形2|N2
取り敢えず|とりあえず|姑且，暂时|副|N2
```

### JSON / CSV 词库

解析器会自动识别常见字段别名（大小写不敏感）：

| 字段 | 可识别的列名示例 |
| --- | --- |
| 单词 | `word`、`kanji`、`japanese`、`expression`、`term`、`vocab`、`headword`、`表記` |
| 读音 | `kana`、`furigana`、`reading`、`yomi`、`hiragana`、`pronunciation`、`音`、`読み`、`かな` |
| 释义 | `meaning`、`english`、`translation`、`definition`、`def`、`gloss`、`chinese`、`意味`、`释义`、`中文` |
| 词性 | `pos`、`type`、`品詞`、`词性` |
| 等级 | `tags`、`level`、`jlpt`、`grade`、`n1`–`n5`、`等级` |

JSON 示例：

```json
[
  { "word": "無茶苦茶", "kana": "むちゃくちゃ", "meaning": "乱七八糟", "pos": "形2", "level": "N2" },
  { "word": "取り敢えず", "kana": "とりあえず", "meaning": "姑且，暂时", "pos": "副", "level": "N2" }
]
```

CSV 示例（首行为表头）：

```csv
word,kana,meaning,pos,level
無茶苦茶,むちゃくちゃ,乱七八糟,形2,N2
取り敢えず,とりあえず,姑且，暂时,副,N2
```

### 进度导出 JSON

「设置 → 导出学习进度」生成的 JSON 结构如下（节选，示例数值仅用于说明字段含义）：

```json
{
  "ver": 2,
  "set": { "level": "N5", "goal": 20, "theme": "dark", "ttsMode": "online", "rate": 0.9, "defLang": "zh" },
  "rec": {
    "会う|あう": { "due": 1797490000000, "iv": 1, "ease": 2.5, "reps": 1, "wrong": 0, "fav": false, "t": 1797400000000 }
  },
  "days": { "2026-12-16": { "n": 20, "r": 8, "k": 0, "a": 1 } },
  "streak": 3,
  "grammar": {
    "rec": {
      "g-n5-1": { "seen": 1, "state": 2, "reps": 2, "right": 2, "wrong": 0, "fav": true, "last": 1797400000000 }
    }
  },
  "libs": { "lib_xxx": { "name": "eggrolls N3", "lv": "N3", "at": 1797400000000, "n": 1234 } },
  "_note": "默认导出不含词库词条，可在「词库」页重新下载"
}
```

- `rec`：单词学习记录，`due` 为下次复习时间戳（毫秒），`iv` 为间隔天数，`ease` 为难度因子。
- `days`：每日计数（`n` 新学、`r` 复习、`k` 五十音、`a` AI）；`grammar.rec`：语法学习记录。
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
│   └── jpmaster-debug-v1.9.apk        # v1.9 归档 APK
├── docs/
│   ├── RELEASE_NOTES_v1.9.md          # v1.9 发布说明
│   └── social-preview.png             # 社交预览图（1280×640）
├── .github/
│   ├── ISSUE_TEMPLATE/                # Issue 表单（Bug / 功能建议）与入口配置
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── build-from-zip.yml         # 云构建 debug APK 并发布 apk-latest
│       └── ci.yml                     # 语法检查、数据完整性与工程一致性测试
├── tests/                             # Node 内置测试（node --test）
│   ├── helpers.mjs                    # 测试公共工具
│   ├── data.test.mjs                  # 语法 / 五十音 / 词库数据校验
│   ├── assets.test.mjs                # JS 语法、资源引用、md.js 渲染
│   └── project.test.mjs               # 版本一致性、模板与工作流规范
└── app/
    ├── build.gradle                   # applicationId / 版本号 / 固定签名配置
    └── src/main/
        ├── AndroidManifest.xml
        ├── java/com/jpmaster/jp/MainActivity.java   # WebView + TTS + 在线语音 + HTTP / 剪贴板桥
        ├── res/                                      # 各密度图标、自适应图标、配色
        └── assets/
            ├── ui.html        # 界面骨架与脚本加载顺序
            ├── style.css      # 深浅双主题样式
            ├── app.js         # 全部业务逻辑（SM-2 / 词库 / 语法 / 五十音 / AI / 设置）
            ├── md.js          # 迷你 Markdown + LaTeX + Mermaid + 图表渲染器
            ├── data_kana.js   # 五十音数据
            ├── data_vocab.js  # 内置 N5→N1 词库 421 词
            └── data_grammar.js# 内置 JLPT N5→N1 语法点 92 条
```

## 开发与测试

**环境要求**：Node.js ≥ 20（仅测试用，零依赖，无需 `npm install`）、JDK 17、Gradle 8.5、Android SDK 34。

```bash
# 运行全部测试：JS 语法检查 + 数据完整性 + 工程一致性（共 13 个用例）
npm test
# 等价于：node --test tests/

# 只做 JS 语法检查
npm run check:js
```

测试覆盖内容：

- `tests/data.test.mjs`：语法数据 92 条及等级分布（20/20/20/16/16）、字段与例句完整性；五十音 6 个分段的行数与假名/罗马音对齐；内置词库 421 词的五列格式、等级分布与去重。
- `tests/assets.test.mjs`：`app.js`、`md.js`、`data_*.js` 通过 `node --check`；`ui.html` 引用的本地资源存在且加载顺序正确；`md.js` 在无 DOM 环境下可渲染标题、粗体、代码、列表、表格与 LaTeX。
- `tests/project.test.mjs`：版本号（`versionName` / `getVersion()` / `package.json` / `CHANGELOG.md` / 发布说明 / README）一致；Manifest 与签名配置；文档与模板齐全；工作流 YAML 基本规范；仓库不残留构建产物目录。

### 代码风格

- 文本文件统一 UTF-8（无 BOM）、LF 换行，由 `.editorconfig` 与 `.gitattributes` 约束。
- JavaScript 使用两空格缩进、单引号、语句末尾分号；新增函数请在注释中说明职责与参数含义。
- Java / Gradle 使用四空格缩进；桥接方法（`@JavascriptInterface`）请写清用途。
- 修改 `app.js` 或数据文件后请先跑 `npm test`；改动 Java 或 Gradle 配置后请按「方式三」本地构建一次确认 APK 可编译。

### 提交与分支规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：`feat` / `fix` / `docs` / `refactor` / `test` / `ci` / `chore`，可带作用域，如 `docs(readme): …`、`fix(speech): …`。分支命名与 PR 流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 云构建工作流

`.github/workflows/build-from-zip.yml`（推送 `main` / `master` 或手动触发）：

1. **定位工程**：根目录存在 `settings.gradle` 与 `app/` 时直接使用；否则查找根目录下最新的 `*.zip` 解压（兼容 zip 内再套一层目录）。
2. **固定签名**：缺少 `jpm.keystore` 时用 `keytool` 生成（RSA 2048，storepass `jpmPass123`，alias `jpm`），并自动提交回仓库；之后每次构建都复用它。
3. **JDK 17 + Gradle 8.5**（`actions/setup-java@v4` + `gradle/actions/setup-gradle@v3`）。
4. **Android SDK**：使用 runner 自带的 `ANDROID_HOME`，缺少 `platforms/android-34` 时用 `sdkmanager` 自动补装。
5. `gradle --no-daemon assembleDebug` → 收集 debug APK → 上传 Artifacts `jpmaster-apk` → 发布到 Release `apk-latest`。

`.github/workflows/ci.yml`（推送 / PR 到 `main` / `master` 或手动触发）：在 Node 20 上运行 `npm test`，执行前端资源语法、数据完整性与工程一致性检查。

## 常见问题

- **朗读没声音**：默认使用「在线语音」，需要联网；断网或免费发音源不可用时，可在设置里切到「系统 TTS」（系统缺日语语音包会无声，需在 系统设置 → 文字转语音 中下载日语语音）。
- **AI 报 401 / 404**：检查 API Key、Base URL（一般以 `/v1` 结尾）与模型名是否正确。
- **拉不到模型列表**：部分服务商不开放 `/models`，直接填写模型名即可。
- **升级要卸载重装**：说明构建时缺少固定签名，确认仓库根目录有 `jpm.keystore` 且 Actions 具备 `contents: write` 权限。
- **数据会丢吗**：学习数据存在 WebView `localStorage`，卸载即清空，请定期「导出学习进度」保存 JSON。
- **下载词库提示解析失败**：解析器会显示下载到的首行内容；若为 HTML 错误页或 404 文案，通常是镜像暂时不可用，重试或切换镜像即可。

## 贡献指南

欢迎提交 Issue 和 Pull Request！开始之前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)（分支命名、提交规范、测试要求与 PR 检查清单）以及 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

- 报告 Bug：[新建 Bug Issue](https://github.com/haikesong2000-112/jpmaster/issues/new?template=bug_report.yml)
- 建议新功能：[新建功能建议](https://github.com/haikesong2000-112/jpmaster/issues/new?template=feature_request.yml)
- 发现安全问题：请勿在公开 Issue 中粘贴 API Key、签名密钥或个人信息，通过仓库维护者私下联系。

## 更新日志

完整历史见 [CHANGELOG.md](CHANGELOG.md)，各版本发布说明见 `docs/RELEASE_NOTES_v*.md`。

### v1.9（当前版本）

| 改动 | 说明 |
| --- | --- |
| 📐 新增「语法」模块 | 底部导航与首页快捷入口新增「语法学习」；内置 `data_grammar.js` 完全离线收录 JLPT N5→N1 共 92 条语法点，每条含句型、中文释义、接续、用法笔记与至少 2 组日汉对照例句 |
| 📚 语法浏览与搜索 | 顶部统计（总量 / 已学习 / 已掌握 / 测验正确率）；等级筛选 N5–N1 / 全部；关键词搜索自动跨全部等级匹配；筛选 chip：全部 / ⭐ 收藏 / 未掌握 / 易错 |
| 📄 语法详情弹层 | 点击任意语法点查看完整解释、日汉对照例句（可朗读）、练习记录、收藏与标记已掌握、AI 讲解 |
| 📇 卡片学习 | 未掌握优先抽取最多 15 条，三档自评（需巩固 / 模糊 / 已掌握）实时写入进度 |
| 🎯 语法测验 | 每轮最多 12 题四选一，支持双向出题，即时反馈并更新正确率与掌握状态 |
| 💾 进度持久化 | `S.grammar.rec[id] = {seen, state, reps, right, wrong, fav, last}`，随导出 / 导入与重置数据同步 |

更早版本（v1.1–v1.8）的更新内容见 [CHANGELOG.md](CHANGELOG.md)，v1.9 的详细发布说明见 [docs/RELEASE_NOTES_v1.9.md](docs/RELEASE_NOTES_v1.9.md)。

## 许可证与致谢

本项目基于 [MIT License](LICENSE) 开源。

- 词库数据来源：[5mdld/anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks)（eggrolls JLPT 一万词）、[elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list)；数据版权归各自作者所有。
- 在线发音来自公开的免费发音接口，仅用于个人学习；AI 功能由用户自行配置的模型服务提供。
