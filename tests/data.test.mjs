/**
 * 离线数据完整性测试：
 *  - data_grammar.js：JLPT N5→N1 语法点（条数、等级分布、字段与例句）
 *  - data_kana.js：五十音图（分段、行数、假名与罗马音对齐）
 *  - data_vocab.js：内置词库（行数、列数、等级分布、假名合法性、去重）
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBrowserScript, hasKanji, hasKana, hasReplacementChar } from './helpers.mjs';

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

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
