/* ============================================================
 *  exam-core.js · 考试倒计时计算（纯函数，浏览器 / Node 均可使用）
 *  - 日语 JLPT：每年 7 月 / 12 月第一个周日（官方，留空自动计算）
 *  - 其他语言（DELE / TOPIK / DELF-DALF / Goethe / ТРКИ / CILS-CELI）：
 *    未填写自定义日期时，按该考试常见考季估算「下一场预计考期」（estimated=true），
 *    保证首页倒计时始终有数字可显示；填写准确报名日期后按自定义考期计算。
 *  state: { date: 'YYYY-MM-DD', level: 'A1' }
 * ============================================================ */
(function (root) {
  'use strict';

  var DAY = 86400000;

  /* 各考试常见考季（月份 0 起算；nth=第几个、weekday=0 周日/6 周六） */
  var AUTO_SCHEDULES = {
    jlpt: { name: 'JLPT', months: [6, 11], nth: 1, weekday: 0, official: true },
    dele: { name: 'DELE', months: [3, 4, 6, 9, 10], nth: 2, weekday: 6 },
    topik: { name: 'TOPIK', months: [0, 3, 4, 6, 9, 10], nth: 2, weekday: 0 },
    delf: { name: 'DELF / DALF', months: [2, 5, 10], nth: 1, weekday: 0 },
    goethe: { name: 'Goethe / TestDaF', months: [1, 3, 5, 7, 9, 11], nth: 1, weekday: 6 },
    torfl: { name: 'ТРКИ / TORFL', months: [2, 5, 8, 11], nth: 1, weekday: 6 },
    cils: { name: 'CILS / CELI', months: [3, 5, 9, 11], nth: 1, weekday: 6 }
  };

  function dayStart(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function firstSunday(y, m) {
    var d = new Date(y, m, 1);
    return new Date(y, m, 1 + ((7 - d.getDay()) % 7));
  }

  /** 某年某月的第 nth 个星期 weekday（weekday: 0=周日 … 6=周六） */
  function nthWeekday(y, m, nth, weekday) {
    var first = new Date(y, m, 1);
    var offset = (weekday - first.getDay() + 7) % 7;
    return new Date(y, m, 1 + offset + (Math.max(1, nth) - 1) * 7);
  }

  /** 按考季规则生成 now 前后数年的预计考期（升序） */
  function scheduleDates(rule, now) {
    var y = (now ? new Date(now) : new Date()).getFullYear();
    var out = [];
    for (var yy = y - 1; yy <= y + 3; yy++) {
      for (var i = 0; i < rule.months.length; i++) {
        out.push(nthWeekday(yy, rule.months[i], rule.nth || 1, rule.weekday));
      }
    }
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  /** 当前年份前后 2 年的 JLPT 考期（7 月 / 12 月第一个周日） */
  function jlptDates(now) {
    return scheduleDates(AUTO_SCHEDULES.jlpt, now);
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
    var rule = (cfg.auto && AUTO_SCHEDULES[cfg.auto]) ? AUTO_SCHEDULES[cfg.auto] : null;
    var auto = !!rule;

    var out = {
      name: cfg.name || '考试',
      label: cfg.label || ((cfg.name || '考试') + ' 倒计时'),
      hint: cfg.hint || '',
      auto: auto,
      schedule: cfg.auto || '',
      estimated: false,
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
      var all = scheduleDates(rule, today0);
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
        out.estimated = !rule.official;             // 非 JLPT 的下一场为按常规考季估算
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
      return out;                                                  // 未配置自动考期且未填写日期：引导设置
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

  /** 按优先级从候选等级中选出第一个属于该语言等级体系的等级；都无效时回退到该语言首个等级 */
  function pickLevel(levels, candidates) {
    var cls = levels || [];
    candidates = candidates || [];
    for (var i = 0; i < candidates.length; i++) {
      if (cls.indexOf(candidates[i]) >= 0) return candidates[i];
    }
    return cls[0] || '';
  }

  var ExamCore = {
    DAY: DAY,
    AUTO_SCHEDULES: AUTO_SCHEDULES,
    dayStart: dayStart,
    firstSunday: firstSunday,
    nthWeekday: nthWeekday,
    jlptDates: jlptDates,
    scheduleDates: scheduleDates,
    parseYmd: parseYmd,
    ymd: ymd,
    pickLevel: pickLevel,
    computeExam: computeExam
  };

  root.ExamCore = ExamCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = ExamCore;
})(typeof window !== 'undefined' ? window : globalThis);
