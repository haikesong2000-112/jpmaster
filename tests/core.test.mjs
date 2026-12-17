/**
 * 核心逻辑单元测试（直接 require 纯模块）：
 *  - scheduler.js：SM-2 间隔计算边界（ease 上下限、iv 上限、忘记重置）
 *                FSRS 基本不变量与旧 SM-2 记录无损迁移
 *                buildReviewQueue：按 due 排序、每日上限、顺延统计（不静默截断）
 *  - lib-core.js：脏 CSV / JSON / 竖线文本容错解析、多语言读音校验、
 *                 AI 生成词条结构校验与去重、七国语言 wordId 隔离
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Scheduler = require(path.join(ROOT, 'app/src/main/assets/scheduler.js'));
const LibCore = require(path.join(ROOT, 'app/src/main/assets/lib-core.js'));
const DAY = 86400000;
const NOW = 1800000000000;

/* ============================ scheduler.js ============================ */
test('SM-2：忘记重置为 10 分钟并把 ease 压到下限 1.3', () => {
  const r = Scheduler.fresh('sm2', NOW);
  Scheduler.grade(r, 3, NOW, 'sm2');            // 秒懂 → iv=3, ease=2.64
  assert.equal(r.iv, 3);
  assert.ok(Math.abs(r.ease - 2.64) < 1e-9);
  const t2 = NOW + 3 * DAY;
  Scheduler.grade(r, 0, t2, 'sm2');             // 忘记
  assert.equal(r.iv, 10 / 1440);
  assert.equal(r.due, t2 + 10 * 60000);
  assert.equal(r.reps, 1);
  assert.equal(r.wrong, 1);
  assert.ok(Math.abs(r.ease - 2.42) < 1e-9);
  /* 连续忘记 10 次：ease 不会低于 1.3 */
  for (let i = 0; i < 10; i++) Scheduler.grade(r, 0, t2 + i * DAY, 'sm2');
  assert.equal(r.ease, 1.3);
  assert.equal(r.iv, 10 / 1440);
});

test('SM-2：模糊 / 认识 / 秒懂的间隔增长与上限（60 / 180 / 365 天）', () => {
  /* 模糊：iv<1 取 0.5 天；之后 ×1.25 上限 60 */
  let r = Scheduler.fresh('sm2', NOW);
  Scheduler.grade(r, 1, NOW, 'sm2');
  assert.equal(r.iv, 0.5);
  r = { due: NOW, iv: 55, ease: 2.5, reps: 5, wrong: 0, fav: false, t: NOW };
  Scheduler.grade(r, 1, NOW, 'sm2');
  assert.equal(r.iv, 60);
  assert.ok(Math.abs(r.ease - 2.42) < 1e-9);

  /* 认识：iv<1 取 1 天；×ease 上限 180 天 */
  r = Scheduler.fresh('sm2', NOW);
  Scheduler.grade(r, 2, NOW, 'sm2');
  assert.equal(r.iv, 1);
  r = { due: NOW, iv: 100, ease: 2.5, reps: 5, wrong: 0, fav: false, t: NOW };
  Scheduler.grade(r, 2, NOW, 'sm2');
  assert.equal(r.iv, 180);

  /* 秒懂：iv<1 取 3 天；×ease×1.35 上限 365 天；ease 上限 3.2 */
  r = Scheduler.fresh('sm2', NOW);
  Scheduler.grade(r, 3, NOW, 'sm2');
  assert.equal(r.iv, 3);
  r = { due: NOW, iv: 200, ease: 3.1, reps: 5, wrong: 0, fav: false, t: NOW };
  Scheduler.grade(r, 3, NOW, 'sm2');
  assert.equal(r.iv, 365);
  assert.equal(r.ease, 3.2);
  /* due = now + iv 天 */
  assert.equal(r.due, NOW + 365 * DAY);
});

