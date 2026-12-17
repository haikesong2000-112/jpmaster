/* ============================================================
 *  lib-core.js · 词库解析与 AI 生成校验（纯函数，零依赖）
 *  浏览器中挂载为 window.LibCore；Node 中可直接 require 做单元测试。
 *  负责：CSV / JSON / 竖线/制表符文本解析、等级识别、读音规则校验、
 *        AI 生成词条的结构校验与归一化、多语言单词 id 规则。
 * ============================================================ */
(function (root) {
  'use strict';

  var DEFAULT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1', 'A1', 'A2', 'B1', 'B2', 'C1'];

  function looksLikeHtml(s) {
    var t = String(s || '').trim();
    return /^<!doctype|^<html|^<\?xml|^<head|^<body/i.test(t) || /<\/(html|body|head)>/i.test(t);
  }
  function looksLikeErrText(s) {
    var t = String(s || '').trim();
    return /^404[:\s]|^Not Found|^Couldn't find|^Could not find|Bad Gateway|rate limit|^<!doctype|^<html/i.test(t.slice(0, 120));
  }

  /* 逐行 CSV（支持引号内逗号、双引号转义，例："principle, general rule"） */
  function csvLine(line) {
    var out = [], cur = '', inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (inQ) {
        if (ch === '"') {
          if (line.charAt(i + 1) === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { out.push(cur); cur = ''; }
        else cur += ch;
      }
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }

  var RE_W = /^(word|kanji|japanese|expression|term|vocab|単語|단어|headword|spelling|表記)$/i;
  var RE_R = /^(kana|furigana|reading|yomi|hiragana|pronunciation|phonetic|音|読み|かな|ふりがな|カナ)$/i;
  var RE_M = /^(meaning|meanings|english|translation|definition|def|gloss|chinese|意味|释义|中文|中文释义|中文意思|意思|日本語)$/i;
  var RE_P = /^(pos|partofspeech|part_of_speech|type|品詞|词性)$/i;
  var RE_L = /^(tags?|level|jlpt|grade|n[1-5]|等级|级别)$/i;

  function cleanWord(w) {
    return String(w || '').replace(/^[\s\-\*•·]+/, '').replace(/^[0-9]+[.、)\]]\s*/, '').trim();
  }

  /* 等级识别：JLPT_5 → N5、JLPT_1 → N1、N3 → N3；其他语言识别 A1 / A2 / B1 / B2 / C1（以及传入的等级表） */
  function detectLv(s, levels) {
    var t = String(s || '').toUpperCase();
    var m = t.match(/JLPT[_\s-]?([1-5])/) || t.match(/\bN\s?([1-5])\b/) || t.match(/([1-5])\s?[级級]/);
    if (m) return 'N' + m[1];
    var list = Array.isArray(levels) && levels.length ? levels : DEFAULT_LEVELS;
    for (var i = 0; i < list.length; i++) {
      var lv = String(list[i]).toUpperCase();
      if (new RegExp('(^|[^A-Z0-9])' + lv + '([^A-Z0-9]|$)').test(t)) return lv;
    }
    return '';
  }

  function normRow(out, seen, w, kana, mean, pos, lv) {
    w = cleanWord(w);
    kana = String(kana || '').replace(/^[\s\-\*•·]+/, '').trim();
    if (!w || w.length > 24) return;
    mean = String(mean || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    pos = String(pos || '').trim() || '名';
    if (!kana && !mean) return;
    var key = w + '|' + kana;
    if (seen[key]) return;
    seen[key] = 1;
    out.push([w, kana, mean, pos, String(lv || '').trim().toUpperCase()]);
  }

  /* JSON 递归抽取：认 word / kana / meaning / level 等字段名 */
  function harvest(node, out, seen, lv, depth, levels) {
    if (!node || depth > 6) return;
    if (Array.isArray(node)) {
      if (node.length && Array.isArray(node[0]) && typeof node[0][0] === 'string') {
        node.forEach(function (r) {
          if (r.length >= 2) normRow(out, seen, r[0], r[1], r[2] || '', r[3] || '', detectLv(r[4] || '', levels) || lv);
        });
        return;
      }
      node.forEach(function (x) { harvest(x, out, seen, lv, depth + 1, levels); });
      return;
    }
    if (typeof node === 'object') {
      var keys = Object.keys(node);
      var pick = function (re) { for (var i = 0; i < keys.length; i++) { if (re.test(keys[i])) return keys[i]; } return null; };
      var kw = pick(RE_W), kr = pick(RE_R), km = pick(RE_M), kp = pick(RE_P), kl = pick(RE_L);
      var str = function (k) {
        var v = node[k];
        if (typeof v === 'string') return v;
        if (typeof v === 'number') return String(v);
        if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; }).join('; ');
        if (v && typeof v === 'object') return String(v.en || v.value || v.text || '');
        return '';
      };
      if (kw && (kr || km)) {
        normRow(out, seen, str(kw), kr ? str(kr) : '', km ? str(km) : '', kp ? str(kp) : '', (kl ? detectLv(str(kl), levels) : '') || lv);
      }
      keys.forEach(function (k) {
        var v = node[k];
        if (v && typeof v === 'object') harvest(v, out, seen, lv, depth + 1, levels);
      });
    }
  }

  /* 万能解析：JSON / CSV（带表头） / 竖线文本 / 制表符文本；返回 [[w, reading, mean, pos, lv?], …] */
  function libParse(text, lv, opts) {
    opts = opts || {};
    var levels = Array.isArray(opts.levels) && opts.levels.length ? opts.levels : DEFAULT_LEVELS;
    var out = [], seen = {};
    var t = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!t || looksLikeHtml(t) || looksLikeErrText(t)) return out;
    lv = String(lv || '').trim().toUpperCase();

    /* 1) JSON：以 { 或 [ 开头就只按 JSON 解析；JSON 损坏时返回空，避免把字段碎片当 CSV 词条 */
    if (t.charAt(0) === '{' || t.charAt(0) === '[') {
      try {
        var j = JSON.parse(t);
        harvest(j, out, seen, lv, 0, levels);
      } catch (e) { /* 损坏的 JSON：按不可解析处理 */ }
      return out;
    }

    /* 2) 逐行解析 */
    var lines = t.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return out;

    /* 2a) 表头识别 */
    var idx = null;
    var first = lines[0];
    if (first.indexOf(',') > 0 || first.indexOf('|') > 0 || first.indexOf('\t') > 0) {
      var sep = first.indexOf('|') > 0 ? '|' : (first.indexOf('\t') > 0 ? '\t' : ',');
      var head = sep === ',' ? csvLine(first) : first.split(sep).map(function (x) { return x.trim(); });
      var headL = head.map(function (h) { return h.toLowerCase(); });
      var find = function (re) { for (var i = 0; i < headL.length; i++) { if (re.test(headL[i])) return i; } return -1; };
      var iw = find(RE_W), ir = find(RE_R), im = find(RE_M), ip = find(RE_P), il = find(RE_L);
      if (iw >= 0 && (ir >= 0 || im >= 0)) {
        idx = { sep: sep, w: iw, kana: ir, mean: im, pos: ip, lv: il };
        lines.shift();                       // 去掉表头行
      }
    }

    /* 2b) 逐行取字段 */
    for (var li = 0; li < lines.length; li++) {
      var line = lines[li];
      if (!line || line.charAt(0) === '#') continue;
      var p;
      if (idx) {
        p = idx.sep === ',' ? csvLine(line) : line.split(idx.sep).map(function (x) { return x.trim(); });
        var w = p[idx.w] || '';
        var kana = idx.kana >= 0 ? (p[idx.kana] || '') : '';
        var mean = idx.mean >= 0 ? (p[idx.mean] || '') : '';
        var pos = idx.pos >= 0 ? (p[idx.pos] || '') : '';
        var rowLv = idx.lv >= 0 ? (detectLv(p[idx.lv] || '', levels) || lv) : lv;
        normRow(out, seen, w, kana, mean, pos, rowLv);
        continue;
      }
      /* 无表头：按分隔符猜 */
      if (line.indexOf('|') >= 0) p = line.split('|');
      else if (line.indexOf('\t') >= 0) p = line.split('\t');
      else if (line.indexOf(',') >= 0 && line.indexOf('，') < 0) p = csvLine(line);
      else continue;
      p = p.map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
      if (p.length < 2) continue;
      if (/^[0-9]+$/.test(p[0])) continue;
      var pos2 = '', mean2 = '';
      if (p.length >= 4) { mean2 = p[2]; pos2 = p[3]; }
      else if (p.length === 3) { mean2 = p[2]; }
      else { mean2 = p.slice(2).join(' '); }
      var lvTag = p.length >= 5 ? (detectLv(p[4], levels) || lv) : lv;
      normRow(out, seen, p[0], p[1] || '', mean2, pos2, lvTag);
    }
    return out;
  }

  /* 多语言单词 id：日语沿用 v1.9/v2.0 的「表記|かな」，其他语言加语言前缀避免冲突 */
  function wordId(lang, w, kana) {
    return lang === 'ja' ? (w + '|' + kana) : (lang + ':' + w + '|' + kana);
  }

  /* 读音校验：按课程书写系统判断（日语假名 / 韩语罗马音 / 俄语西里尔字母+重音 / 拉丁字母） */
  function validReading(C, s) {
    s = String(s || '').trim();
    if (!s) return false;
    C = C || {};
    if (C.id === 'ja') return /[\u3040-\u30ff]/.test(s);                     // 日语：必须含假名
    if (C.script === 'hangul') return /^[a-z][a-z\- ]*$/i.test(s);            // 韩语：罗马音转写
    if (C.script === 'cyrillic') return /^[\u0400-\u04ff\u0301\s-]+$/.test(s); // 俄语：西里尔字母 + 可选重音符
    return /^[A-Za-z\u00C0-\u024F\u1E00-\u1EFF'’ .-]+$/.test(s);            // 拉丁语系
  }

  /* AI 生成词条的结构校验：返回 { ok, reason, row }；opts.known = 已有词表对象（按单词去重），opts.seen = 批次内已接受词表 */
  function validateGenRow(r, C, opts) {
    opts = opts || {};
    if (!Array.isArray(r) || r.length < 3) return { ok: false, reason: '列数不足' };
    var w = String(r[0] || '').trim();
    var k = String(r[1] || '').trim();
    var m = String(r[2] || '').replace(/\s+/g, ' ').trim();
    var p = String(r[3] || '').trim() || '名';
    if (!w || !k || !m) return { ok: false, reason: '字段缺失' };
    if (w.length > 24 || k.length > 24) return { ok: false, reason: '字段过长' };
    if (p.length > 16) return { ok: false, reason: '词性过长' };
    if ([w, k, m, p].some(function (x) { return x.indexOf('\uFFFD') >= 0; })) return { ok: false, reason: '含损坏字符' };
    if (!/[\u4e00-\u9fa5]/.test(m)) return { ok: false, reason: '释义必须为中文' };
    if (!validReading(C, k)) return { ok: false, reason: '读音不符合规则' };
    if (w.indexOf('|') >= 0) return { ok: false, reason: '含非法分隔符' };
    var key = w + '|' + k;
    if (opts.known && (opts.known[w] || opts.known[key])) return { ok: false, reason: '词库已存在' };
    if (opts.seen && (opts.seen[w] || opts.seen[key])) return { ok: false, reason: '批次内重复' };
    return { ok: true, reason: '', row: [w, k, m, p] };
  }

  /* 归一化：去空格、去编号、词性收口（日语沿用旧词性表，其他语言保留原词性） */
  function cleanGenRow(r, C) {
    C = C || {};
    var w = String(r[0] || '').replace(/\s+/g, ' ').trim();
    var k = String(r[1] || '').replace(/\s+/g, ' ').trim();
    var m = String(r[2] || '').replace(/\s+/g, ' ').trim();
    var p = String(r[3] || '').replace(/\s+/g, ' ').trim();
    if (C.id === 'ja') {
      var POS = /^(名|动1|动2|动3|形1|形2|副|连体|接续|惯用|感|叹|连体词|接头|接尾)$/;
      if (!POS.test(p)) p = '名';
    } else {
      p = p ? p.slice(0, 12) : '名';
    }
    return [w, k, m, p];
  }

  var LibCore = {
    DEFAULT_LEVELS: DEFAULT_LEVELS,
    looksLikeHtml: looksLikeHtml,
    looksLikeErrText: looksLikeErrText,
    csvLine: csvLine,
    cleanWord: cleanWord,
    detectLv: detectLv,
    libParse: libParse,
    wordId: wordId,
    validReading: validReading,
    validateGenRow: validateGenRow,
    cleanGenRow: cleanGenRow
  };

  root.LibCore = LibCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = LibCore;
})(typeof window !== 'undefined' ? window : globalThis);
