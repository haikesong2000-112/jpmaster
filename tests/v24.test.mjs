/**
 * v2.4 功能与资源测试（修复发音与考试倒计时）：
 *  - 内置单词 / 语法例句离线音频包：全部内置朗读文本都有 mp3（md5(lang|sanitizedText).mp3），
 *    文件头有效，原生 speakNet / speakLetter 优先命中内置音频
 *  - 在线 TTS 源顺序：词组 / 例句优先 Google TTS（有道对整句返回 500），单个单词有道优先 + Google 兜底
 *  - 考试倒计时：7 门语言均有自动考期（JLPT 官方；其他语言按常见考季估算并标记 estimated），
 *    自定义日期覆盖估算；等级校验 pickLevel 拒绝跨语言等级，等级切换同步考试目标等级
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { ROOT, loadCourses, readAsset, readRepo } from './helpers.mjs';

const require = createRequire(import.meta.url);
const ExamCore = require(path.join(ROOT, 'app/src/main/assets/exam-core.js'));
const COURSES = loadCourses().COURSES;
const COURSE_MAP = Object.fromEntries(Array.from(COURSES, (c) => [c.id, c]));

const ASSETS = path.join(ROOT, 'app', 'src', 'main', 'assets');
const OFFLINE_DIR = path.join(ASSETS, 'offline_audio');
const LETTER_DIR = path.join(ASSETS, 'letter_audio');
const offlineManifest = JSON.parse(fs.readFileSync(path.join(OFFLINE_DIR, 'manifest.json'), 'utf8'));
const md5 = (s) => crypto.createHash('md5').update(s, 'utf8').digest('hex');
const sanitize = (s) => String(s).replace(/\u0301/g, '').replace(/\uFEFF/g, '').replace(/\u200B/g, '').trim();
const isAudio = (buf) => {
  if (!buf || buf.length < 4) return false;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;      // ID3
  if ((buf[0] & 0xff) === 0xff && (buf[1] & 0xe0) === 0xe0) return true;      // MP3
  if (buf[0] === 0x4f && buf[1] === 0x67) return true;                         // Ogg
  if (buf[0] === 0x52 && buf[1] === 0x49) return true;                         // RIFF
  return false;
};

/* 内置朗读文本：与 app.js wordSpeak / 语法例句 speak(e[0]) 一致 */
function builtinSpeakTexts(c) {
  const ids = new Set();
  const words = new Set();
  String(c.vocabRaw || '').trim().split(/\r?\n/).forEach((line) => {
    const p = line.split('|');
    if (p.length < 4) return;
    const w = p[0].trim(), kana = p[1].trim();
    const t = (c.id === 'ja' ? (kana || w) : (w || kana)).trim();
    if (t) { words.add(t); ids.add(t); }
  });
  const examples = new Set();
  (c.grammar || []).forEach((x) => (x.ex || []).forEach((e) => {
    if (e && e[0] && String(e[0]).trim()) examples.add(String(e[0]).trim());
  }));
  examples.forEach((t) => ids.add(t));
  return { words: Array.from(words), examples: Array.from(examples), all: Array.from(ids) };
}

