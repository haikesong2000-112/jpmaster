/**
 * v2.2 功能测试：
 *  - exam-core.js：JLPT 自动考期（7/12 月第一个周日）、自定义考期、其他语言考试倒计时、无效日期
 *  - grammar-core.js：7 门语言语法练习多题型生成、选项去重、易错优先、等级筛选
 *  - wordlists/*.json：6 门语言官方推荐词库结构、读音规则、中文释义、与内置词库互补
 *  - 静态检查：发音修复（多语言 TTS 源 / 缓存完整性 / 回退 / 并发）与新增界面入口
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, loadCourses, readAsset, readRepo, repoExists } from './helpers.mjs';

const require = createRequire(import.meta.url);
const ExamCore = require(path.join(ROOT, 'app/src/main/assets/exam-core.js'));
const GrammarCore = require(path.join(ROOT, 'app/src/main/assets/grammar-core.js'));
const LibCore = require(path.join(ROOT, 'app/src/main/assets/lib-core.js'));

const COURSES = loadCourses().COURSES;
const COURSE_MAP = Object.fromEntries(Array.from(COURSES, (c) => [c.id, c]));

function seededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ============================ exam-core.js ============================ */
test('exam-core：JLPT 官方考期为每年 7 月 / 12 月第一个周日', () => {
  assert.equal(ExamCore.ymd(ExamCore.firstSunday(2026, 6)), '2026-07-05');
  assert.equal(ExamCore.ymd(ExamCore.firstSunday(2026, 11)), '2026-12-06');
  assert.equal(ExamCore.ymd(ExamCore.firstSunday(2025, 6)), '2025-07-06');
  assert.equal(ExamCore.ymd(ExamCore.firstSunday(2025, 11)), '2025-12-07');
  const now = new Date(2026, 11, 17);
  const info = ExamCore.computeExam(COURSE_MAP.ja.exam, {}, now);
  assert.equal(info.hasDate, true);
  assert.equal(info.auto, true);
  assert.equal(info.custom, false);
  assert.equal(info.dateStr, '2027-07-04', '2026-12-17 之后下一场 JLPT 应为 2027-07-04');
  const expectDays = Math.round((new Date(2027, 6, 4) - new Date(2026, 11, 17)) / 86400000);
  assert.equal(info.days, expectDays);
  assert.ok(info.pct >= 0 && info.pct <= 100);
  assert.equal(info.ended, false);
});

test('exam-core：自定义考期覆盖自动考期，过期考期标记 ended', () => {
  const now = new Date(2026, 11, 17);
  const future = ExamCore.computeExam(COURSE_MAP.ja.exam, { date: '2027-01-10' }, now);
  assert.equal(future.custom, true);
  assert.equal(future.dateStr, '2027-01-10');
  assert.equal(future.days, 24);
  assert.equal(future.ended, false);

  const past = ExamCore.computeExam(COURSE_MAP.ja.exam, { date: '2026-12-06' }, now);
  assert.equal(past.hasDate, true);
  assert.equal(past.ended, true);
  assert.equal(past.days, 0);
  assert.equal(past.pct, 100);

  const bad = ExamCore.computeExam(COURSE_MAP.ja.exam, { date: '2026-02-31' }, now);
  assert.equal(bad.custom, false, '无效日期应被忽略并回退到自动考期');
  assert.equal(bad.dateStr, '2027-07-04');
  assert.equal(ExamCore.parseYmd('2026-13-01'), null);
  assert.equal(ExamCore.parseYmd('abc'), null);
});

