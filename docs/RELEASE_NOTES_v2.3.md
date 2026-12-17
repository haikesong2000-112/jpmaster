# 语言骚舒者 v2.3 发布说明（即时字母发音 · 权威扩展大词库 · UI 升级 · 历史版本归档）

**发布日期**：2026-12-17
**版本号**：`versionName "2.3"` / `versionCode 13`
**应用名**：语言骚舒者（LangMaster，包名 `com.jpmaster.jp`）
**系统要求**：Android 5.0+（API 21+），targetSdk / compileSdk 34
**签名**：沿用 v2.1 起的私有签名密钥（证书 SHA-256 `AC:0D:DD:EE:EC:E7:87:30:BF:3E:BF:06:8B:CB:2B:B6:38:31:44:80:9D:CF:90:DE:ED:DD:AF:10:E4:26:61:B5`，GitHub Actions Secrets 注入）；v2.1 / v2.2 可直接覆盖升级。

## 一、字母发音即时、准确、全覆盖

**问题**：此前点击字母表字符时走普通在线语音下载流程——需要联网请求、首次有数百毫秒到数秒延迟，部分字符还会因接口返回异常/网络波动而点击无声。

**方案：字母表离线发音包 + 原生优先播放**

1. **387 个字符全部内置离线音频**：按 7 门语言字母表 / 五十音 / 谚文字母的每个字符生成 mp3（ja 208、es 30、ko 34、fr 26、de 30、ru 33、it 26），打包在 APK `assets/letter_audio/<lang>/<md5(lang|char)>.mp3`，并附 `manifest.json`；生成时逐条校验音频文件头（MP3/Ogg/RIFF）与时长体积，零失败。
2. **原生 `speakLetter` 桥（毫秒级响应）**：
   - JS 新增 `speakLetter(ch)`，字母表点击与字母测验（播放按钮、出题自动朗读）全部改走它；原生桥不可用时才回退普通 `speak`。
   - `MainActivity.speakLetter(text, lang, rate)` 立即作废旧朗读、在新线程中优先通过 `extractLetterAsset()` 从 APK 资源提取（首次复制到 `filesDir/tts/letter_*.mp3` 缓存，之后直接读缓存文件并校验文件头），用本地 `MediaPlayer` 播放——**不依赖网络、无需等待下载**；若内置资源缺失再回退在线语音 → 系统 TTS。
   - 普通 `speakNet` 也先尝试 `extractLetterAsset()`，因此其他入口朗读单个字母 / 假名同样即时。
3. **保证准确性**：全部音频在构建时由 Google Translate TTS 逐字生成并回退有道发音源，逐文件校验有效音频；测试遍历全部 387 个字符验证「清单全覆盖 + 文件名 md5 一致 + 文件存在 + 文件头合法」。
4. 保留 v2.2 的缓存完整性与回退机制（原子写入、损坏重下、MediaPlayer 失败回退系统 TTS），保证单词与例句发音同样稳定。

## 二、权威扩展大词库（每语言 3,000–6,000 词，可下载使用）

在保留 200 词中文校准「官方推荐词库」的基础上，为 6 门语言新增**权威扩展大词库**（`wordlists/rich/<lang>.json`，共约 **30,000 词**，词库页「📚 权威扩展大词库」一键下载，导入后按等级拆分词库、可单独删除）：

| 语言 | 词量 | 释义 | 权威来源 | 许可 / 说明 |
| --- | --- | --- | --- | --- |
| 西班牙语 | 6,000 | 英文 | noe/SpanishDictionaryCreator（含词频 prevalence，按频率排序取前 6,000） | 上游 en-es-en-Dic 为 Apache-2.0 等开源数据 |
| 韩语 | 4,027 | **中文**（附英文） | Open Yonsei Korean Vocabulary（《延世韩国语》1–6 册，按册次映射 A1–C1，罗马音转写） | CC BY-SA 3.0 |
| 法语 | 6,000 | 英文 | hermitdave/FrequencyWords（fr_50k 词频）+ pquentin/wiktionary-translations（Wiktionary 法英释义） | MIT / CC BY-SA |
| 德语 | 5,001 | 英文 | Goethe-Institut Wortliste A1–B2（经 hasharmujahid/deutsch-karten 整理，含冠词 / 词性 / 等级） | Goethe-Institut 署名，仅非商业学习使用 |
| 俄语 | 5,900 | 英文 | Badestrand/russian-dictionary（OpenRussian.org 开源俄英词典，名词 / 动词 / 形容词 / 其他，带重音） | CC BY-SA 4.0 |
| 意大利语 | 3,170 | 英文 | tomcumming/italian-vocab（subtlex-it 词频 + FreeDict ita-eng） | MIT |