test('内置单词与语法例句离线音频：全部朗读文本都有有效 mp3，文件名与原生查找键一致', () => {
  assert.ok(offlineManifest.total >= 1000, `离线音频条目应 >= 1000，实际 ${offlineManifest.total}`);
  let totalChecked = 0;
  for (const c of Array.from(COURSES)) {
    const entry = offlineManifest.languages[c.id];
    assert.ok(entry, `${c.id} 缺少离线词句音频清单`);
    const { words, examples, all } = builtinSpeakTexts(c);
    assert.ok(words.length >= 50, `${c.id} 内置单词过少`);
    assert.ok(examples.length >= 20, `${c.id} 语法例句过少`);
    assert.equal(entry.count, all.length, `${c.id} 离线清单数量应与内置朗读文本总数一致`);
    for (const raw of all) {
      const clean = sanitize(raw);            // 原生 speakNet 先 sanitizeTtsText 再查内置音频
      assert.ok(entry.chars[raw], `${c.id} 缺少离线音频条目：${JSON.stringify(raw)}`);
      const file = entry.chars[raw];
      assert.equal(file, md5(c.id + '|' + raw) + '.mp3', `${c.id} 文件名应为 md5(lang|text).mp3`);
      assert.equal(file, md5(c.id + '|' + clean) + '.mp3', `${c.id} 清洗前后查找键应一致：${JSON.stringify(raw)}`);
      const full = fs.existsSync(path.join(OFFLINE_DIR, c.id, file))
        ? path.join(OFFLINE_DIR, c.id, file)
        : path.join(LETTER_DIR, c.id, file);
      assert.ok(fs.existsSync(full), `缺少音频文件 ${c.id}/${file}（${JSON.stringify(raw)}）`);
      const buf = fs.readFileSync(full);
      assert.ok(buf.length > 1024, `${c.id} ${JSON.stringify(raw)} 音频过短（${buf.length} B）`);
      assert.equal(isAudio(buf), true, `${c.id} ${JSON.stringify(raw)} 不是有效音频`);
      totalChecked++;
    }
    /* 该语言离线目录中的每个文件都应在清单内被引用 */
    const files = fs.readdirSync(path.join(OFFLINE_DIR, c.id)).filter((f) => f.endsWith('.mp3'));
    const listed = new Set(Object.values(entry.chars));
    for (const f of files) assert.ok(listed.has(f), `${c.id} 离线音频 ${f} 未登记在清单中`);
  }
  assert.equal(totalChecked, offlineManifest.total, '校验总数应等于清单总数');
});

test('原生离线词句发音接线：字母 → 内置词句 → 在线 TTS，且离线查找键为 md5(lang|清洗文本)', () => {
  const java = readRepo('app', 'src', 'main', 'java', 'com', 'jpmaster', 'jp', 'MainActivity.java');
  for (const token of [
    'private File extractOfflineAsset(String text, String langCode)',
    'private File extractBundledAudio(String text, String langCode, String folder, final String prefix, String logTag)',
    'offline_audio/',
    'extractOfflineAsset(txt, langCode)',
    'if (f == null) f = extractOfflineAsset(txt, langCode);   // 内置单词 / 例句离线音频（不依赖网络）',
    'if (f == null) f = fetchTtsFile(txt, langCode, seq);',
    'isUsableAudioFile(out)',
  ]) {
    assert.ok(java.includes(token), `MainActivity 缺少离线词句发音逻辑：${token}`);
  }
  const net = java.slice(java.indexOf('public void speakNet('), java.indexOf('public void prefetchTts('));
  const iLetter = net.indexOf('extractLetterAsset(txt, langCode)');
  const iOffline = net.indexOf('extractOfflineAsset(txt, langCode)');
  const iOnline = net.indexOf('fetchTtsFile(txt, langCode, seq)');
  assert.ok(iLetter > 0 && iOffline > iLetter && iOnline > iOffline, 'speakNet 应依次尝试：内置字母 → 内置词句 → 在线 TTS');
  assert.ok(net.includes('playLocal(f, r, seq, txt, tag)'), '命中内置音频后应直接本地播放');
  const bundle = java.slice(java.indexOf('private File extractBundledAudio('), java.indexOf('private boolean isUsableAudioFile('));
  assert.ok(bundle.includes('md5(langCode + "|" + text)'), '内置音频查找键应为 md5(lang|text)');
  assert.ok(bundle.includes('folder + "/" + langCode + "/" + key + ".mp3"'), '内置音频资源路径应为 <folder>/<lang>/<md5>.mp3');
});