test('exam-core：其他语言考试未填日期时按常见考季估算下一场（不再空白），填写自定义日期后覆盖', () => {
  const now = new Date(2026, 11, 17);
  const expected = { es: 'dele', ko: 'topik', fr: 'delf', de: 'goethe', ru: 'torfl', it: 'cils' };
  for (const id of ['es', 'ko', 'fr', 'de', 'ru', 'it']) {
    const cfg = COURSE_MAP[id].exam;
    assert.ok(cfg && cfg.name && cfg.label && cfg.hint, `${id} 应有考试配置`);
    assert.equal(cfg.auto, expected[id], `${id} 应绑定对应的常见考季`);

    const est = ExamCore.computeExam(cfg, {}, now);
    assert.equal(est.hasDate, true, `${id} 未设日期时也应给出预计考期（倒计时不空白）`);
    assert.equal(est.auto, true);
    assert.equal(est.custom, false);
    assert.equal(est.estimated, true, `${id} 未填日期时应标记为估算考期`);
    assert.equal(est.ended, false);
    assert.ok(est.next instanceof Date && est.next >= new Date(2026, 11, 17), `${id} 预计考期应在今天之后`);
    assert.ok(Number.isInteger(est.days) && est.days >= 0 && est.days <= 366, `${id} 倒计时应为有效天数`);
    assert.match(est.dateStr, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(est.pct >= 0 && est.pct <= 100);
    assert.equal(est.name, cfg.name);
    assert.ok(Array.isArray(ExamCore.scheduleDates(ExamCore.AUTO_SCHEDULES[cfg.auto], now)));
    /* 考季规则落在对应星期：DELE 周六、TOPIK 周日、DELF 周日、Goethe 周六、TORFL 周六、CILS 周六 */
    const weekday = { es: 6, ko: 0, fr: 0, de: 6, ru: 6, it: 6 }[id];
    assert.equal(est.next.getDay(), weekday, `${id} 预计考期应落在规则星期`);

    const set = ExamCore.computeExam(cfg, { date: '2027-03-01' }, now);
    assert.equal(set.hasDate, true);
    assert.equal(set.custom, true);
    assert.equal(set.estimated, false, '填写准确日期后不再标记为估算');
    assert.equal(set.dateStr, '2027-03-01');
    assert.equal(set.days, Math.round((new Date(2027, 2, 1) - now) / 86400000));
    assert.ok(set.pct >= 0 && set.pct <= 100);

    const ended = ExamCore.computeExam(cfg, { date: '2026-11-01' }, now);
    assert.equal(ended.ended, true);
    assert.equal(ended.days, 0);
    assert.equal(ended.pct, 100);
  }
});

test('exam-core：预计考期随日期滚动，JLPT 官方考期不标记为估算', () => {
  const ja = ExamCore.computeExam(COURSE_MAP.ja.exam, {}, new Date(2026, 11, 17));
  assert.equal(ja.estimated, false, 'JLPT 为官方规则，不属于估算');
  /* DELE：2026-12-17 之后下一场为 2027 年 4 月第 2 个周六（2027-04-10） */
  const es = ExamCore.computeExam(COURSE_MAP.es.exam, {}, new Date(2026, 11, 17));
  assert.equal(es.dateStr, '2027-04-10');
  assert.equal(ExamCore.ymd(ExamCore.nthWeekday(2027, 3, 2, 6)), '2027-04-10');
  /* 一年之后下一次估算自动滚动到下一考季，而不是显示过期日期 */
  const es2 = ExamCore.computeExam(COURSE_MAP.es.exam, {}, new Date(2027, 5, 1));
  assert.equal(es2.estimated, true);
  assert.ok(es2.next > new Date(2027, 5, 1));
  assert.equal(es2.ended, false);
});

/* ============================ grammar-core.js ============================ */
test('grammar-core：7 门语言都能生成结构完整的 5 种题型练习', () => {
  for (const c of Array.from(COURSES)) {
    const grammar = Array.from(c.grammar || []).map((x, i) => Object.assign({}, x, { id: x.id || ('g-' + c.id + '-' + i), lv: String(x.lv || '').toUpperCase() }));
    const qs = GrammarCore.buildQuestionSet(grammar, {}, {
      level: 'ALL', count: 10, mode: 'mixed', rnd: seededRng(42), connLabel: '接续'
    });
    assert.equal(qs.length, Math.min(10, grammar.length), `${c.id} 题量`);
    const typesSeen = new Set();
    for (const q of qs) {
      typesSeen.add(q.type);
      assert.ok(q.gid && q.lv && q.kicker, `${c.id} 题目字段缺失`);
      assert.ok(GrammarCore.TYPES.includes(q.type));
      assert.equal(q.options.length, 4, `${c.id} ${q.gid} 应有 4 个选项`);
      assert.equal(new Set(q.options).size, 4, `${c.id} ${q.gid} 选项应去重`);
      assert.ok(q.options.includes(q.answer), `${c.id} ${q.gid} 选项应包含正确答案`);
      assert.equal(q.answer, q.correct);
      assert.ok(q.explain.includes(q.g), `${c.id} 解析应包含语法句型`);
    }
    assert.equal(typesSeen.size, 5, `${c.id} 10 题应覆盖 5 种题型`);
  }
});

test('grammar-core：等级筛选与易错特训优先出答错最多的语法', () => {
  const grammar = Array.from(COURSE_MAP.es.grammar).map((x, i) => Object.assign({}, x, { id: x.id || ('g-es-' + i), lv: String(x.lv || '').toUpperCase() }));
  const a1 = GrammarCore.buildQuestionSet(grammar, {}, { level: 'A1', count: 12, rnd: seededRng(7) });
  assert.ok(a1.length > 0 && a1.every((q) => q.lv === 'A1'), 'A1 筛选应只出 A1 语法');

  const target = grammar[11];
  const rec = {};
  rec[target.id] = { wrong: 5, seen: 3, state: 0 };
  rec[grammar[0].id] = { wrong: 1, seen: 2, state: 0 };
  rec[grammar[1].id] = { wrong: 0, seen: 2, state: 2 };
  const weak = GrammarCore.buildQuestionSet(grammar, rec, { level: 'ALL', count: 5, mode: 'weak', rnd: seededRng(1) });
  assert.equal(weak.length, 5);
  assert.equal(weak[0].gid, target.id, 'wrong 次数最多的语法应排第一题');
  assert.equal(weak[1].gid, grammar[0].id, '其次按 wrong 次数排序');
  assert.ok(weak.every((q) => q.mode === 'weak'));
  assert.equal(new Set(weak.map((q) => q.gid)).size, weak.length, '同一轮不应重复同一语法');
});

/* ============================ 官方推荐词库 ============================ */
const SCRIPT_RULES = {
  latin: { readingRe: /^[A-Za-z\u00C0-\u024F\u1E00-\u1EFF'’ .-]+$/ },
  hangul: { readingRe: /^[a-z][a-z\- ]*$/i },
  cyrillic: { readingRe: /^[\u0400-\u04FF\u0301\s-]+$/ },
};

test('wordlists：6 门语言官方词库各 200 词（每级 40）、读音与中文释义合规', () => {
  for (const id of ['es', 'ko', 'fr', 'de', 'ru', 'it']) {
    const file = path.join(ROOT, 'wordlists', `${id}.json`);
    assert.ok(fs.existsSync(file), `缺少官方词库 wordlists/${id}.json`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const where = `wordlists/${id}.json`;
    assert.equal(data.lang, id);
    assert.ok(data.name && data.title && data.source, `${where} 缺少元数据`);
    assert.match(data.source, /FrequencyWords|CEFR|高频/, '应标注权威来源依据');
    assert.equal(data.count, 200);
    assert.equal(data.perLevel, 40);
    assert.equal(data.rows.length, 200, `${where} 应包含 200 词`);
    const C = COURSE_MAP[id];
    const rule = SCRIPT_RULES[C.script];
    const byLv = {};
    const seen = new Set();
    for (const row of data.rows) {
      assert.ok(Array.isArray(row) && row.length === 5, `${where} 行应为 5 列`);
      const [w, reading, mean, pos, lv] = row;
      assert.ok(w && reading && mean && pos, `${where} 存在空字段`);
      assert.ok(w.length <= 24 && reading.length <= 24, `${where} 字段过长：${w}`);
      assert.match(reading, rule.readingRe, `${where} 读音不符合规则：${w} → ${reading}`);
      assert.match(mean, /[\u4e00-\u9fa5]/, `${where} 释义应为中文：${w}`);
      assert.equal(mean.includes('\uFFFD') || w.includes('\uFFFD'), false, `${where} 含损坏字符`);
      assert.ok(C.levels.includes(lv), `${where} 等级非法：${lv}`);
      byLv[lv] = (byLv[lv] || 0) + 1;
      const key = w + '|' + reading;
      assert.equal(seen.has(key), false, `${where} 词条重复：${key}`);
      seen.add(key);
    }
    assert.deepEqual(byLv, { A1: 40, A2: 40, B1: 40, B2: 40, C1: 40 }, `${where} 每级应 40 词`);
  }
});

test('wordlists：官方词库与内置词库互补（内置 100 词全覆盖 + 100 个新增词）', () => {
  const courses = loadCourses().COURSES;
  for (const c of Array.from(courses).filter((x) => x.id !== 'ja')) {
    const baseLines = String(c.vocabRaw).trim().split(/\r?\n/).map((l) => l.split('|'));
    const baseKeys = new Set(baseLines.map((p) => p[0].trim() + '|' + p[1].trim()));
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'wordlists', `${c.id}.json`), 'utf8'));
    const officialKeys = new Set(data.rows.map((r) => r[0] + '|' + r[1]));
    let overlap = 0;
    for (const k of baseKeys) if (officialKeys.has(k)) overlap++;
    assert.equal(overlap, 100, `${c.id} 官方词库应包含全部 100 个内置词`);
    assert.equal(officialKeys.size - overlap, 100, `${c.id} 官方词库应提供 100 个新增词`);
    assert.equal(LibCore.validReading(c, data.rows[150][1]), true, `${c.id} 官方词库读音应被 LibCore 接受`);
  }
});

test('静态检查：发音修复（多语言 TTS 源、缓存完整性、回退与并发）', () => {
  const java = readRepo('app', 'src', 'main', 'java', 'com', 'jpmaster', 'jp', 'MainActivity.java');
  for (const token of [
    'Executors.newCachedThreadPool()',
    'sanitizeTtsText',
    'dict.youdao.com/dictvoice?le=" + ("ja".equals(langCode) ? "jap" : tl)',
    'isUsableAudioFile',
    '.part',
    'renameTo(out)',
    'setOnErrorListener',
    'setOnCompletionListener',
    'playLocal(f, r, seq, txt, tag)',
    'fetchTtsFile(txt, langCode, seq)',
    'Locale.forLanguageTag(langOnly)',
    'httpBytes(src[0], src[1], seq)',
    'looksLikePhrase(cleanText, langCode)',
    'translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + gtl + "&q=" + enc',
    'translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=" + gtl + "&q=" + enc',
  ]) {
    assert.ok(java.includes(token), `MainActivity 发音链路缺少：${token}`);
  }
  /* 词组 / 例句分支：Google TTS 排在前面；单个单词分支：有道排在前面，失败再由 Google 兜底 */
  const phraseBlock = java.slice(java.indexOf('if (looksLikePhrase(cleanText, langCode)) {'), java.indexOf('for (String[] src : sources)'));
  const gA = phraseBlock.indexOf('sources.add(new String[]{googleA, UA_PC});');
  const gB = phraseBlock.indexOf('sources.add(new String[]{googleB, UA_PC});');
  const yP = phraseBlock.indexOf('sources.add(new String[]{youdao, UA_PC});');
  assert.ok(gA > 0 && gB > gA, '词组 / 例句应优先使用 Google TTS（translate.google.com 与 translate.googleapis.com）');
  assert.ok(yP > gB, '词组 / 例句仅在有道兜底位置才尝试（Google 失败后）');
  const elseIdx = phraseBlock.indexOf('} else {');
  assert.ok(elseIdx > gB, '应保留单个单词分支');
  const wY = phraseBlock.indexOf('sources.add(new String[]{youdao, UA_PC});', elseIdx);
  const wG = phraseBlock.indexOf('sources.add(new String[]{googleA, UA_PC});', elseIdx);
  assert.ok(wY > elseIdx && wG > wY, '单个单词仍以有道优先，失败回退 Google');

  const app = readAsset('app.js');
  for (const fn of ['examState', 'examLevel', 'setCourseLevel', 'examInfo', 'renderJlpt', 'openGramPractice', 'buildPracticeQueue', 'gPracticeGrade', 'renderGramPracticeCard', 'renderOfficialSources', 'libDownloadOfficial']) {
    assert.ok(new RegExp(`function\\s+${fn}\\s*\\(`).test(app), `app.js 缺少函数 ${fn}`);
  }
  for (const token of ['OFFICIAL_WORDLISTS', 'wordlists/', 'GrammarCore.buildQuestionSet', 'ExamCore.computeExam', '#gPracticeBtn', '#gWeakBtn', '#officialLibList']) {
    assert.ok(app.includes(token), `app.js 缺少接线：${token}`);
  }
  const html = readAsset('ui.html');
  for (const id of ['gPracticeBtn', 'gWeakBtn', 'jlptTitle', 'examSetHint', 'officialLibList']) {
    if (id === 'officialLibList') continue;
    assert.ok(html.includes(`id="${id}"`), `ui.html 缺少 id="${id}"`);
  }
  for (const script of ['exam-core.js', 'grammar-core.js']) {
    assert.ok(html.includes(`src="${script}"`), `ui.html 应加载 ${script}`);
    assert.ok(repoExists('app', 'src', 'main', 'assets', script), `缺少资源 ${script}`);
  }
});
