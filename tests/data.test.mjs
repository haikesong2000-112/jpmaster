/**
 * 离线数据完整性测试：
 *  - data_grammar.js：JLPT N5→N1 语法点（条数、等级分布、字段与例句）
 *  - data_kana.js：五十音图（分段、行数、假名与罗马音对齐）
 *  - data_vocab.js：内置词库（行数、列数、等级分布、假名合法性、去重）
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBrowserScript, loadCourses, hasKanji, hasKana, hasReplacementChar } from './helpers.mjs';

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1'];
const EXTRA_IDS = ['es', 'ko', 'fr', 'de', 'ru', 'it'];

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function countBy(items, keyOf) {
  const out = {};
  for (const item of items) {
    const k = keyOf(item);
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

test('data_grammar.js：语法数据总量与等级分布', () => {
  const { GRAMMAR_DATA: grammar } = loadBrowserScript('data_grammar.js');
  assert.ok(Array.isArray(grammar), 'window.GRAMMAR_DATA 应为数组');
  assert.equal(grammar.length, 92, 'N5→N1 共 92 条语法点');
  assert.deepEqual(countBy(grammar, (g) => g.lv), { N5: 20, N4: 20, N3: 20, N2: 16, N1: 16 });
});

test('data_grammar.js：每条语法字段完整、例句不少于 2 组', () => {
  const { GRAMMAR_DATA: grammar } = loadBrowserScript('data_grammar.js');
  const seen = new Set();
  grammar.forEach((item, idx) => {
    const where = `第 ${idx + 1} 条（${item.lv} ${item.g}）`;
    assert.ok(LEVELS.includes(item.lv), `${where}：等级非法`);
    for (const field of ['g', 'mean', 'conn', 'note']) {
      assert.ok(isNonEmptyString(item[field]), `${where}：字段 ${field} 缺失或为空`);
      assert.equal(hasReplacementChar(item[field]), false, `${where}：字段 ${field} 含损坏字符 U+FFFD`);
    }
    assert.ok(hasKanji(item.mean), `${where}：中文释义应包含汉字`);
    assert.ok(Array.isArray(item.ex) && item.ex.length >= 2, `${where}：例句少于 2 组`);
    for (const pair of item.ex) {
      assert.ok(Array.isArray(pair) && pair.length === 2, `${where}：例句应为 [日文, 中文] 二元组`);
      const [ja, zh] = pair;
      assert.ok(isNonEmptyString(ja) && hasKana(ja), `${where}：日文例句应包含假名：${ja}`);
      assert.ok(isNonEmptyString(zh) && hasKanji(zh), `${where}：中文翻译应包含汉字：${zh}`);
    }
    const key = `${item.lv}|${item.g}`;
    assert.equal(seen.has(key), false, `${where}：同等级内语法句型重复`);
    seen.add(key);
  });
});

test('data_kana.js：五十音图分段、行数与假名/罗马音对齐', () => {
  const { KANA } = loadBrowserScript('data_kana.js');
  assert.ok(KANA && typeof KANA === 'object', 'window.KANA 应存在');

  const expectedRows = {
    hira: 11, kata: 11, dakuHira: 5, dakuKata: 5, youonHira: 11, youonKata: 11,
  };
  assert.deepEqual(Object.keys(KANA).sort(), Object.keys(expectedRows).sort());

  for (const [section, rowCount] of Object.entries(expectedRows)) {
    const rows = KANA[section];
    assert.ok(Array.isArray(rows), `${section} 应为数组`);
    assert.equal(rows.length, rowCount, `${section} 行数`);
    const cellCount = section.startsWith('youon') ? 3 : 5;
    for (const row of rows) {
      assert.ok(isNonEmptyString(row.r), `${section} 存在缺少行名的行`);
      assert.match(row.r, /^(ん|ン|.+[行系])$/, `${section} 行名应以「行 / 系」结尾（拨音行写作 ん / ン）：${row.r}`);
      assert.ok(Array.isArray(row.k) && row.k.length === cellCount, `${section} ${row.r}：假名数量应为 ${cellCount}`);
      assert.ok(Array.isArray(row.y) && row.y.length === cellCount, `${section} ${row.r}：罗马音数量应为 ${cellCount}`);
      row.k.forEach((kana, i) => {
        const romaji = row.y[i];
        if (isNonEmptyString(kana)) {
          assert.ok(hasKana(kana), `${section} ${row.r} 第 ${i + 1} 格不是假名：${kana}`);
          assert.ok(isNonEmptyString(romaji), `${section} ${row.r} 第 ${i + 1} 格缺少罗马音`);
        } else {
          assert.equal(romaji, '', `${section} ${row.r} 第 ${i + 1} 格：无假名时罗马音应为空`);
        }
      });
    }
  }
});

test('data_vocab.js：内置词库 421 词、五列格式与等级分布', () => {
  const { VOCAB_RAW } = loadBrowserScript('data_vocab.js');
  assert.equal(typeof VOCAB_RAW, 'string', 'window.VOCAB_RAW 应为字符串');
  const lines = VOCAB_RAW.trim().split(/\r?\n/);
  assert.equal(lines.length, 421, '内置词库共 421 词');

  const seen = new Set();
  const rows = lines.map((line, i) => {
    const cols = line.split('|');
    const where = `第 ${i + 1} 行：${line}`;
    assert.equal(cols.length, 5, `${where} 应为「表記|かな|释义|词性|等级」五列`);
    const [word, kana, mean, pos, level] = cols;
    assert.ok(isNonEmptyString(word), `${where} 表記为空`);
    assert.match(kana, /^[\u3040-\u30ff\u30fc]+$/, `${where} 读音应为假名`);
    assert.ok(isNonEmptyString(mean) && hasKanji(mean), `${where} 释义应包含中文`);
    assert.ok(isNonEmptyString(pos) && hasKanji(pos), `${where} 词性不能为空`);
    assert.ok(LEVELS.includes(level), `${where} 等级非法`);
    assert.equal(hasReplacementChar(line), false, `${where} 含损坏字符 U+FFFD`);
    const key = `${word}|${kana}`;
    assert.equal(seen.has(key), false, `${where} 词条重复`);
    seen.add(key);
    return { word, kana, mean, pos, level };
  });

  assert.deepEqual(countBy(rows, (r) => r.level), { N5: 91, N4: 76, N3: 84, N2: 90, N1: 80 });
});

/* ============================================================
 *  多语言课程数据（西班牙语 / 韩语 / 法语 / 德语 / 俄语 / 意大利语）
 * ============================================================ */