test('在线 TTS 源顺序：词组 / 例句 Google 优先，单个单词有道优先', () => {
  const java = readRepo('app', 'src', 'main', 'java', 'com', 'jpmaster', 'jp', 'MainActivity.java');
  const fn = java.slice(java.indexOf('private static boolean looksLikePhrase('), java.indexOf('private File fetchTtsFile('));
  for (const token of ['Character.isWhitespace(c)', "c == '\\u3002'", "c == '\\uFF01'", 'codePointCount', '"ja".equals(langCode) ? n > 10 : n > 14']) {
    assert.ok(fn.includes(token), `looksLikePhrase 缺少判定条件：${JSON.stringify(token)}`);
  }
  const src = java.slice(java.indexOf('List<String[]> sources = new ArrayList<>();'), java.indexOf('for (String[] src : sources)'));
  assert.ok(src.includes('final String gtl = "ja".equals(langCode) ? "ja" : tl;'), '日语与其余语言应映射到正确的 Google tl 代码');
  assert.ok(src.includes('le=" + ("ja".equals(langCode) ? "jap" : tl)'), '有道 le 参数：日语 jap，其他语言用 tl');
  assert.ok(src.includes('if (looksLikePhrase(cleanText, langCode)) {'), '应按词组 / 单词选择源顺序');
  const phrase = src.slice(src.indexOf('if (looksLikePhrase(cleanText, langCode)) {'), src.indexOf('} else {'));
  assert.ok(phrase.indexOf('googleA, UA_PC') > 0 && phrase.indexOf('googleA, UA_PC') < phrase.indexOf('googleB, UA_PC'), '词组 / 例句应先 Google translate_tts，再 translate.googleapis.com');
  const yPh = phrase.indexOf('youdao, UA_PC');
  assert.ok(yPh > phrase.indexOf('googleB, UA_PC'), '词组 / 例句仅在有道兜底位置尝试');
  assert.ok(phrase.includes('cleanText.length() <= 24 && !cleanText.matches(".*[.!?。！？].*")'), '整句不应再请求有道');
  const word = src.slice(src.indexOf('} else {'));
  assert.ok(word.indexOf('youdao, UA_PC') > 0 && word.indexOf('youdao, UA_PC') < word.indexOf('googleA, UA_PC'), '单个单词应保持有道优先、Google 兜底');
  assert.ok(word.indexOf('googleB, UA_PC') > word.indexOf('googleA, UA_PC'), '单个单词也应有 googleapis 兜底');
});

test('考试倒计时预计考期展示：所有语言自动考期、估算标记与自定义覆盖说明', () => {
  const now = new Date(2026, 11, 17);
  for (const c of Array.from(COURSES)) {
    assert.ok(c.exam && c.exam.auto && ExamCore.AUTO_SCHEDULES[c.exam.auto], `${c.id} 应配置自动考期规则`);
    const auto = ExamCore.computeExam(c.exam, {}, now);
    assert.equal(auto.hasDate, true, `${c.id} 默认应有倒计时日期`);
    assert.equal(auto.estimated, c.id !== 'ja', `${c.id} 仅非 JLPT 标记为预计考期`);
    const custom = ExamCore.computeExam(c.exam, { date: '2027-05-08' }, now);
    assert.equal(custom.custom, true);
    assert.equal(custom.estimated, false);
    assert.equal(custom.dateStr, '2027-05-08');
    /* 自动考期在 7 门语言中都能算出正整数天（不出现 null / NaN） */
    for (const rule of Object.values(ExamCore.AUTO_SCHEDULES)) {
      const dates = ExamCore.scheduleDates(rule, now);
      assert.ok(dates.length >= 10, '考季规则应生成多年候选日期');
      for (let i = 1; i < dates.length; i++) assert.ok(dates[i] > dates[i - 1], '候选考期应严格升序');
      for (const d of dates) assert.ok(d.getDay() === rule.weekday, '候选考期应落在规则星期');
    }
  }
  const app = readAsset('app.js');
  for (const token of [
    'info.estimated',
    '预计下一场 · ',
    '当前按常见考季估算下一场',
    '填写的自定义考期',
    'JLPT 官方自动考期；其他语言按常见考季估算预计考期',
  ]) {
    assert.ok(app.includes(token), `app.js 缺少预计考期展示 / 说明：${token}`);
  }
});

