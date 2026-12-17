# 语言骚舒者 v2.4 发布说明（单词与例句发音修复 · 考试倒计时与等级显示修复）

**发布日期**：2026-12-17
**版本号**：`versionName "2.4"` / `versionCode 14`
**应用名**：语言骚舒者（LangMaster，包名 `com.jpmaster.jp`）
**系统要求**：Android 5.0+（API 21+），targetSdk / compileSdk 34
**签名**：沿用 v2.1 起的私有签名密钥（证书 SHA-256 `AC:0D:DD:EE:EC:E7:87:30:BF:3E:BF:06:8B:CB:2B:B6:38:31:44:80:9D:CF:90:DE:ED:DD:AF:10:E4:26:61:B5`，GitHub Actions Secrets 注入）；v2.1 / v2.2 / v2.3 可直接覆盖升级。

## 一、学习卡片单词 / 例句发音修复

**问题现象**：学习卡片界面部分单词点击不发音；所有例句（语法例句、AI 例句等）点击均无声。

**根因定位**（逐接口实测，探针脚本验证）：

- 有道词典发音 `https://dict.youdao.com/dictvoice?le=<lang>&audio=<text>` 对**多词短语与整句**大量返回 HTTP 500 `{"status":500,"error":"Internal Server Error","msg":"returned null audio"}`——例如 es `la casa`、`el medio ambiente`、de `das Haus`、ru `окружающая среда`、it `la casa`、fr 整句，几乎全部句子都失败；
- 部分短词（如意大利语 / 俄语的个别词）同样返回 500；
- 旧版在线 TTS 对**所有语言、所有文本**一律「有道优先」，导致例句几乎全部无法发音、部分单词失败；
- Google Translate TTS（`translate.google.com/translate_tts` 与 `translate.googleapis.com/translate_tts`）实测对 7 种语言单词与整句均返回有效 mp3。

**修复方案（离线词句音频包 + 在线源智能排序，双保险）**：

1. **内置单词与语法例句离线音频包**（`app/src/main/assets/offline_audio/<lang>/<md5(lang|text)>.mp3` + `manifest.json`）：
   - 覆盖 7 门语言全部内置朗读文本共 **1,373 条**：内置单词（按 `wordSpeak` 规则：日语读假名、其他语言读拼写，ja 593 条）与全部内置语法例句 `grammar[].ex[0]`（每语言 130 条，其中 3 条与字母音频复用）；每条均校验为有效 mp3（> 1 KB、MP3/Ogg 合法文件头）。
   - 原生 `MainActivity.speakNet` 发音顺序改为：**内置字母音频 → 内置词句音频 → 在线 TTS → 系统 TTS**。命中内置词句时复制到 `filesDir/tts/offline_*.mp3` 本地播放，**零网络依赖**，彻底消除内置单词与全部例句因在线源失败而无声的问题；`speakLetter` 兜底路径也先查内置词句音频。
   - 查找键 `md5(lang|sanitizeTtsText(text))` 与生成清单逐条核对一致（含俄语重音符 U+0301 清洗规则）。
2. **在线 TTS 源顺序修正**（非内置文本，如 AI 生成例句、扩展词库单词等）：
   - 新增 `looksLikePhrase(text, lang)`：含空白 / 句读标点，或超出单个单词常见长度（日语 > 10 字符、其他语言 > 14 字符）判定为词组 / 例句。
   - **词组 / 例句**：`translate.google.com`（`client=tw-ob`）→ `translate.googleapis.com`（`client=gtx`）→（日语百度兜底）→ 仅长度 ≤ 24 且不含句末标点的短语才尝试有道兜底；**整句不再请求有道**，减少无效等待。
   - **单个单词**：保持有道优先 → Google 双域名兜底；日语单词额外保留百度兜底。
   - 保留 v2.2 / v2.3 的缓存原子写入、文件头完整性校验、损坏缓存重下、MediaPlayer 失败回退系统 TTS 等机制。

## 二、考试倒计时完整显示

**问题现象**：除日语外的 6 门语言（DELE / TOPIK / DELF-DALF / Goethe-TestDaF / ТРКИ / CILS-CELI）在未填写考试日期时，首页倒计时卡只显示「— / 尚未设置 · 待设置考期」，部分倒计时不显示。

**修复方案**：

- `exam-core.js` 新增 `AUTO_SCHEDULES`（各考试常见考季：月份 + 第几个周几）、`nthWeekday()` 与 `scheduleDates()`；`computeExam()` 在未填写自定义日期时，对**全部 7 门语言**按常规考季自动计算「下一场预计考期」，返回 `hasDate=true`、`days`、`pct` 与 `estimated=true`（JLPT 为官方规则不标记估算）。
- 预计考期随当前日期自动滚动（生成前后数年的候选场次并取今天之后最近一场），不会显示过期日期。
- 首页倒计时卡：所有语言始终显示剩余天数、预计 / 官方 / 自定义日期行、备考进度条与阶段提示；估算考期明确标注「预计下一场 · YYYY 年 M 月 D 日（常规考季估算，以官方为准）」，提示语说明可在设置填写准确日期。
- 设置里填写准确报名日期后仍按自定义考期计算并覆盖估算（标注「自定义考期」）；过期考期标记「考期已过，可在设置更新」。
- 设置页与关于文案同步更新（「留空 = 按常见考季估算下一场预计日期」）。