const SCRIPT_RULES = {
  latin: {
    readingRe: /^[A-Za-z\u00C0-\u024F\u1E00-\u1EFF'’ .-]+$/,
    textRe: /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/,
  },
  hangul: {
    readingRe: /^[a-z][a-z\- ]*$/i,
    textRe: /[\uAC00-\uD7AF]/,
  },
  cyrillic: {
    readingRe: /^[\u0400-\u04FF\u0301\s-]+$/,
    textRe: /[\u0400-\u04FF]/,
  },
};

function courseList() {
  const { COURSES } = loadCourses();
  return COURSES || [];
}

test('课程注册表：7 门语言齐全且元数据完整', () => {
  const courses = courseList();
  assert.deepEqual(Array.from(courses, (c) => c.id), ['ja', 'es', 'ko', 'fr', 'de', 'ru', 'it']);
  const names = Array.from(courses, (c) => c.name);
  for (const name of ['日语', '西班牙语', '韩语', '法语', '德语', '俄语', '意大利语']) {
    assert.ok(names.includes(name), `缺少语言：${name}`);
  }
  const ttsCodes = ['ja', 'es', 'ko', 'fr', 'de', 'ru', 'it'];
  for (const c of courses) {
    const where = `课程 ${c.id}`;
    for (const field of ['name', 'native', 'logo', 'tts', 'ttsNet', 'levelDesc', 'chartName', 'chartTitle', 'quizTitle', 'tabChart', 'sample', 'sysPrompt', 'readingRule', 'typingHint', 'typingPlaceholder', 'soundAsk', 'exHint', 'genExample', 'posHint', 'wordCols', 'quickGrammar', 'translatePrompt']) {
      assert.ok(typeof c[field] === 'string' && c[field].trim().length > 0, `${where} 缺少字段 ${field}`);
    }
    assert.match(c.tts, /^[a-z]{2}-[A-Z]{2}$/, `${where} tts 应为 BCP-47 标签`);
    assert.ok(ttsCodes.includes(c.ttsNet), `${where} ttsNet 非法`);
    assert.ok(c.sysPrompt.length > 60, `${where} 系统提示词过短`);
    assert.ok(c.sysPrompt.includes(c.name), `${where} 系统提示词应包含语言名称`);
    assert.ok(Array.isArray(c.levels) && c.levels.length === 5, `${where} 应有 5 个等级`);
    assert.equal(c.levelNames.ALL, '全部等级', `${where} 缺少 ALL 等级名`);
    for (const lv of c.levels) assert.ok(c.levelNames[lv], `${where} 缺少等级名 ${lv}`);
    for (const k of ['late', 'morning', 'day', 'evening']) assert.ok(c.greet[k], `${where} 缺少问候语 ${k}`);
    assert.ok(c.chart && Array.isArray(c.chart.scripts) && c.chart.scripts.length >= 1, `${where} 缺少字母表`);
    if (c.id === 'ja') {
      assert.deepEqual(Array.from(c.levels), LEVELS);
      assert.ok(c.exam && c.exam.name === 'JLPT' && c.exam.auto === 'jlpt', '日语课程应有 JLPT 自动考期配置');
      assert.ok(c.exam.hint && c.exam.label, 'JLPT 考试配置应包含 label / hint');
    } else {
      assert.deepEqual(Array.from(c.levels), CEFR);
      const autoMap = { es: 'dele', ko: 'topik', fr: 'delf', de: 'goethe', ru: 'torfl', it: 'cils' };
      assert.ok(c.exam && c.exam.name && c.exam.label && c.exam.hint, `${where} 应配置考试倒计时（DELE/TOPIK/DELF 等）`);
      assert.equal(c.exam.auto, autoMap[c.id], `${where} 应配置对应的常见考季（未填日期时估算下一场预计考期）`);
      assert.match(c.exam.hint, /预计|以官方为准/, `${where} 考期说明应注明为预计 / 以官方为准`);
      assert.ok(SCRIPT_RULES[c.script], `${where} script 类型非法：${c.script}`);
    }
  }
});

test('非日语课程：词库 100 词、五列格式、等级分布与去重', () => {
  const courses = courseList().filter((c) => EXTRA_IDS.includes(c.id));
  assert.equal(courses.length, 6);
  for (const c of courses) {
    const where = `课程 ${c.id}`;
    const rule = SCRIPT_RULES[c.script];
    const lines = String(c.vocabRaw || '').trim().split(/\r?\n/);
    assert.equal(lines.length, 100, `${where} 内置词库应为 100 词`);
    const seen = new Set();
    const byLv = {};
    lines.forEach((line, i) => {
      const at = `${where} 第 ${i + 1} 行：${line}`;
      const cols = line.split('|');
      assert.equal(cols.length, 5, `${at} 应为五列`);
      const [word, reading, mean, pos, lv] = cols;
      assert.ok(word.trim() && reading.trim() && mean.trim() && pos.trim(), `${at} 存在空字段`);
      assert.match(reading.trim(), rule.readingRe, `${at} 读音不符合 ${c.script} 规则`);
      assert.match(word.trim(), rule.textRe, `${at} 单词应包含 ${c.script} 文字`);
      assert.ok(hasKanji(mean), `${at} 中文释义应包含汉字`);
      assert.equal(hasReplacementChar(line), false, `${at} 含损坏字符 U+FFFD`);
      assert.ok(CEFR.includes(lv), `${at} 等级非法`);
      byLv[lv] = (byLv[lv] || 0) + 1;
      const key = `${word}|${reading}`;
      assert.equal(seen.has(key), false, `${at} 词条重复`);
      seen.add(key);
    });
    assert.deepEqual(byLv, { A1: 20, A2: 20, B1: 20, B2: 20, C1: 20 }, `${where} 等级分布应为每级 20 词`);
  }
});

test('非日语课程：语法 15 条、字段完整、双语例句符合文字系统', () => {
  const courses = courseList().filter((c) => EXTRA_IDS.includes(c.id));
  for (const c of courses) {
    const where = `课程 ${c.id}`;
    const rule = SCRIPT_RULES[c.script];
    const grammar = c.grammar || [];
    assert.equal(grammar.length, 15, `${where} 语法应为 15 条`);
    const byLv = {};
    const seen = new Set();
    grammar.forEach((item, idx) => {
      const at = `${where} 第 ${idx + 1} 条（${item.lv} ${item.g}）`;
      assert.ok(CEFR.includes(item.lv), `${at} 等级非法`);
      byLv[item.lv] = (byLv[item.lv] || 0) + 1;
      for (const field of ['g', 'mean', 'conn', 'note']) {
        assert.ok(typeof item[field] === 'string' && item[field].trim(), `${at} 字段 ${field} 缺失`);
        assert.equal(hasReplacementChar(item[field]), false, `${at} 字段 ${field} 含损坏字符`);
      }
      assert.ok(hasKanji(item.mean) && hasKanji(item.note), `${at} 释义与说明应为中文`);
      assert.ok(Array.isArray(item.ex) && item.ex.length >= 2, `${at} 例句少于 2 组`);
      for (const pair of item.ex) {
        assert.ok(Array.isArray(pair) && pair.length === 2, `${at} 例句应为 [外文, 中文] 二元组`);
        const [foreign, zh] = pair;
        assert.ok(typeof foreign === 'string' && rule.textRe.test(foreign), `${at} 外文例句应包含 ${c.script} 文字：${foreign}`);
        assert.ok(typeof zh === 'string' && hasKanji(zh), `${at} 中文翻译应包含汉字：${zh}`);
        assert.equal(hasReplacementChar(foreign) || hasReplacementChar(zh), false, `${at} 例句含损坏字符`);
      }
      const key = `${item.lv}|${item.g}`;
      assert.equal(seen.has(key), false, `${at} 句型重复`);
      seen.add(key);
    });
    assert.deepEqual(byLv, { A1: 3, A2: 3, B1: 3, B2: 3, C1: 3 }, `${where} 语法等级分布应为每级 3 条`);
  }
});

test('字母表数据：每个课程的字母表行结构完整，假名/字母与读音对齐', () => {
  const courses = courseList();
  let totalRows = 0;
  let totalCells = 0;
  for (const c of courses) {
    const where = `课程 ${c.id}`;
    const scripts = c.chart.scripts;
    assert.ok(scripts.length >= 1, `${where} 至少 1 个字母表分区`);
    for (const s of scripts) {
      assert.ok(s.id && s.name, `${where} 字母表分区缺少 id / name`);
      assert.ok(Array.isArray(s.cats) && s.cats.length >= 1, `${where} 字母表分区 ${s.name} 缺少分类`);
      for (const cat of s.cats) {
        assert.ok(cat.id && cat.name && Array.isArray(cat.rows) && cat.rows.length >= 1, `${where} ${s.name}/${cat.name} 分类不完整`);
        let uniqueY = new Set();
        for (const row of cat.rows) {
          totalRows++;
          assert.ok(typeof row.r === 'string' && row.r.trim(), `${where} 存在缺少行名的行`);
          assert.ok(Array.isArray(row.k) && Array.isArray(row.y) && row.k.length === row.y.length, `${where} ${row.r}：k 与 y 长度不一致`);
          row.k.forEach((k, i) => {
            const y = row.y[i];
            assert.equal(typeof k, 'string');
            assert.equal(typeof y, 'string');
            if (k) {
              totalCells++;
              assert.ok(y.trim(), `${where} ${row.r} 第 ${i + 1} 格缺少读音/名称`);
              uniqueY.add(y);
            } else {
              assert.equal(y, '', `${where} ${row.r} 第 ${i + 1} 格：无字符时读音应为空`);
            }
          });
        }
        assert.ok(uniqueY.size >= 4, `${where} ${s.name}/${cat.name} 至少应有 4 个不同读音，便于测验出选项`);
      }
    }
  }
  assert.ok(totalRows >= 80, '全部课程字母表行数合计应不少于 80 行');
  assert.ok(totalCells >= 230, '全部课程字母表格子数合计应不少于 230 个');
});

test('全部课程汇总：内置 1021 词、182 条语法', () => {
  const courses = courseList();
  const words = courses.reduce((n, c) => n + String(c.vocabRaw || '').trim().split(/\r?\n/).length, 0);
  const grammar = courses.reduce((n, c) => n + (c.grammar || []).length, 0);
  assert.equal(words, 421 + 6 * 100);
  assert.equal(grammar, 92 + 6 * 15);
});
