# 更新日志（Changelog）

本项目的所有重要变更都记录在此文件中。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 `主版本.次版本` 规则（与 `versionName` 对应），每个版本递增 `versionCode`。

> 说明：v1.1–v1.8 的发布日期未单独记录，按版本号倒序排列；v1.9–v2.2 发布于 2026-12-16/17，v2.3 / v2.4 发布于 2026-12-17，依次对应 `versionCode 9` / `10` / `11` / `12` / `13` / `14`。

## [Unreleased]

（暂无）

## [2.4] - 2026-12-17

版本号：`versionCode 14` / `versionName "2.4"`。发布说明见 [docs/RELEASE_NOTES_v2.4.md](docs/RELEASE_NOTES_v2.4.md)。**单词与例句发音修复（离线词句音频 + 智能 TTS 源顺序）+ 考试倒计时与等级显示修复。**

### Fixed
- **部分单词与全部例句无法发音**：根因是有道词典发音（`dict.youdao.com/dictvoice`）对多词短语与整句大量返回 HTTP 500 `returned null audio`，且部分短词（如意大利语 / 俄语个别词）同样失败；旧逻辑对所有语言所有文本一律有道优先，导致例句几乎全部无声、部分单词失败。修复：
  - **内置单词 / 语法例句离线音频包**：为 7 门语言全部内置朗读文本（单词按 `wordSpeak` 规则：日语读假名、其他语言读拼写；全部内置语法例句 `grammar[].ex[0]`，共 1,373 条）内置 mp3（`assets/offline_audio/<lang>/<md5(lang|text)>.mp3` + `manifest.json`），原生 `speakNet` 按「内置字母 → 内置词句 → 在线 TTS → 系统 TTS」顺序命中即本地播放，内置内容零网络依赖、不再受在线源失败影响。
  - **在线 TTS 源顺序修正**：`MainActivity.looksLikePhrase` 识别词组 / 例句（含空白、句读标点或超长），词组 / 例句改为 Google Translate TTS 优先（`translate.google.com` → `translate.googleapis.com`，失败后再有道兜底且整句不再请求有道）；单个单词仍保持有道优先、Google 双源兜底；日语单词额外保留百度兜底。
- **考试倒计时部分不显示**：非日语 6 门语言（DELE / TOPIK / DELF-DALF / Goethe-TestDaF / ТРКИ / CILS-CELI）此前只有在设置里填写日期后才有倒计时，未填写时卡片只显示 “— / 待设置”。现在 `exam-core.js` 新增 `AUTO_SCHEDULES` / `nthWeekday` / `scheduleDates`，7 门语言均按常见考季自动估算「下一场预计考期」（`estimated=true`，随日期滚动），首页倒计时始终显示剩余天数与备考进度；填写准确报名日期后仍按自定义考期覆盖显示，考期已过会提示更新。倒计时卡明确标注「预计下一场 · …（常规考季估算，以官方为准）」，设置页与提示文案同步更新。
- **等级显示异常**：修复三类问题——① 设置页保存时在应用新等级之前就把旧 `S.set.level` 写入 `exams[lang].level`，导致在设置里改等级后倒计时卡仍显示旧目标等级；② 首页 / 词库页切换等级只改 `S.set.level`，不同步倒计时目标等级，导致两处显示不一致；③ 历史存档 / 导入备份 / 切换语言可能把其他语言的等级（如 N5 出现在西班牙语）带入 `exams[lang].level` 或 `langLv`。现在新增 `ExamCore.pickLevel` 与 `setCourseLevel`：所有等级均按当前语言等级体系校验（非法值剔除并回退），切换当前等级时同步考试目标等级，倒计时卡内仍可单独调整目标等级，切换语言保留各自上次等级（含「全部等级」）。

### Added
- `tests/v24.test.mjs`：离线词句音频全量覆盖校验（1,373 条文本与 mp3 文件头、md5 查找键、原生化清洗一致）、原生离线发音与在线 TTS 源顺序静态检查、全语言自动考期与估算标记、自定义日期覆盖、`pickLevel` 跨语言等级校验、等级同步接线检查；`tests/features.test.mjs` / `tests/data.test.mjs` 断言同步更新；测试总数 46 → 53。
- `assets/offline_audio/manifest.json`：离线词句音频清单（语言 → 文本 → 文件名）。