test('FSRS：新卡片四档评分的基本状态与间隔', () => {
  const again = Scheduler.fresh('fsrs', NOW);
  Scheduler.grade(again, 0, NOW, 'fsrs');
  assert.equal(again.state, 1);
  assert.equal(again.iv, 1 / 1440);
  assert.equal(again.wrong, 1);

  const good = Scheduler.fresh('fsrs', NOW);
  Scheduler.grade(good, 2, NOW, 'fsrs');
  assert.equal(good.state, 1);
  assert.equal(good.iv, 10 / 1440);
  assert.ok(good.s > 0 && good.d >= 1 && good.d <= 10);

  const easy = Scheduler.fresh('fsrs', NOW);
  Scheduler.grade(easy, 3, NOW, 'fsrs');
  assert.equal(easy.state, 2);
  assert.ok(easy.iv >= 1, '秒懂新卡应直接毕业并给出至少 1 天间隔');
  assert.equal(easy.due, NOW + easy.iv * DAY);
  assert.ok(easy.d >= 1 && easy.d <= 10);
});

test('FSRS：复习成功间隔增长、Again 重置到重学且不超上限', () => {
  let r = Scheduler.fresh('fsrs', NOW);
  Scheduler.grade(r, 3, NOW, 'fsrs');          // 新卡秒懂 → Review
  const iv1 = r.iv;
  let t = r.due;
  Scheduler.grade(r, 2, t, 'fsrs');            // 到期答「认识」
  assert.equal(r.state, 2);
  assert.ok(r.iv > iv1, `复习成功间隔应增长：${iv1} → ${r.iv}`);
  const iv2 = r.iv;
  t = r.due;
  Scheduler.grade(r, 0, t, 'fsrs');            // 到期忘记
  assert.equal(r.state, 3);
  assert.equal(r.iv, 10 / 1440);
  assert.equal(r.lapses, 1);
  assert.equal(r.wrong, 1);
  assert.ok(r.s < iv2 + 1, '忘记后稳定性应回落');
  /* 间隔永远不超过 36500 天，难度保持在 1..10、稳定性为正 */
  for (let i = 0; i < 40; i++) {
    t = r.due;
    Scheduler.grade(r, 3, t, 'fsrs');
    assert.ok(r.iv > 0 && r.iv <= Scheduler.FSRS.MAX_IVL);
    assert.ok(r.d >= 1 && r.d <= 10 && r.s > 0);
  }
});

test('FSRS：旧 SM-2 记录无损迁移（保留 due，推导 s / d / state）', () => {
  const legacy = { due: NOW + 5 * DAY, iv: 5, ease: 2.64, reps: 4, wrong: 1, fav: true, t: NOW - 10 * DAY };
  const snapshot = JSON.parse(JSON.stringify(legacy));
  const r = Scheduler.ensureFSRS(legacy, NOW);
  assert.equal(r.due, snapshot.due, '迁移后已排好的到期时间不变');
  assert.equal(r.iv, snapshot.iv);
  assert.equal(r.reps, snapshot.reps);
  assert.equal(r.wrong, snapshot.wrong);
  assert.equal(r.fav, true);
  assert.equal(r.state, 2);
  assert.equal(r.s, 5, '旧 iv 天可直接作为初始稳定性');
  assert.ok(r.d >= 1 && r.d <= 10, '旧 ease 应映射到 1..10 的难度');
  assert.equal(r.last, snapshot.due - snapshot.iv * DAY, '应由 due - iv 反推上次复习时间');
  /* 迁移后的第一次复习可正常调度 */
  const t = r.due;
  Scheduler.grade(r, 3, t, 'fsrs');
  assert.ok(r.due > t && r.iv >= 5);
  /* 迁移是幂等的：再次 ensure 不改变已存在的 s / d */
  const s1 = r.s, d1 = r.d;
  Scheduler.ensureFSRS(r, t + DAY);
  assert.equal(r.s, s1);
  assert.equal(r.d, d1);
});

