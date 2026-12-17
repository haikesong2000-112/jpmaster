# 贡献指南（Contributing to JPMaster）

感谢你愿意为 **日本語マスター（JPMaster）** 贡献代码、数据、文档或建议！本文档说明参与本项目的方式与约定，请在提交 Issue 或 Pull Request 之前阅读。

参与本项目即表示你同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 目录

- [你可以如何贡献](#你可以如何贡献)
- [开发环境准备](#开发环境准备)
- [分支命名规范](#分支命名规范)
- [提交信息规范](#提交信息规范)
- [代码风格与注释](#代码风格与注释)
- [修改数据文件](#修改数据文件)
- [测试与验证](#测试与验证)
- [Pull Request 流程](#pull-request-流程)
- [发布新版本清单](#发布新版本清单)

## 你可以如何贡献

- 报告 Bug 或提出功能建议：使用仓库的 Issue 表单（[Bug 报告](https://github.com/haikesong2000-112/jpmaster/issues/new?template=bug_report.yml) / [功能建议](https://github.com/haikesong2000-112/jpmaster/issues/new?template=feature_request.yml)）。
- 改进文档：修正错别字、补充使用示例、完善 README 或发布说明。
- 提交代码：修复问题、实现新功能、重构或补充测试。
- 补充学习数据：修正语法条目释义 / 例句、补充词库、完善五十音数据。

## 开发环境准备

| 用途 | 要求 |
| --- | --- |
| 运行测试 | Node.js ≥ 20（零依赖，无需 `npm install`） |
| 构建 APK | JDK 17、Android SDK（`platforms;android-34`、`build-tools;34.0.0`）；Gradle 由仓库 Wrapper 自动使用 8.5 |
| 编辑器 | 任意；建议启用 EditorConfig 插件以遵循 `.editorconfig` |

```bash
# 1. Fork 并克隆仓库
git clone https://github.com/<你的用户名>/jpmaster.git
cd jpmaster

# 2. 运行基线测试（应全部通过）
npm test

# 3. 只检查前端 JS 语法
npm run check:js

# 4. 可选：本地构建 debug APK（需要 ANDROID_HOME；签名配置见下方「签名与发布密钥」）
./gradlew --no-daemon assembleDebug      # Windows: gradlew.bat --no-daemon assembleDebug
# 产物：app/build/outputs/apk/debug/app-debug.apk
```

> 也可以不克隆仓库，直接在 GitHub 网页上编辑文件并发起 Pull Request；但涉及 `app.js` 或数据文件的改动请尽量先在本地跑通 `npm test`。

## 分支命名规范

- 所有开发都在**功能分支**上进行，禁止直接向 `main` 推送（维护者发布版本除外）。
- 分支名使用**小写英文 + 连字符**，格式为 `<type>/<简短描述>`，必要时带上 Issue 编号：

| 类型 | 用途 | 示例 |
| --- | --- | --- |
| `feat/` | 新功能 | `feat/grammar-quiz-shuffle`、`feat/audio-cache-clear` |
| `fix/` | Bug 修复 | `fix/online-audio-stale-request`、`fix/123-export-empty` |
| `docs/` | 文档与模板 | `docs/readme-examples`、`docs/contributing` |
| `refactor/` | 不改变行为的重构 | `refactor/split-lib-parser` |
| `test/` | 测试相关 | `test/grammar-data-validation` |
| `ci/` | 工作流与构建配置 | `ci/node20-matrix` |
| `chore/` | 杂项（依赖、配置、清理） | `chore/gitignore-editorconfig` |
| `release/` | 版本发布准备 | `release/v2.0` |

- 描述部分控制在 2–5 个单词，避免中文、空格、下划线和大写字母。
- 分支从最新的 `main` 拉出，PR 合并后及时删除已合并的远程分支。

## 提交信息规范

采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/) 规范，格式：

```text
<type>(<scope>): <简要说明>

<可选正文：说明改了什么、为什么这么改>

<可选脚注：BREAKING CHANGE / Closes #123>
```

- `type` 取值：`feat`、`fix`、`docs`、`refactor`、`test`、`ci`、`chore`（`perf`、`style` 按需使用）。
- `scope` 可选，常用值：`app`、`ui`、`grammar`、`vocab`、`ai`、`speech`、`readme`、`workflow`、`tests`。
- 标题使用中文或英文均可，建议祈使语气、简洁明确，不超过 72 个字符，末尾不加句号。
- 一个提交只做一件事；格式化、重构与新功能不要混在同一个提交里。
- 破坏性变更在正文中用 `BREAKING CHANGE:` 说明，并在 `type` 后加 `!`（如 `feat(app)!: …`）。

示例：

```text
feat(grammar): 语法测验支持双向出题

- 新增「看语法选释义 / 看释义选语法」切换
- 答错后掌握状态重置为需巩固
```

```text
docs: 重写 README，补充下载安装、使用指南与示例

Closes #12
```

## 代码风格与注释

- 编码 UTF-8（无 BOM），换行 LF，文件结尾保留换行；由 `.editorconfig` 与 `.gitattributes` 约束。
- **JavaScript**（`app/src/main/assets/*.js`）：两空格缩进、单引号、语句末尾分号；沿用 `app.js` 现有的 `function` 与分区注释风格；不引入构建工具或第三方库，保持**零依赖**。纯逻辑（调度 / 解析 / 校验 / 考试倒计时 / 语法练习）放入 `scheduler.js`、`lib-core.js`、`exam-core.js`、`grammar-core.js`，界面编排留在 `app.js`，便于在 Node 中直接单测。
- **Java**（`MainActivity.java`）：四空格缩进；新增 `@JavascriptInterface` 桥接方法时用 Javadoc 说明用途、参数格式与返回值；接口变化时同步更新 `app.js` 与 README。
- **Gradle / YAML / Markdown**：保持现有缩进与风格，不在工作流中混用 Tab。
- **注释**：新增模块或复杂逻辑请补充说明「做什么、输入输出是什么、为什么这样做」；修正过时注释（例如已下线的模块描述）与修正代码同样重要。
- **禁止提交**：`jpm.keystore`、`*.keystore`、`*.jks`、`keystore.properties`、任何令牌 / 密码明文、签名后的 APK 归档（已加入 `.gitignore`，CI 会检查）。

## 修改数据文件

课程数据文件都在 `app/src/main/assets/` 下，修改后必须通过 `npm test`：

| 文件 | 结构 | 约定 |
| --- | --- | --- |
| `data_courses.js` | `window.COURSES = [ja, ...COURSE_EXTRA.es/ko/fr/de/ru/it]` | 汇总 7 门语言并补全默认值；新增语言时需在 `order` 中登记并在 `ui.html` 中引入脚本 |
| `data_grammar.js`（日语） | `window.GRAMMAR_DATA = [{lv, g, mean, conn, note, ex: [[日文, 中文], ...]}]` | `lv` 为 `N5`–`N1`；`g` 同等级内唯一；`ex` 至少 2 组且日文含假名、中文含汉字；字段非空、无 `U+FFFD` |
| `data_vocab.js`（日语） | `window.VOCAB_RAW = \`表記\|かな\|中文释义\|词性\|等级\` 多行文本` | 每行 5 列；读音只含假名；等级为 `N5`–`N1`；`表記 + かな` 不重复 |
| `data_kana.js`（日语五十音） | `window.KANA = { hira, kata, dakuHira, dakuKata, youonHira, youonKata }` | 行对象 `{ r, k: [...], y: [...] }`；`k` 与 `y` 等长；无假名的位置 `k` 与 `y` 同时留空 |
| `data_es.js` / `data_ko.js` / `data_fr.js` / `data_de.js` / `data_ru.js` / `data_it.js` | `window.COURSE_EXTRA.<lang> = { id, name, native, tts, ttsNet, script, levels, chart, vocabRaw, grammar, sysPrompt, ... }` | 每级 20 词（共 100 词）、每级 3 条语法（共 15 条）；等级 `A1`–`C1`；`vocabRaw` 为 `单词\|读音\|中文释义\|词性\|等级`；`script` 取 `latin` / `hangul` / `cyrillic`；拉丁语系与意大利语撇号使用 `’`（U+2019） |
| `scheduler.js` | `window.Scheduler`（Node 可 `require`） | SM-2 与 FSRS 调度器、复习队列 `buildReviewQueue`；不依赖 DOM |
| `lib-core.js` | `window.LibCore`（Node 可 `require`） | 解析 / 等级识别 / 多语言读音校验 / AI 生成校验 / wordId；不依赖 DOM |
| `exam-core.js` | `window.ExamCore`（Node 可 `require`） | 考试倒计时：JLPT 自动考期、自定义考期、其他语言考试日期与进度计算 |
| `grammar-core.js` | `window.GrammarCore`（Node 可 `require`） | 语法练习 5 种题型生成、选项去重、易错优先排序 |
| `wordlists/*.json` | `{ lang, name, title, count, perLevel, levels, source, rows: [[单词, 读音, 中文释义, 词性, 等级], …] }` | 其他 6 门语言官方推荐词库（每语言 200 词，A1–C1 每级 40 词），须符合对应语言读音规则、中文释义、去重，并与内置 100 词互补（含内置 100 + 新增 100）；由 `tests/features.test.mjs` 校验 |
| `wordlists/rich/*.json` | `{ lang, tier:'rich', name, title, source, license, note, count, rows: [[单词, 读音, 释义, 词性, 等级], …] }` | 6 门语言权威扩展大词库（各 3,000–6,000 词，总计约 30,000 词，来源与许可写入元数据；韩语中文释义，其余英文释义）；须通过 `tests/v23.test.mjs` 的词量 / 字段 / 去重 / 等级 / 元数据校验 |
| `letter_audio/<lang>/<md5(lang\|char)>.mp3` + `manifest.json` | 字母表每个字符的离线发音 mp3 与清单 | 修改 `data_*.js` 字母表后须重新生成字母音频并更新清单（文件名必须为 `md5(lang + "\|" + char) + ".mp3"`），`tests/v23.test.mjs` 会校验 100% 覆盖与文件头有效 |

> 当前测试断言的基线数量：日语语法 92 条（N5 20 / N4 20 / N3 20 / N2 16 / N1 16）、日语词库 421 词（N5 91 / N4 76 / N3 84 / N2 90 / N1 80）；每门新增语言内置词库 100 词（A1–C1 各 20）、语法 15 条（每级 3 条）；合计 **1021 词 / 182 条语法**。官方词库 `wordlists/*.json` 各 200 词（每级 40 词）。扩充数据或新增语言时请同步更新 `tests/data.test.mjs` / `tests/features.test.mjs` 中的期望值，并在提交正文中说明数据来源或校对依据。

## 签名与发布密钥

v2.1 起**任何签名密钥与密码都不进入仓库**：

- **本地构建**：二选一
  1. 环境变量：`JPM_KEYSTORE_FILE`（keystore 路径）、`JPM_KEYSTORE_PASSWORD`、`JPM_KEY_ALIAS`、`JPM_KEY_PASSWORD`；
  2. 工程根目录放 `keystore.properties`（已 `.gitignore`），内容为 `storeFile`（相对工程根目录）、`storePassword`、`keyAlias`、`keyPassword`。
  - 两者都未提供时，debug 构建会回退到本机默认 debug 签名并输出警告，仅限本地开发；**不要用于发布**。
- **CI 云构建**（GitHub → Settings → Secrets and variables → Actions）：`ANDROID_KEYSTORE_BASE64`（keystore 文件 base64）、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`；可选 `ANDROID_CERT_SHA256`（期望的 APK 签名证书 SHA-256，用于构建后强校验）。缺少任何必需项工作流会直接失败。
- **维护者桌面**：`桌面\语言骚舒者\signing\` 仅保存在本机，桌面脚本同步 / 发布时不会读取或上传它。

## 测试与验证

```bash
npm test          # 全部 46 个用例：data / assets / core / features / project / v23
npm run check:js  # 仅 JS 语法检查
```

提交 PR 前请确认：

- [ ] `npm test` 全部通过（新增功能请同时补充或更新 `tests/` 下对应用例）。
- [ ] 改动 Java、Gradle 或 Manifest 后已本地执行 `./gradlew --no-daemon assembleDebug` 并确认构建成功。
- [ ] 改动 UI / 交互后已在浏览器或真机上自测（可打开 `app/src/main/assets/ui.html` 或安装新构建的 APK）；涉及多语言时请至少切换 7 门语言各检查一次首页 / 单词 / 语法 / 字母表 / 词库。
- [ ] 改动 `desktop/` 脚本后已用 `--dry-run` 验证 `release` 与 `update` 流程，并确认没有重新引入脚本自更新、明文令牌文件或默认 watcher。
- [ ] 版本号相关改动已同步更新 `app/build.gradle`、`MainActivity.getVersion()`、`package.json`、`CHANGELOG.md`、`docs/RELEASE_NOTES_v*.md` 与 README。
- [ ] 没有提交构建产物（`build/`、`.gradle/`、`out/`、`*.apk`）、签名材料（`*.keystore`、`*.jks`、`keystore.properties`），也没有泄露 API Key、令牌或密码。

## Pull Request 流程

1. 确认已有对应 Issue，或先开 Issue 讨论方案（小修复可直接提 PR）。
2. 从最新 `main` 创建符合规范的功能分支，按提交规范提交改动。
3. 推送分支并在 GitHub 上创建 Pull Request，按模板填写变更说明、关联 Issue 与自测情况。
4. 等待 CI（`.github/workflows/ci.yml`）通过；维护者 review 后可能会请求修改。
5. 合并方式采用 Squash merge 或 Rebase merge，保持 `main` 历史清晰；合并后删除功能分支。

## 发布新版本清单

由维护者执行，以 `2.4 → 2.5` 为例：

1. 更新 `app/build.gradle`：`versionCode` 加 1、`versionName "2.5"`。
2. 更新 `app/src/main/java/com/jpmaster/jp/MainActivity.java` 中 `getVersion()` 的返回值为 `"2.5"`，并同步 `package.json` 的 `version`（如 `"2.5.0"`）。
3. 在 `CHANGELOG.md` 顶部新增 `## [2.5] - YYYY-MM-DD` 小节，并新增 `docs/RELEASE_NOTES_v2.5.md`。
4. 更新 `README.md` 中的版本徽章、当前版本说明与更新日志摘要。
5. 运行 `npm test` 并通过；推送 `main` 触发 **Build Debug APK**，确认 Release `apk-latest` 已更新且由 GitHub Actions Secrets 中的私有签名密钥签名（仓库内不保存任何 keystore）。
6. 桌面端可直接双击 `语言骚舒者\tools\一键更新.cmd` 拉取最新源码与 APK；或修改源码后双击 `一键发布.cmd`，按提示输入 `YES` 确认上传并构建（桌面脚本不再自动更新自身）。
7. 在 GitHub 仓库页面更新 About 描述、Topics，必要时更新 Social preview（上传 `docs/social-preview.png`）。
8. 如需轮换签名密钥：重新生成 keystore（不提交仓库），更新本机 `signing\` 与仓库 Actions Secrets 中的四项密钥及 `ANDROID_CERT_SHA256`，并在发布说明中用 `BREAKING CHANGE:` 提醒用户卸载重装。