### Changed
- 版本升至 `2.4` / `versionCode 14`；`package.json` 2.4.0。
- README / 更新日志 / 发布说明同步发音与倒计时说明。

## [2.3] - 2026-12-17

版本号：`versionCode 13` / `versionName "2.3"`。发布说明见 [docs/RELEASE_NOTES_v2.3.md](docs/RELEASE_NOTES_v2.3.md)。**即时离线字母发音 + 权威扩展大词库 + UI 升级 + 底部版权 + 历史版本归档。**

### Added
- **字母表离线发音包**：7 门语言全部 387 个字母 / 假名 / 谚文字母内置 mp3（`assets/letter_audio/<lang>/<md5(lang|char)>.mp3` + `manifest.json`），点击字母 / 假名 / 字母测验均毫秒级本地播放，不依赖网络，解决字母点击延迟与个别字符无声。
- **原生 `speakLetter` 桥**：`MainActivity.speakLetter(text, lang, rate)` 优先提取内置字母音频（`extractLetterAsset`，原子缓存到 `filesDir/tts/letter_*.mp3`）并本地播放；缺失时才回退在线语音 → 系统 TTS；`speakNet` 也优先命中内置字母音频。JS 新增 `speakLetter()`，字母表与测验统一调用。
- **权威扩展大词库**（`wordlists/rich/{es,ko,fr,de,ru,it}.json`，约 30,000 词）：西语 6,000（noe/SpanishDictionaryCreator 高频）、韩语 4,027（Open Yonsei Korean Vocabulary 延世 1–6 册，中文释义 + 罗马音，CC BY-SA 3.0）、法语 6,000（FrequencyWords + Wiktionary）、德语 5,001（Goethe-Institut A1–B2，经 deutsch-karten）、俄语 5,900（OpenRussian，CC BY-SA 4.0）、意语 3,170（tomcumming/italian-vocab，MIT）；词库页新增「📚 权威扩展大词库」一键下载，按等级拆分入库，可删除，元数据标注来源与许可。
- **底部版权信息**：全站页面底部新增 `#appFooter` 页脚（© 2026 haikesong2000-112（语言骚舒者 / LangMaster）· 保留所有权利 · MIT License + 开源地址），关于页同步标注。
- `tests/v23.test.mjs`：字母离线音频全量校验、发音接线静态检查、权威扩展大词库校验、词库 UI 入口、底部版权与 UI 升级检查；测试总数 41 → 46。
- 桌面 `语言骚舒者\历史版本源文件\` 归档 v1.9 / v2.0 / v2.1 / v2.2 / v2.3 源码快照（排除旧密钥与 APK 二进制）及版本说明。

### Changed
- **UI 视觉与交互升级**：每门语言独立动态强调色（切换语言时顶栏 / 按钮 / 标签 / 封面 / 进度环 / 底栏同步换色）；径向光晕背景、玻璃拟态顶栏与底栏、渐变封面与卡片层次、图标气泡式快速入口、hover / active / focus 微动效、平滑滚动与 `prefers-reduced-motion` 支持；移动端更舒展的圆角与间距，宽屏居中布局。
- 版本升至 `2.3` / `versionCode 13`；`package.json` 2.3.0。

## [2.2] - 2026-12-17

版本号：`versionCode 12` / `versionName "2.2"`。发布说明见 [docs/RELEASE_NOTES_v2.2.md](docs/RELEASE_NOTES_v2.2.md)。**发音稳定性修复 + 官方词库 + 语法练习 + 通用考试倒计时。**

### Fixed
- **点击单词偶发不发音**：其他 6 门语言在线 TTS 新增有道词典发音源（实测均可用）并置于 Google TTS 之前；线程池改为 cached 避免旧请求阻塞新请求；HTTP 请求带取消序号与更短超时；缓存改为临时文件原子写入并做文件头完整性校验，损坏缓存自动删除重下；MediaPlayer 增加 `OnErrorListener` 与异常回退系统 TTS；系统 TTS 支持语言代码回退（如 `es-ES` → `es`）并提示失败；朗读前清理组合重音符（U+0301）。

### Added
- **其他 6 门语言官方权威词库**：仓库新增 `wordlists/{es,ko,fr,de,ru,it}.json`（每语言 200 词，A1–C1 每级 40 词，含内置 100 词 + 新增 100 高频词）；词库页新增「官方推荐词库」面板，支持按等级 / 一键全部导入、更新、删除，三镜像重试、幂等合并。
- **语法练习功能**：新增 `grammar-core.js`（5 种题型：释义 / 句型 / 结构用法 / 用法辨析 / 例句辨析，选项去重、同等级优先、易错优先）；语法页新增「🖊 语法练习」与「🔥 易错特训」，作答即时解析、记录正确率、完成页易错回顾与「只练错题」、练习数据进入 AI 易错上下文。
- **通用考试倒计时**：新增 `exam-core.js` 与全部 7 门语言的 `exam` 配置（JLPT 自动考期 / DELE / TOPIK / DELF-DALF / Goethe / TestDaF / ТРКИ / CILS-CELI），每门语言独立保存 `{ date, level }`（`S.exams`，自动迁移旧 JLPT 字段），设置页可填写日期，首页卡片显示剩余天数、考期、进度与分阶段提示，未设置时引导去设置。
- `tests/features.test.mjs`：新增考试倒计时、语法练习生成、官方词库校验与发音修复静态检查，测试总数 33 → 41。

### Changed
- 语法统计「测验正确率」更名为「练习正确率」（同时统计语法测验与语法练习）；每日统计新增 `days.g` 记录语法练习题数。
- 版本升至 `2.2` / `versionCode 12`；导出 / 导入备份新增 `exams` 字段。

## [2.1] - 2026-12-16

版本号：`versionCode 11` / `versionName "2.1"`。发布说明见 [docs/RELEASE_NOTES_v2.1.md](docs/RELEASE_NOTES_v2.1.md)。**安全与学习引擎大版本：签名密钥轮换（需卸载旧版一次）、FSRS 调度器、AI 易错闭环与生成校验、桌面脚本加固。**

### Security
- **移除仓库内 keystore 与明文密码**：删除 `jpm.keystore`、旧归档 APK、文档 / 构建脚本中的明文密码与旧证书指纹；`.gitignore` 忽略 `keystore.properties`、`*.keystore`、`*.jks`、`signing/`。
- **签名密钥轮换**：重新生成私有发布密钥（仅存在于维护者本机与 GitHub Actions Secrets）；`app/build.gradle` 从 `JPM_KEYSTORE_*` 环境变量或本机 `keystore.properties` 读取签名；CI 从 `ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` 注入，缺失即失败，并校验 APK 签名证书指纹（可选 `ANDROID_CERT_SHA256`）。v1.9 / v2.0 用户升级到 v2.1 需先卸载一次。
- **桌面脚本加固**：令牌改读环境变量 / Windows 凭据管理器（新增 `set-token.ps1`、`read-token.ps1`、`保存令牌.cmd`），删除明文令牌文件；移除脚本自更新（仅提示不覆盖）；移除默认 watcher 快捷入口（`watch` 需显式 `--allow-watch`）；发布前需输入大写 `YES` 二次确认；同步白名单不再包含 keystore。
- **API Key 安全存储**：`MainActivity` 新增 Android Keystore AES-GCM 加密存储桥（`secureSet/secureGet/secureRemove`），前端自动迁移并清除 localStorage 明文 Key，导出备份永远不含 Key。

### Added
- **FSRS 调度器**（`scheduler.js`）：零依赖 FSRS 轻量实现（FSRS-5 默认权重、目标保持率 0.9），与 SM-2 可在设置页切换；兼容旧 `S.rec` 并由 `ensureFSRS()` 无损迁移（保留 due）。
- **复习队列上限**：`Scheduler.buildReviewQueue` 按 due 排序并结合每日复习上限（默认 60，可配 10–500），超限词明确提示顺延；首页 / 词库计划卡展示上限与顺延数量。
- **AI 易错数据闭环**：AI 上下文加入易错单词（错误 / 遗忘次数、间隔）与易错语法，新增快捷提问「🎯 易错词特训」。
- **AI 生成词库加固**：结构校验（字段 / 长度 / 读音规则 / 中文释义 / 损坏字符）+ 去重 + 失败重试（最多 2 次请求）+ 自检异常回退 + 入库快照与「↩ 撤销上次 AI 生成」回滚。
- **lib-core.js**：抽取 CSV / JSON / 竖线解析、等级识别、多语言读音校验、AI 生成校验、wordId 隔离为纯函数模块，可在 Node 中单测。
- **Gradle Wrapper**：新增 `gradlew` / `gradlew.bat` / `gradle/wrapper/*`（Gradle 8.5），CI 与本地统一使用 `./gradlew`。
- **词库扩充**：6 门新增语言各扩充到 100 词（A1–C1 每级 20 词），总内置词库 1021 词。
- **测试补强**（21 → 33 个用例）：新增 `tests/core.test.mjs` 覆盖 SM-2 边界、FSRS 迁移与不变量、队列上限、脏 CSV/JSON 解析、多语言校验、wordId 隔离；工程测试覆盖密钥不落库、Wrapper、Secrets 注入与桌面脚本安全约束。

### Changed
- 数据层与 UI 层解耦：`app.js` 负责界面编排，调度与解析 / 校验委托给 `scheduler.js` 与 `lib-core.js`。
- 新词队列移除 `Math.min(rest, 30)` 静默上限；设置页新增「每日复习上限」「复习算法」。

### Removed
- 删除 `apk/jpmaster-debug-v1.9.apk`、`apk/jpmaster-debug-v2.0.apk` 归档。
- 删除 `监听自动发布.cmd`、桌面脚本自更新逻辑与明文令牌文件机制。

## [2.0] - 2026-12-16

版本号：`versionCode 10` / `versionName "2.0"`。发布说明见 [docs/RELEASE_NOTES_v2.0.md](docs/RELEASE_NOTES_v2.0.md)。应用更名为「语言骚舒者」（包名 `com.jpmaster.jp` 与固定签名不变，可直接覆盖升级）。

### Added
- **6 门新语言**：西班牙语（`es`）、韩语（`ko`）、法语（`fr`）、德语（`de`）、俄语（`ru`）、意大利语（`it`）；每门语言含 50 个内置词（CEFR A1–C1 每级 10 词）、15 条语法（每级 3 条）、字母表与读音数据、问候语、系统提示词、提示词预设、快捷提问与朗读示例。
- **多语言切换**：首页顶部语言切换条与「设置 → 学习语言」；各语言独立保存当前等级（`S.langLv`）、单词记录、语法进度、字母表进度、收藏、联网词库与正确率。
- **遗忘曲线覆盖全部语言**：所有语言共用简化 SM-2 间隔重复（忘记约 10 分钟、模糊短间隔、认识正常间隔、秒懂长间隔、最长 365 天），词义测验与拼写测验同样计入复习曲线；单词 id 按语言隔离，日语沿用 v1.9 格式。
- **多语言语音**：`MainActivity.speak(text, lang, rate)` 按 BCP-47 设置系统 TTS Locale；`speakNet(text, rate, lang)` 按语言选择在线 TTS 源与缓存文件，失败自动回退系统 TTS。
- **桌面自动化脚本** `desktop/`：`scripts-auto.mjs`（`release` / `update` / `watch`）、`auto-release.ps1`、`auto-update.ps1`、`一键发布.cmd`、`一键更新.cmd`、`监听自动发布.cmd`、`README.md`；支持源码有变化自动上传 GitHub、等待 Actions 构建成功并下载新 APK，以及脚本自身从仓库 `desktop/` 自动更新。
- 开源仓库规范化：`LICENSE`（MIT）、`.gitignore`、`.gitattributes`、`.editorconfig`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、Issue / PR 模板、零依赖 Node 测试（`npm test`）与 CI 工作流 `.github/workflows/ci.yml`。

### Changed
- 应用名称、页面标题、品牌区与关于页更新为「语言骚舒者」。
- 应用源码迁入仓库根目录（`app/`、`build.gradle`、`settings.gradle`、`gradle.properties`），不再依赖根目录压缩包；README 重写为完整项目文档。
- 代码重构：新增课程数据文件 `data_es.js` / `data_ko.js` / `data_fr.js` / `data_de.js` / `data_ru.js` / `data_it.js` 与注册表 `data_courses.js`；`app.js` 以 `loadCourseData()` / `switchCourse()` / `applyCourseChrome()` 统一驱动各语言；AI 提示词、快捷提问与词库生成校验按语言动态生成；移除硬编码日语常量。
- 测试由 13 个用例扩展到 21 个，覆盖 7 门语言数据、字母表、多语言界面容器、课程函数与桌面脚本规范。

### Removed
- 移除已被源码取代的 `jpmaster_apk_project.zip`。
- 移除已下线的 B站 过期注释与硬编码的日语提示词常量。

## [1.9] - 2026-12-16

版本号：`versionCode 9` / `versionName "1.9"`。发布说明见 [docs/RELEASE_NOTES_v1.9.md](docs/RELEASE_NOTES_v1.9.md)。

### Added
- **语法学习模块**（底部导航与首页快捷入口）：内置 `data_grammar.js`，完全离线收录 JLPT N5→N1 共 **92 条**语法点（N5 20 / N4 20 / N3 20 / N2 16 / N1 16），每条含语法句型、中文释义、接续、用法笔记与至少 2 组日汉对照例句。
- **语法浏览**：顶部统计（语法总量 / 已学习 / 已掌握 / 测验正确率）；等级筛选 N5–N1 / 全部；关键词搜索自动跨全部等级匹配句型、释义、接续、笔记与例句；筛选 chip：全部 / ⭐ 收藏 / 未掌握 / 易错。
- **语法详情弹层**：大字句型、等级与学习状态徽章、释义、接续、用法笔记、日汉对照例句（可 🔊 朗读）、练习记录（对 / 错 / 复习次数）、收藏与「标记已掌握 / 取消掌握」、🤖 AI 讲解（自动带该语法上下文）。
- **卡片学习**：按未掌握优先抽取最多 15 条组成学习队列；先看句型回忆，点击显示释义与例句，底部三档自评（需巩固 / 模糊 / 已掌握）实时写入进度。
- **语法测验**：每轮最多 12 题四选一（选项去重）；支持「看语法选释义 / 看释义选语法」双向切换；答对答错即时反馈并更新正确率与掌握状态（答错重置为需巩固）。
- 语法进度持久化：`S.grammar.rec[id] = {seen, state, reps, right, wrong, fav, last}`，随 localStorage、进度导出 / 导入、重置数据同步；兼容旧版本存档（`mergeState` 自动补全）。

## [1.8]

### Added
- `assets/md.js` 零依赖迷你渲染器，AI 输出的所有位置统一走 `mdToHtml()`：标题、粗体 / 斜体 / 删除线、有序 / 无序 / 嵌套列表、引用、表格（含对齐）、分割线、链接、图片、行内代码、围栏代码块。
- LaTeX 公式：行内 `$...$` / `\(...\)`，块级 `$$...$$` / `\[...\]` / ```` ```latex ````；支持分式、根号、上下标、希腊字母与常用符号、`\text` / `\mathbf` / `\mathbb`、重音、`\overline`、`cases`、矩阵、`aligned`。
- Mermaid 图表：flowchart / graph（TD / TB / BT / LR / RL，多种节点形状与连线 / 标签）、sequenceDiagram、pie，纯 SVG 手绘，可横向滚动，解析失败回退代码块。
- 图表渲染：```` ```chart ```` 代码块（bar / line / pie）。
- AI 生成词库一次性输出（上限 300）与第二轮 AI 自检勘误 `aiProofreadGen()`，勘误报告在「词库」页 Markdown 渲染并随导出备份。

### Changed
- 流式输出重渲染节流到约 120ms 一次，避免每个 token 都重排 Mermaid / LaTeX。
- 导出不再卡死：默认不导出词库词条；异步生成 + 超长只显示预览；复制优先走原生剪贴板桥 `JpApp.copyText()`；导入时缺少 `rows` 的词库保留本地已有词条。

## [1.7]

### Added
- 换成权威中文词表：`5mdld/anki-jlpt-decks`「eggrolls JLPT 一万词」（约 10,600 词，含简体中文释义、例句、声调、真题频次），新写 `parseEggrolls()` 解析 TSV；`elzup/jlpt-word-list` 降级为备用源。
- 有道风格单词详情弹层：大字词头、声调、假名、发音、标签、释义（中文 + 英文原文）、例句、学习记录、收藏到单词本、AI 例句 / 助记 / 搭配。
- 详情页底部常驻 AI 对话框与 5 个快捷提问 chip，自动带上该词上下文。
- 单词本（⭐ 收藏）与「单词本优先 / 仅看单词本」筛选。
- 词库排序下拉：默认 / 假名升降 / 等级升降 / 未学优先 / 最近要复习 / 真题高频优先 / 单词本优先。

### Changed
- 翻译词库释义一次提交全部待译词条（11 万字符上限，超出或输出截断时自动续批），提示词重写。
- AI 生成提示词重写并新增 `validGenRow()` 本地校验（释义必须含中文、かな必须是假名、过长丢弃）。

## [1.6]

### Added
- AI 读取词库与学习数据：`libSnapshot()` / `libContext(text)` 在每次发消息前附带词库规模、等级统计与相关词条；快捷提问新增「📚 词库概况」。
- AI 生成数量自选（1–200，默认 20），超过 40 自动分批并避免重复。
- 学习层顶部控制条：学新词 / 复习 / 词义测验 / 拼写测验、中文释义 / EN、词→义 / 义→词。

### Changed
- `aiTranslateLibs()` 自动分批循环直到待译清零（上限 120 轮），词库页新增「🤖 一键把全部词库译成中文」。
- 测验卡检测到释义未译为中文时直接提供一键翻译入口，标签如实显示「选释义(未译)」。

## [1.5]

### Fixed
- 修复连续点词时「下一个单词播成上一个单词的音频」：Java 侧新增 `speakSeq` 自增序号，新请求立即作废旧请求并停止播放；线程池改为 2 线程；评级后不再朗读旧词。
- 修复测验「选中文释义」选项却是英文的问题：新增 `zh` 字段保存中文释义，`defText()` 按「释义语言」设置取中文优先，选项去重并排除与答案相同的项。

### Added
- 设置中新增「释义语言」：中文（默认）/ 英文（词库原始释义），单词卡、词库列表、测验题干与选项、拼写题、AI 例句提示词全部跟随。

## [1.4]

### Fixed
- 修复词库下载「解析不出词条」：改用真实存在的数据文件，网络层校验 HTTP 状态并过滤 HTML / 404 文案；新增表头驱动的 CSV 解析（支持引号内逗号）并从 `tags` 识别 JLPT 等级；新增「一键下载全部（N5→N1）」+ 3 个镜像自动重试；解析失败时提示直接显示下载到的首行内容。
- 修复短文本（短 JSON / 粘贴 / AI 输出）被误判为错误页的问题，拆分 `isErrBody` 与 `looksLikeHtml/looksLikeErrText`。

## [1.3]

### Added
- 「不背单词」式全屏沉浸学习层：按单词哈希取色的渐变背景、轻点显示释义、底部四档评分、顶部进度条；词汇页顶部改为「本轮计划」卡。
- 新「词库」页：5 个开源词表源（多镜像自动重试）+ 自定义 URL + 粘贴导入 + AI 生成；容错解析器支持 JSON / CSV / 竖线文本；下载词库存 localStorage，可单独删除并自动重建。
- AI 增强：卡片内「AI 例句 · 助记」（缓存 300 条）、「AI 生成词库」、「AI 翻译释义」，快捷提问新增「7 天学习计划」「助记法」。
- 存储结构新增 `S.libs`（联网 / AI 词库）与 `S.aic`（AI 例句缓存）。

### Removed
- 移除 B站网课模块（页面、播放器弹层、收藏与登录层、相关桥接方法与 `bilibili://` 查询声明），底部导航改为「首页 / 单词 / 五十音 / 词库 / AI」；旧版本 B站 数据加载时自动清理。

## [1.2]

### Added
- 首页 JLPT 倒计时卡：`firstSunday` 算法计算每年 7 月 / 12 月第一个周日并取下一场；显示剩余天数、备考进度条、目标等级（N5→N1 可切）与分阶段提示；设置中可填自定义考期覆盖。

## [1.1]

### Added
- 在线语音：联网下载 mp3 + 本地缓存 + MediaPlayer 播放，失败回退系统 TTS；设置中三档可选并支持「试听一句」。
- 全新启动图标（粉橙渐变圆角方 + 白色「日」+ 朱红圆点），含 5 档 PNG 与 API 26+ 自适应矢量图标。
- 首页渐变封面卡：装饰「日」字水印、日出圆、连续打卡 / 今日进度徽章与环形进度。

## [1.0]

### Added
- 首个版本：单词记忆（简化 SM-2）、五十音图、AI 助手（OpenAI 兼容接口）与设置页；Java WebView 壳 + 单页前端，零第三方依赖。