test('复习队列：按 due 排序、每日上限可配、超出上限明确顺延', () => {
  const words = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
  const rec = {
    a: { due: NOW - 4000 },
    b: { due: NOW - 1000 },
    c: { due: NOW - 3000 },
    d: { due: NOW + DAY },          // 未到期
    e: { due: NOW - 2000 },
  };
  const all = Scheduler.buildReviewQueue(words, rec, { now: NOW, dailyLimit: 100, doneToday: 0 });
  assert.deepEqual(all.queue.map((w) => w.id), ['a', 'c', 'e', 'b'], '应按 due 从早到晚排序');
  assert.equal(all.dueTotal, 4);
  assert.equal(all.deferred, 0);

  const limited = Scheduler.buildReviewQueue(words, rec, { now: NOW, dailyLimit: 3, doneToday: 1 });
  assert.equal(limited.remaining, 2);
  assert.deepEqual(limited.queue.map((w) => w.id), ['a', 'c']);
  assert.equal(limited.deferred, 2, '超限词应计入 deferred，而不是静默丢弃');
  assert.equal(limited.dueTotal, 4);

  const exhausted = Scheduler.buildReviewQueue(words, rec, { now: NOW, dailyLimit: 3, doneToday: 3 });
  assert.equal(exhausted.queue.length, 0);
  assert.equal(exhausted.deferred, 4, '已达上限时全部到期词顺延并可见');
});

/* ============================ lib-core.js ============================ */
test('lib-core：脏 CSV 容错（引号内逗号、BOM、表头、空行、重复行、注释）', () => {
  const csv = '\uFEFFword,reading,meaning,pos,level\r\n' +
    '"rule, general","rule, general","规则；常规",名,A1\r\n' +
    '\r\n' +
    '# 注释行\r\n' +
    'la casa,la casa,房子,名,A1\r\n' +
    'la casa,la casa,重复行,名,A1\r\n' +
    '   ,,空词条,,A1\r\n' +
    'el perro,el perro,狗,名,A2\r\n';
  const rows = LibCore.libParse(csv, 'A1');
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0].slice(0, 4), ['rule, general', 'rule, general', '规则；常规', '名']);
  assert.equal(rows[1][4], 'A1');
  assert.equal(rows[2][0], 'el perro');
  assert.equal(rows[2][4], 'A2', '行内等级列应覆盖默认等级');
});

test('lib-core：JSON 嵌套 / 字段别名解析与脏 JSON 回退', () => {
  const json = JSON.stringify({
    data: {
      items: [
        { word: 'la casa', reading: 'la casa', meaning: '房子', pos: '名', level: 'A1' },
        { kanji: '学校', kana: 'がっこう', english: '学校', type: '名', tags: 'JLPT_N4' },
        { foo: 'bar' },
      ],
    },
  });
  const rows = LibCore.libParse(json, 'A1');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].slice(0, 4), ['la casa', 'la casa', '房子', '名']);
  assert.equal(rows[1].slice(0, 4).join('|'), '学校|がっこう|学校|名');
  assert.equal(rows[1][4], 'N4', 'tags: JLPT_N4 应识别为 N4');

  /* 损坏的 JSON 不应抛错：回退到逐行解析 */
  const broken = '{"word":"la casa","reading":"la casa","meaning":"房子"\n';
  assert.deepEqual(LibCore.libParse(broken, 'A1'), []);
  /* HTML 错误页 / 404 文案直接忽略 */
  assert.deepEqual(LibCore.libParse('<!DOCTYPE html><html><body>404</body></html>', 'A1'), []);
  assert.deepEqual(LibCore.libParse('404: Not Found', 'A1'), []);
  /* 竖线文本支持 5 列（第 5 列为等级） */
  const pipe = 'hola|hola|你好|叹|A1\n안녕|annyeong|你好|叹|A1\n';
  const prow = LibCore.libParse(pipe, 'A2');
  assert.equal(prow.length, 2);
  assert.equal(prow[0][4], 'A1');
  assert.equal(prow[1][0], '안녕');
});

