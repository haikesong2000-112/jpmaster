/* ============================================================
 *  grammar-core.js · 语法练习题生成（纯函数，浏览器 / Node 均可使用）
 *  题型：
 *    meaning  看句型选中文释义
 *    pattern  看释义选句型
 *    conn     看句型选「接续 / 结构·用法」
 *    note     用法辨析（选正确的说明 / 易错点）
 *    example  例句辨析（选该语法对应的例句）
 *  buildQuestionSet(grammar, recMap, { level, count, mode:'mixed'|'weak', rnd })
 *  - 选项去重并从同等级优先抽取，不足 4 个时用其他等级补足
 *  - weak 模式按 wrong 次数降序、未掌握优先排列，用于「易错特训」
 * ============================================================ */
(function (root) {
  'use strict';

  var TYPES = ['meaning', 'conn', 'example', 'pattern', 'note'];

  function shuffleWith(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor((typeof rnd === 'function' ? rnd() : Math.random()) * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function fieldOf(x, type) {
    switch (type) {
      case 'meaning': return x.mean || '';
      case 'pattern': return x.g || '';
      case 'conn': return x.conn || '';
      case 'note': return x.note || '';
      case 'example': return (x.ex && x.ex[0] && x.ex[0][0]) || '';
      default: return '';
    }
  }

  function idOf(x) { return x && (x.id || ((x.lv || '') + '|' + (x.g || ''))); }

  function buildOptions(item, all, type, rnd) {
    var correct = fieldOf(item, type);
    var used = {};
    used[correct] = 1;
    var opts = [correct];
    var itemId = idOf(item);
    var same = shuffleWith((all || []).filter(function (x) { return idOf(x) !== itemId && x.lv === item.lv; }), rnd);
    var other = shuffleWith((all || []).filter(function (x) { return idOf(x) !== itemId && x.lv !== item.lv; }), rnd);
    var pool = same.concat(other);
    for (var i = 0; i < pool.length && opts.length < 4; i++) {
      var v = fieldOf(pool[i], type);
      if (!v || used[v]) continue;
      used[v] = 1;
      opts.push(v);
    }
    return shuffleWith(opts, rnd);
  }

  function buildQuestion(item, all, type, rnd, connLabel) {
    connLabel = connLabel || '接续';
    type = TYPES.indexOf(type) >= 0 ? type : 'meaning';
    var correct = fieldOf(item, type);
    var options = buildOptions(item, all, type, rnd);
    var q = {
      gid: idOf(item),
      lv: item.lv,
      type: type,
      typeName: '',
      kicker: '',
      g: item.g,
      mean: item.mean,
      correct: correct,
      options: options,
      answer: correct,
      explain: item.g + '：' + item.mean + (item.note ? '（' + item.note + '）' : '')
    };
    if (type === 'meaning') {
      q.typeName = '释义选择';
      q.kicker = '选出「' + item.g + '」的正确中文释义';
    } else if (type === 'pattern') {
      q.typeName = '句型选择';
      q.kicker = '「' + item.mean + '」对应的语法句型是？';
    } else if (type === 'conn') {
      q.typeName = '结构 / 用法';
      q.kicker = '选出「' + item.g + '」的' + connLabel + '形式';
    } else if (type === 'note') {
      q.typeName = '用法辨析';
      q.kicker = '关于语法「' + item.g + '」，下列说法正确的是？';
    } else {
      q.typeName = '例句辨析';
      q.kicker = '「' + item.g + '」（' + item.mean + '）对应的例句是？';
    }
    return q;
  }

  /**
   * 生成一轮语法练习题
   * opts: { level: 'ALL'|'A1'..., count: 10, mode: 'mixed'|'weak', rnd: fn, types: [] }
   */
  function buildQuestionSet(grammar, recMap, opts) {
    opts = opts || {};
    var rnd = typeof opts.rnd === 'function' ? opts.rnd : Math.random;
    var all = Array.isArray(grammar) ? grammar : [];
    var level = opts.level && opts.level !== 'ALL' ? opts.level : 'ALL';
    var pool = all.filter(function (x) { return level === 'ALL' || x.lv === level; });
    if (!pool.length) pool = all.slice();
    if (!pool.length) return [];

    var count = Math.max(1, Math.min(parseInt(opts.count, 10) || 10, pool.length));
    var weak = opts.mode === 'weak';
    var ordered = pool.slice();
    if (weak) {
      ordered.sort(function (a, b) {
        var ra = (recMap && (recMap[idOf(a)] || recMap[a.id])) || {}, rb = (recMap && (recMap[idOf(b)] || recMap[b.id])) || {};
        var wa = ra.wrong || 0, wb = rb.wrong || 0;
        if (wb !== wa) return wb - wa;
        var ma = (ra.state === 2 ? 2 : 0) + (ra.seen ? 1 : 0);
        var mb = (rb.state === 2 ? 2 : 0) + (rb.seen ? 1 : 0);
        return ma - mb;
      });
    } else {
      ordered = shuffleWith(ordered, rnd);
    }
    var picked = ordered.slice(0, count);
    var types = Array.isArray(opts.types) && opts.types.length ? opts.types : TYPES;
    var qs = [];
    for (var i = 0; i < picked.length; i++) {
      var item = picked[i];
      var type = types[i % types.length];
      var q = buildQuestion(item, all, type, rnd, opts.connLabel);
      q.mode = weak ? 'weak' : 'mixed';
      qs.push(q);
    }
    return qs;
  }

  var GrammarCore = {
    TYPES: TYPES,
    fieldOf: fieldOf,
    buildOptions: buildOptions,
    buildQuestion: buildQuestion,
    buildQuestionSet: buildQuestionSet
  };

  root.GrammarCore = GrammarCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = GrammarCore;
})(typeof window !== 'undefined' ? window : globalThis);
