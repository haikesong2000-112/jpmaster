/* ============================================================
 *  exam-core.js · 考试倒计时计算（纯函数，浏览器 / Node 均可使用）
 *  - 日语 JLPT：每年 7 月 / 12 月第一个周日（留空自动计算）
 *  - 其他语言（DELE / TOPIK / DELF-DALF / Goethe / ТРКИ / CILS-CELI）：
 *    由用户在设置中填写考试日期；未填写时返回 hasDate=false 供界面引导
 *  state: { date: 'YYYY-MM-DD', level: 'A1' }
 * ============================================================ */
(function (root) {
  'use strict';

  var DAY = 86400000;

  function dayStart(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function firstSunday(y, m) {
    var d = new Date(y, m, 1);
    return new Date(y, m, 1 + ((7 - d.getDay()) % 7));
  }

  /** 当前年份前后 2 年的 JLPT 考期（7 月 / 12 月第一个周日） */
  function jlptDates(now) {
    var y = (now ? new Date(now) : new Date()).getFullYear();
    var out = [];
    for (var yy = y - 2; yy <= y + 3; yy++) {
      out.push(firstSunday(yy, 6));
      out.push(firstSunday(yy, 11));
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  /** 解析 YYYY-MM-DD；无效日期返回 null */
  function parseYmd(s) {
    var m = String(s || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1970 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

  /**
   * 计算某门语言的考试倒计时信息
   * cfg: { name, label, auto: 'jlpt' | null, hint }
   * state: { date, level }
   * 返回 { name, label, hasDate, ended, custom, auto, next, prev, days, pct, dateStr, hint }
   */
  function computeExam(cfg, state, now) {
    cfg = cfg || {};
    state = state || {};
    var nowDate = now ? new Date(now) : new Date();
    var today0 = dayStart(nowDate);
    var customDate = parseYmd(state.date);
    var auto = cfg.auto === 'jlpt';

    var out = {
      name: cfg.name || '考试',
      label: cfg.label || ((cfg.name || '考试') + ' 倒计时'),
      hint: cfg.hint || '',
      auto: auto,
      hasDate: false,
      ended: false,
      custom: false,
      next: null,
      prev: null,
      days: null,
      pct: 0,
      dateStr: ''
    };

    if (auto) {
      var all = jlptDates(today0);
      if (customDate) {
        out.custom = true;
        out.next = customDate;
        if (customDate < today0) {
          out.ended = true;
          out.days = 0;
          out.prev = all.filter(function (d) { return d < customDate; }).slice(-1)[0] || all[0];
        } else {
          out.days = Math.round((customDate - today0) / DAY);
          out.prev = all.filter(function (d) { return d < today0; }).slice(-1)[0] || all[0];
        }
      } else {
        out.next = all.filter(function (d) { return d >= today0; })[0] || all[all.length - 1];
        out.prev = all.filter(function (d) { return d < today0; }).slice(-1)[0] || all[0];
        out.days = Math.max(0, Math.round((out.next - today0) / DAY));
      }
      out.hasDate = true;
    } else if (customDate) {
      out.custom = true;
      out.next = customDate;
      out.hasDate = true;
      if (customDate < today0) {
        out.ended = true;
        out.days = 0;
        out.prev = new Date(customDate.getTime() - 120 * DAY);
      } else {
        out.days = Math.max(0, Math.round((customDate - today0) / DAY));
        out.prev = new Date(customDate.getTime() - 120 * DAY);   // 非自动考期：按考前 120 天作为备考进度起点
      }
    } else {
      return out;                                                  // 未设置日期：引导用户去设置
    }

    if (out.ended) {
      out.pct = 100;
      out.days = 0;
    } else {
      var span = Math.max(1, out.next - out.prev);
      out.pct = Math.max(0, Math.min(100, Math.round((today0 - out.prev) / span * 100)));
    }
    out.dateStr = ymd(out.next);
    return out;
  }

  var ExamCore = {
    DAY: DAY,
    dayStart: dayStart,
    firstSunday: firstSunday,
    jlptDates: jlptDates,
    parseYmd: parseYmd,
    ymd: ymd,
    computeExam: computeExam
  };

  root.ExamCore = ExamCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = ExamCore;
})(typeof window !== 'undefined' ? window : globalThis);