## 三、等级显示与联动逻辑修复

**问题现象**：设置页更改等级、首页 / 词库页切换等级、切换语言或导入历史存档后，倒计时卡显示的「目标等级」与实际等级不一致，或出现不属于当前语言的等级。

**根因与修复**：

1. **设置页保存顺序错误**：旧逻辑先把旧的 `S.set.level` 写入 `exams[lang].level`（此时还未应用设置里新选的等级），导致设置里改等级后倒计时目标停留在旧等级。现在先读取并校验新等级，`S.set.level` 与 `exams[lang].level` 同步写入后再保存 / 切换语言。
2. **切换当前等级不同步目标等级**：首页 / 词库页等级 chips 改为调用 `setCourseLevel(lv)`，勾选具体等级时同步写入当前语言的考试目标等级（并同步旧版 `jlptLv` 字段）；选择「全部等级」时保持最近一个合法目标等级；倒计时卡内仍可单独调整目标等级。
3. **跨语言 / 非法等级残留**：`exam-core.js` 新增纯函数 `pickLevel(levels, candidates)`，`examLevel()` 按「倒计时卡目标等级 → 当前学习等级 → 该语言上次选中等级 → 该语言首个等级」顺序选取，**所有候选必须属于当前语言的等级体系**（如 N5 不会出现在西班牙语中，ALL 不会成为考试目标等级）。
4. **存档逐语言校验**：`mergeState()` 清理不属于该语言等级体系的 `exams[lang].level`、`langLv[lang]` 及未知语言键；`switchCourse()` 切换语言时校验并清除非法考试目标等级；保留各语言上次选择的等级（含「全部等级」）。
5. 旧版 `set.jlptLv` / `jlptDate` 迁移到 `exams.ja` 的路径保持兼容。

## 四、测试与验证

- `npm test`：**53 个用例全部通过**（新增 `tests/v24.test.mjs` 7 个用例：离线词句音频全覆盖与文件有效性、离线查找键与原生清洗一致、原生离线发音顺序、在线 TTS 源顺序、全语言预计考期与估算标记、`pickLevel` 跨语言校验、等级同步接线；同步更新 `tests/features.test.mjs` 与 `tests/data.test.mjs` 旧断言）。
- 浏览器交互自测（带原生桥模拟的 QA 副本，不改动仓库）：
  - 7 门语言首页倒计时均显示有效天数（ja 官方 2027-07-04；es 预计 2027-04-10；ko 2027-01-10；fr 2027-03-07；de 2027-02-06；ru 2027-03-06；it 2027-04-03），无 `exam-empty` / 占位符；
  - 等级联动：首页选 N3 → 倒计时目标 / 高亮 chips / `exams.ja.level` 同步 N3；倒计时卡单独选 N1 后；切换西语选 B2 → 目标 B2；设置页把等级改为 C1 保存 → 目标 C1；切换德语再切回西语 → 恢复 C1；选「全部等级」目标仍为合法 C1；
  - 损坏 / 旧版存档：`exams.es.level='N5'`、`langLv.es='N5'` 被清理，倒计时回退 A1；v2.1 旧存档 `jlptLv='N4'` 正确迁移为 `exams.ja.level='N4'`；设置页同时改语言与等级保存后各语言等级与目标均正确；
  - 发音调用：学习卡片朗读、词库详情朗读、7 门语言语法例句按钮均调用 `speakNet(text, rate, lang)`，文本与语言参数正确；控制台 0 错误。
- 原生构建与发布：见下方「构建与发布记录」。

## 五、构建与发布记录

- 本地构建：Gradle 8.5 + android-34 私有签名 `assembleDebug` 成功（`MainActivity.java` 仅有过时 API 提示），APK 21,223,823 字节，SHA-256 `10A9D505E522C7F704C1B6B3FBF910D6EC8E9B90EAB635827BA10C208F4D414E`；`aapt dump badging` 确认 `versionCode='14' versionName='2.4'`、应用名「语言骚舒者」；`apksigner` 确认签名证书 SHA-256 `ac0dddeeece78730bf3ebf068bcb2bb6383144809dcf90deedddaf10e42661b5`（与 v2.1–v2.3 一致，可覆盖升级）；APK 内含 `assets/offline_audio` 1,370 个 mp3 + `manifest.json` 与 `assets/letter_audio` 387 个 mp3。
- GitHub Actions：CI（run 50132928700）与 Build Debug APK（run 50132928701）均成功；Release `apk-latest` 的 `jpmaster-debug.apk` 更新为 v2.4（21,223,823 字节，SHA-256 `10A9D505E522C7F704C1B6B3FBF910D6EC8E9B90EAB635827BA10C208F4D414E`，与本地构建一致），`versionCode 14 / versionName 2.4`、签名证书与 v2.1–v2.3 一致，内含 `offline_audio` 1,370 个 mp3 + 清单与 `letter_audio` 387 个 mp3。
- 桌面 `语言骚舒者`：已同步 v2.4 源码与 `apk\jpmaster-debug-v2.4.apk`（同 SHA-256）；`历史版本源文件\v2.4\` 已归档当前版本源码快照（1,890 个文件，含全部离线音频与词库，已排除签名密钥、图片与 APK）并更新 `版本说明.txt`。
