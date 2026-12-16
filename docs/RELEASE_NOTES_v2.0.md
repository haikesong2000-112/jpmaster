# 语言骚舒者 v2.0 发布说明

**发布日期**：2026-12-16
**版本号**：`versionName "2.0"` / `versionCode 10`
**应用名**：语言骚舒者（原名「日本語マスター / JPMaster」，包名仍为 `com.jpmaster.jp`）
**系统要求**：Android 5.0+（API 21+），targetSdk / compileSdk 34
**签名**：沿用仓库根目录的固定签名 `jpm.keystore`（alias `jpm`），与 v1.9 完全相同，可直接覆盖安装，学习数据保留

## 下载

| 渠道 | 位置 |
| --- | --- |
| CI 最新构建 | [Releases → apk-latest](https://github.com/haikesong2000-112/jpmaster/releases/tag/apk-latest) → `jpmaster-debug.apk` |
| v2.0 归档 APK | 仓库内 `apk/jpmaster-debug-v2.0.apk` |

`apk/jpmaster-debug-v2.0.apk` 校验信息：

- 大小：795,176 字节
- SHA-256：`AC178A3EDAA3C168A8E4AF9138DB695EFDA7C02949EED8250AEE2704C87C3DA5`
- 签名证书 SHA-256：`8D:78:E2:07:74:D4:5E:2E:5C:BA:13:08:1B:D3:DA:2D:4E:E6:B5:D1:C6:5F:15:14:54:EB:F7:FB:00:96:EC:23`

## 本次亮点

### 1. 更名「语言骚舒者」，升级为七国语言学习 App

- 应用名、桌面显示名称（AndroidManifest `android:label`）、页面标题、品牌区与关于页全部更新为「语言骚舒者」。
- 在日语基础上新增 **西班牙语（Español）、韩语（한국어）、法语（Français）、德语（Deutsch）、俄语（Русский）、意大利语（Italiano）**，共 7 门语言。
- 首页顶部新增语言切换条，设置页新增「学习语言」下拉；切换语言时界面文案、字母表名称、AI 提示词与语音语言自动切换。

### 2. 每门语言都与日语功能一致

| 能力 | 日语 | 新增 6 门语言 |
| --- | --- | --- |
| 背单词 + 遗忘曲线（SM-2） | ✅ 421 内置词 | ✅ 各 50 内置词（A1–C1 每级 10 词） |
| 词义测验 / 拼写测验（计入 SM-2） | ✅ | ✅ 拼写按语言适配：日语写假名、韩语写罗马音、俄语写带重音的词、拉丁语系写拼写 |
| 语法学习（浏览 / 搜索 / 收藏 / 卡片 / 测验 / AI 讲解） | ✅ 92 条 | ✅ 各 15 条（每级 3 条），双语例句 |
| 字母表与字母测验 | ✅ 五十音 6 个分类 | ✅ 西语 27 字母+双写、韩语谚文辅音/元音、法语 26 字母、德语 26 字母+ä ö ü ß、俄语 33 字母、意语 21+5 字母 |
| AI 老师 / 例句 / 助记 / 语法讲解 / 生成词库 | ✅ | ✅ 专属系统提示词、快捷提问与提示词预设按语言动态生成 |
| 词库中心 | ✅ 在线 eggrolls 一万词 | ✅ AI 生成 / 粘贴导入 / 自定义链接（按语言隔离，AI 生成按语言规则校验读音） |
| 语音朗读 | ✅ 在线语音（有道/百度/Google）+ 系统 TTS | ✅ 在线语音（Google Translate TTS）+ 系统 TTS（按 `es-ES` / `ko-KR` / `fr-FR` / `de-DE` / `ru-RU` / `it-IT` 切换 Locale） |
| JLPT 倒计时 | ✅ | 自动隐藏（仅日语显示） |
| 学习进度隔离 | 沿用 v1.9 单词 id `表記\|かな`、语法 id `g-n5-1` | 单词 id `语言:单词\|读音`、语法 id `g-<lang>-<lv>-<n>`，每门语言独立记录，互不影响 |

汇总：内置 **721 词**（421 + 6×50）、**182 条语法**（92 + 6×15）、**7 套字母表**。

### 3. 遗忘曲线（SM-2）覆盖全部语言

- 所有语言共用 `gradeWord()` 简化 SM-2：不认识约 10 分钟后再见；模糊 `iv×1.25`（上限 60 天）；认识 `iv×ease`（上限 180 天）；秒懂 `iv×ease×1.35`（上限 365 天）；难度因子 ease 范围 1.3–3.2。
- 下次复习时间 `due = now + iv×86400000`，到期自动进入首页「待复习」与复习队列；间隔 ≥ 21 天记为已掌握。
- 词义测验、拼写测验答对 / 答错同样写入 SM-2 曲线。

### 4. 代码优化

- 新增课程注册表 `data_courses.js` 与 6 个语言数据文件 `data_es.js` / `data_ko.js` / `data_fr.js` / `data_de.js` / `data_ru.js` / `data_it.js`；`ui.html` 统一按顺序加载。
- `app.js` 以「课程运行时」驱动：`loadCourseData()` / `switchCourse()` / `applyCourseChrome()` 统一管理等级、词库、语法、字母表、下拉选项、页面文案与 AI 提示词。
- 移除硬编码的日语 `PROMPT_PRESETS` / `AI_QUICK` / `WS_ASKS`，改为按课程生成的 `promptPresets()` / `aiQuickList()` / `wordAsks()`；`aiSys()` 支持「自定义优先、默认随语言切换」。
- 词库系统按语言隔离（`langLibIds()` / `libPrefix()` / `isLvTag()` / `detectLv()` 支持 CEFR 等级）；AI 生成校验 `validReading()` 按书写系统校验读音。
- `MainActivity.java` 的语音桥升级为多语言：`speak(text, lang, rate)` 按 BCP-47 设置系统 TTS Locale；`speakNet(text, rate, lang)` 按语言选择在线 TTS 源与缓存文件名，失败自动回退系统 TTS。
- 文字资源更新：`app.js` 与 `MainActivity.java` 注释、关于页文案同步更新。

### 5. 桌面自动化（自动更新 + 自动上传）

- 新增仓库目录 `desktop/`：`scripts-auto.mjs`（Node 核心，提供 `release` / `update` / `watch`）、`auto-release.ps1`、`auto-update.ps1`、`一键发布.cmd`、`一键更新.cmd`、`监听自动发布.cmd` 与 `README.md`。
- **自动上传 GitHub**：`一键发布` 对比本地 `source\` 与仓库 `main` 的 Git blob SHA，有变化即自动提交（`chore(release): 自动发布 vX.Y`），随后等待 GitHub Actions「Build Debug APK」成功，并自动下载 `apk-latest` 中的新 APK 到本地 `apk\`；`监听自动发布` 在源码变化并稳定后自动执行同样流程。
- **自动更新**：`一键更新` 先从仓库 `desktop/` 拉取最新脚本到 `tools\`（脚本自更新），再把仓库工程源码同步到本地 `source\`，并下载最新 APK 到 `apk\`。
- 仅同步 / 上传工程文件（`app/**`、`build.gradle`、`settings.gradle`、`gradle.properties`、`jpm.keystore`），不混入仓库文档目录与构建产物；令牌沿用 `桌面\GitHub_Uploader\token.txt`，脚本不打印令牌。

## 升级与兼容性

- **可直接覆盖安装**：包名 `com.jpmaster.jp` 与签名证书未变；Android 桌面图标名称变为「语言骚舒者」。
- **v1.9 数据无缝迁移**：单词 id（`表記|かな`）、语法 id（`g-n5-1`）、五十音进度键、联网词库 id 均沿用旧格式；`mergeState()` 自动补全 `set.lang`（默认 `ja`）、`langLv` 与各语言默认配置；日语学习进度、设置、收藏、聊天记录与 AI 配置全部保留。
- 新增 6 门语言的数据独立存放于同一份 `localStorage` 存档（键 `jpmaster.v1`），导出 / 导入 JSON 同时包含所有语言。

## 已知事项与提示

- 学习数据保存在 WebView `localStorage`，卸载或清除应用数据会清空，升级前建议先在设置里「导出学习进度」。
- 在线语音依赖第三方免费 TTS 接口；其他 6 门语言的在线语音仅使用 Google Translate TTS，若网络不可用会自动回退系统 TTS（需要系统安装对应语言语音包）。
- 其他 6 门语言的在线词表暂无内置公共数据源，可通过「AI 生成词库」「粘贴导入」「自定义链接」扩展；内置 50 词为每级 10 词的基础核心词，后续版本将继续扩充。
- 其他 6 门语言的拼写测验要求输入读音列内容（拉丁语系为拼写、韩语为罗马音、俄语为带重音的词）。
- AI 功能需自行在「AI → 模型配置」中填写兼容 OpenAI 接口的 Base URL 与 API Key（Key 仅保存在本机）。
- Release `apk-latest` 由 CI 每次构建覆盖更新，其文件哈希可能与仓库归档的 `apk/jpmaster-debug-v2.0.apk` 不同；两者使用同一源码与签名密钥。

## 验证情况

- `npm test`（Node 内置测试）：共 21 个用例全部通过——7 门语言课程元数据、6 门新语言词库 50 词 / 语法 15 条 / 字母表结构、日语数据 421 词 / 92 条、全部 JS 语法检查、`ui.html` 资源与多语言容器、`app.js` 多语言函数与 SM-2 逻辑、`md.js` 渲染、版本一致性、仓库与桌面脚本规范。
- 浏览器功能自测：启动加载、切换 7 门语言、各语言首页统计 / 单词队列 / 学习卡片 / 拼写模式 / 语法列表与详情 / 单词详情 / 字母表与测验 / 设置页切换语言 / 导出导入 / SM-2 评分与语言隔离均正常，无控制台错误。
- 本地构建：JDK 17 + Gradle 8.5 + android-34 执行 `gradle --no-daemon assembleDebug` 成功，产物 795,176 字节；`aapt dump badging` 确认 `versionCode='10' versionName='2.0'`、`application-label:'语言骚舒者'`，APK 内包含全部 11 个数据与逻辑脚本；签名证书 SHA-256 与 v1.9 一致。