test('lib-core：多语言读音校验规则', () => {
  const ja = { id: 'ja', script: 'kana' };
  const ko = { id: 'ko', script: 'hangul' };
  const ru = { id: 'ru', script: 'cyrillic' };
  const es = { id: 'es', script: 'latin' };
  assert.equal(LibCore.validReading(ja, 'きせい'), true);
  assert.equal(LibCore.validReading(ja, 'kisei'), false);
  assert.equal(LibCore.validReading(ko, 'hakgyo'), true);
  assert.equal(LibCore.validReading(ko, '지속 가능한'.normalize ? 'jisok ganeunghan' : ''), true);
  assert.equal(LibCore.validReading(ko, '学校'), false);
  assert.equal(LibCore.validReading(ru, 'кни́га'), true);
  assert.equal(LibCore.validReading(ru, 'kniga'), false);
  assert.equal(LibCore.validReading(es, "l’eau"), true);
  assert.equal(LibCore.validReading(es, 'l’école'), true);
  assert.equal(LibCore.validReading(es, '12345'), false);
});

test('lib-core：AI 生成词条结构校验、去重与归一化', () => {
  const es = { id: 'es', script: 'latin' };
  const ok = LibCore.validateGenRow(['la playa', 'la playa', '海滩', '名'], es, { });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.row, ['la playa', 'la playa', '海滩', '名']);
  assert.equal(LibCore.validateGenRow(['la playa', 'la playa', 'beach', '名'], es).ok, false, '释义非中文应拒绝');
  assert.equal(LibCore.validateGenRow(['la playa', 'la playa', '海滩', '名'], es).reason, '');
  assert.equal(LibCore.validateGenRow(['la playa', 'la playa', '海滩', '名'], es, { known: { 'la playa': 1 } }).ok, false, '与现有词库重复应拒绝');
  assert.equal(LibCore.validateGenRow(['la playa', 'la playa', '海滩', '名'], es, { seen: { 'la playa|la playa': 1 } }).ok, false, '批次内重复应拒绝');
  assert.equal(LibCore.validateGenRow(['la playa', '123', '海滩', '名'], es).ok, false, '读音不符合规则应拒绝');
  assert.equal(LibCore.validateGenRow(['la playa', 'la playa', '海滩\uFFFD', '名'], es).reason, '含损坏字符');
  assert.equal(LibCore.validateGenRow(['a|b', 'a', '海滩', '名'], es).ok, false, '含非法分隔符应拒绝');
  assert.deepEqual(LibCore.cleanGenRow(['  la   playa ', 'la playa', ' 海滩 ', '  '], es), ['la playa', 'la playa', '海滩', '名']);
  const ja = { id: 'ja', script: 'kana' };
  assert.deepEqual(LibCore.cleanGenRow(['規制', 'きせい', '限制', '不存在的词性'], ja), ['規制', 'きせい', '限制', '名']);
});

test('lib-core：七国语言 wordId 隔离，不串进度', () => {
  const ids = new Set();
  for (const lang of ['ja', 'es', 'ko', 'fr', 'de', 'ru', 'it']) {
    ids.add(LibCore.wordId(lang, 'casa', 'casa'));
  }
  assert.equal(ids.size, 7, '相同拼写在不同语言下应得到 7 个不同的 id');
  assert.equal(LibCore.wordId('ja', '会う', 'あう'), '会う|あう', '日语沿用旧 id 格式以兼容历史进度');
  assert.equal(LibCore.wordId('es', 'la casa', 'la casa'), 'es:la casa|la casa');
  assert.equal(LibCore.wordId('ru', 'книга', 'кни́га'), 'ru:книга|кни́га');
  assert.notEqual(LibCore.wordId('fr', 'la maison', 'la maison'), LibCore.wordId('it', 'la maison', 'la maison'));
});