test('等级逻辑：pickLevel 拒绝跨语言 / 非法等级，按优先级回退到合法等级', () => {
  const cefr = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const jlpt = ['N5', 'N4', 'N3', 'N2', 'N1'];
  assert.equal(ExamCore.pickLevel(cefr, ['A2', 'A1']), 'A2', '合法目标等级优先');
  assert.equal(ExamCore.pickLevel(cefr, ['N5', 'B1', 'A1']), 'B1', '跨语言等级 N5 应被跳过');
  assert.equal(ExamCore.pickLevel(cefr, ['N5', 'ALL', '']), 'A1', '都非法时回退到该语言首个等级');
  assert.equal(ExamCore.pickLevel(cefr, []), 'A1');
  assert.equal(ExamCore.pickLevel(cefr, ['ALL']), 'A1', '全部等级 ALL 不是合法的考试目标等级');
  assert.equal(ExamCore.pickLevel(jlpt, ['', 'N3', 'N4']), 'N3', '空目标等级跟随当前学习等级');
  assert.equal(ExamCore.pickLevel(jlpt, ['A1', 'N2']), 'N2', '日语等级体系不接受 CEFR 等级');
  assert.equal(ExamCore.pickLevel(undefined, ['A1']), '', '缺失等级表时安全返回空串');
});

test('等级显示修复接线：等级切换同步考试目标、存档逐语言校验、设置页不再沿用旧等级', () => {
  const app = readAsset('app.js');
  for (const token of [
    'ExamCore.pickLevel(cls, [st.level, S.set.level, saved])',
    'function setCourseLevel(lv, opts){',
    'setCourseLevel(b.dataset.lv);',
    'if(e.level && !cls.includes(e.level)) e.level = \'\';',
    "if(S.langLv[id] !== 'ALL' && !cls.includes(S.langLv[id])) delete S.langLv[id];",
    'exSt.level = lv;                         // 考试目标等级跟随设置里选择的等级，避免停留在旧等级',
    'if(exStCur.level && !C.levels.includes(exStCur.level)) exStCur.level = \'\';',
    "S.set.level = (saved && (C.levels.includes(saved) || saved === 'ALL')) ? saved : C.levels[0];",
  ]) {
    assert.ok(app.includes(token), `app.js 缺少等级同步 / 校验逻辑：${token}`);
  }
  assert.equal(app.includes('if(!exSt.level) exSt.level = S.set.level;'), false, '设置页不应把旧的 S.set.level 写入考试目标等级');
  /* setSave 中先应用新等级并同步 exSt.level，再执行可能发生的语言切换 */
  const save = app.slice(app.indexOf("$('#setSave').onclick = ()=>{"), app.indexOf("/* ---------- 导出 / 导入"));
  const iLv = save.indexOf('exSt.level = lv;');
  const iDate = save.indexOf('exSt.date = examDateVal;');
  const iSwitch = save.indexOf('switchCourse(newLang);');
  assert.ok(iDate > 0 && iLv > iDate && iSwitch > iLv, '保存设置时应先同步日期与目标等级，再切换语言');
  /* 倒计时卡的等级按钮仍写入当前语言的独立目标等级并保存刷新 */
  const jlpt = app.slice(app.indexOf('function renderJlpt(){'), app.indexOf('function renderLevelChips(){'));
  assert.ok(jlpt.includes('const st = examState(); st.level = b.dataset.lv;'), '倒计时卡等级按钮应写入该语言目标等级');
  assert.ok(jlpt.includes("if(activeId === 'ja') S.set.jlptLv = b.dataset.lv;"), '日语应同步旧版 jlptLv 字段');
  assert.ok(jlpt.includes('saveState(); renderJlpt(); refreshHome();'), '点击目标等级后应保存并刷新');
  for (const id of ['es', 'ko', 'fr', 'de', 'ru', 'it']) {
    assert.ok(COURSE_MAP[id].levels.length === 5, `${id} 应有 5 个等级`);
  }
  /* 估算考期不再让卡片显示“— / 待设置”，仅保留兜底分支 */
  assert.ok(jlpt.includes("if(!info.hasDate){"), 'renderJlpt 保留无日期兜底分支');
  assert.ok(jlpt.includes("card.classList.remove('exam-empty');"), '有预计考期时应移除 exam-empty 样式');
});