- 除韩语外，扩展大词库为**英文释义**：可直接使用，也可在已安装词库点「🤖 全部译完」用 AI 译成中文，或在设置把释义语言切到英文显示；元数据文件内保留 `source / license / note` 字段并在词库页展示来源。
- 下载继续走 5 个镜像多次重试（Fastly → Gcore → jsDelivr → raw.githubusercontent → ghproxy），幂等合并；测试校验 6 个词库词量、等级、去重、字段完整性、元数据与释义语言（韩语中文占比 > 90%）。

## 三、UI 视觉与交互升级

- **动态语言主题色**：7 门语言拥有独立强调色（日语珊瑚粉、西语暖橙、韩语天蓝、法语靛蓝、德语金色、俄语紫罗兰、意语翠绿），切换语言时顶栏、按钮、标签、进度环、封面渐变与底部导航高亮同步换色。
- **视觉打磨**：全局径向光晕背景与玻璃拟态顶栏 / 底栏、渐变封面卡片（柔光高光）、更柔和的卡片层次与阴影、圆角与间距规范；快速开始入口改为图标气泡 + 悬浮微动效；统计卡片、等级 / 筛选 chips、语法练习反馈、字母表格、单词列表、输入框聚焦光晕全部统一升级；支持桌面端居中布局与 `prefers-reduced-motion` 减弱动效。
- **交互提升**：所有按钮 / 卡片统一 `hover` 微动效与 `:active` 按压缩放、键盘 `focus-visible` 高亮、平滑滚动与选中色；字母表格按下即高亮反馈（配合即时发音）。
- **底部版权信息**：全站每个页面底部新增统一页脚 `© 2026 haikesong2000-112（语言骚舒者 / LangMaster）· 保留所有权利 · MIT License` 与开源地址；「关于」页同步标注版权归属。

## 四、历史版本源文件归档（桌面文件夹）

桌面 `语言骚舒者\历史版本源文件\` 已整理保存此前各版本源码快照（已排除旧签名密钥与 APK 二进制）：

```text
C:\Users\Harris\Desktop\语言骚舒者\历史版本源文件\
├─ v1.9\   （来自桌面旧文件夹 JPMaster_Grammar_v1.9\source，旧签名密钥已剔除）
├─ v2.0\   （GitHub 提交 48907c7 源码快照：七国语言 + 自动发布脚本）
├─ v2.1\   （GitHub 提交 99c2061 源码快照：安全加固 + FSRS + AI 闭环）
├─ v2.2\   （GitHub 提交 e3cac8d 源码快照：发音修复 + 官方 200 词 + 语法练习 + 考试倒计时）
├─ v2.3\   （当前版本源码快照）
└─ 版本说明.txt
```

每个目录内含完整源码（`app/`、Gradle 配置、测试、文档、词库数据等）与 `VERSION.txt`（版本、提交 SHA、来源链接与归档说明）。

## 五、测试与验证

- `npm test`：**46 个用例全部通过**（新增 `tests/v23.test.mjs` 5 个：387 字母音频全覆盖与文件头校验、`speakLetter` 接线、权威扩展大词库校验、词库 UI 入口、底部版权与 UI 升级静态检查）。
- 浏览器自测（含原生桥模拟）：7 门语言切换主题色正确；点击 7 门语言字母表字符均只调用 `bridge.speakLetter(char, lang, rate)`（未走网络路径），准确无遗漏；西班牙语下载权威扩展词库后词库由 100 → 6,129 词（含叠加官方词库）、删除后正确回退；页脚版权渲染正常；无控制台错误。
- 本地构建：Gradle 8.5 + android-34 私有签名构建成功，APK 包含 `letter_audio` 387 个音频与 `manifest.json`，`versionCode 13 / versionName 2.3`、应用名「语言骚舒者」、签名证书与 v2.1/2.2 一致。
- GitHub Actions：CI 与 Build Debug APK 成功，Release `apk-latest` 更新为 v2.3；桌面 `语言骚舒者` 已同步 v2.3 源码与 APK。
