/* ============================================================
 *  scheduler.js · 复习调度层（零依赖，可在浏览器与 Node 中直接使用）
 *  - sm2  ：经典 SM-2 简化实现（与 v1.9/v2.0 行为完全一致，保留兼容）
 *  - fsrs ：FSRS（基于 FSRS-4.5/5 公开公式与默认权重的轻量实现）
 *  两者共用同一份 S.rec 记录结构：
 *    { due(ms), iv(天), ease, reps, wrong, fav, t(ms), last(ms),
 *      [FSRS] s(稳定性), d(难度), state(0新/1学习中/2复习/3重学), lapses, step }
 *  旧 SM-2 记录切换到 FSRS 时由 ensureFSRS() 无损推导 s / d / state，
 *  已排好的 due 不变，用户进度不丢失。
 * ============================================================ */
(function (root) {
  'use strict';

  var DAY = 86400000;

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }

  /* ------------------------------------------------------------
   *  SM-2（与 v1.9 / v2.0 的行为逐条一致）
   *  g: 0 不认识 / 1 模糊 / 2 认识 / 3 秒懂
   * ------------------------------------------------------------ */
  function freshSM2(now) {
    return { due: now, iv: 0, ease: 2.5, reps: 0, wrong: 0, fav: false, t: now, last: now };
  }

  function gradeSM2(rec, g, now) {
    if (!rec || typeof rec !== 'object') rec = freshSM2(now);
    if (!isNum(rec.t)) rec.t = now;
    if (!isNum(rec.ease)) rec.ease = 2.5;
    if (!isNum(rec.reps)) rec.reps = 0;
    if (!isNum(rec.iv)) rec.iv = 0;
    if (!isNum(rec.wrong)) rec.wrong = 0;
    if (g !== 0 && g !== 1 && g !== 2 && g !== 3) g = 2;
    rec.reps++;
    if (g === 0) {                      // 忘记
      rec.wrong++;
      rec.ease = Math.max(1.3, rec.ease - 0.22);
      rec.iv = 10 / 1440;
      rec.reps = 1;
    } else if (g === 1) {               // 模糊
      rec.ease = Math.max(1.3, rec.ease - 0.08);
      rec.iv = rec.iv < 1 ? 0.5 : Math.min(60, rec.iv * 1.25);
    } else if (g === 2) {               // 熟悉
      rec.iv = rec.iv < 1 ? 1 : Math.min(180, rec.iv * rec.ease);
    } else {                            // 秒杀
      rec.ease = Math.min(3.2, rec.ease + 0.14);
      rec.iv = rec.iv < 1 ? 3 : Math.min(365, rec.iv * rec.ease * 1.35);
    }
    rec.due = now + rec.iv * DAY;
    rec.last = now;
    return rec;
  }

  /* ------------------------------------------------------------
   *  FSRS（简化实现，默认权重来自公开的 FSRS-5 默认参数）
   *  R(t, S) = (1 + FACTOR * t / S) ^ DECAY
   *  目标保持率 0.9 时间隔 I ≈ S；保留 ease / iv / due 字段供旧 UI 使用
   * ------------------------------------------------------------ */
  var FSRS = {
    DECAY: -0.5,
    FACTOR: 19 / 81,
    REQUEST_RETENTION: 0.9,
    MAX_IVL: 36500,
    W: [
      0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046,
      1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315,
      2.9898, 0.51655, 0.6621
    ]
  };

  function fsrsInitDifficulty(rating) {
    return clamp(FSRS.W[4] - Math.exp(FSRS.W[5] * (rating - 1)) + 1, 1, 10);
  }
  function fsrsInitStability(rating) {
    return clamp(FSRS.W[rating - 1], 0.1, 100);
  }
  function fsrsRetrievability(elapsedDays, stability) {
    if (!(elapsedDays > 0)) return 1;
    return Math.pow(1 + FSRS.FACTOR * elapsedDays / Math.max(stability, 0.01), FSRS.DECAY);
  }
  function fsrsNextInterval(stability, retention) {
    var r = clamp(isNum(retention) ? retention : FSRS.REQUEST_RETENTION, 0.7, 0.99);
    var iv = (stability / FSRS.FACTOR) * (Math.pow(r, 1 / FSRS.DECAY) - 1);
    return clamp(Math.round(iv), 1, FSRS.MAX_IVL);
  }
  function fsrsNextDifficulty(d, rating) {
    var delta = -FSRS.W[6] * (rating - 3);
    var next = FSRS.W[7] * fsrsInitDifficulty(3) + (1 - FSRS.W[7]) * (d + delta);
    return clamp(next, 1, 10);
  }
  function fsrsStabilityAfterSuccess(d, s, r, rating) {
    var hardPenalty = rating === 2 ? FSRS.W[15] : 1;
    var easyBonus = rating === 4 ? FSRS.W[16] : 1;
    var growth = 1 + Math.exp(FSRS.W[8]) * (11 - d) * Math.pow(s, -FSRS.W[9]) *
      (Math.exp(FSRS.W[10] * (1 - r)) - 1) * hardPenalty * easyBonus;
    return clamp(s * growth, 0.1, FSRS.MAX_IVL);
  }
  function fsrsStabilityAfterFailure(d, s, r) {
    var next = FSRS.W[11] * Math.pow(d, -FSRS.W[12]) * (Math.pow(s + 1, FSRS.W[13]) - 1) * Math.exp(FSRS.W[14] * (1 - r));
    return clamp(next, 0.1, FSRS.MAX_IVL);
  }

  function freshFSRS(now) {
    return { due: now, iv: 0, ease: 2.5, reps: 0, wrong: 0, fav: false, t: now, last: now, s: 0, d: 0, state: 0, lapses: 0, step: 0 };
  }

  /* 兼容旧 SM-2 记录：派生 FSRS 的 s / d / state / last，不修改原 due；返回同一对象 */
  function ensureFSRS(rec, now) {
    if (!rec || typeof rec !== 'object') return freshFSRS(now);
    var migrating = !isNum(rec.s) || !(rec.s > 0);
    if (!isNum(rec.t)) rec.t = now;
    if (!isNum(rec.reps)) rec.reps = 0;
    if (!isNum(rec.wrong)) rec.wrong = 0;
    if (!isNum(rec.iv)) rec.iv = 0;
    if (!isNum(rec.lapses)) rec.lapses = 0;
    if (!isNum(rec.ease)) rec.ease = 2.5;
    if (!isNum(rec.step)) rec.step = 0;
    if (!isNum(rec.state)) rec.state = rec.reps > 0 ? 2 : 0;
    if (!isNum(rec.due)) rec.due = now + rec.iv * DAY;
    if (!isNum(rec.last)) {
      /* 旧记录没有 last：由 due - iv 反推上次复习时间，避免把首次学习时间当成间隔 */
      rec.last = (migrating && isNum(rec.due)) ? (rec.due - rec.iv * DAY) : (isNum(rec.t) ? rec.t : now);
    }
    if (migrating) {
      /* 旧 SM-2：90% 保持率下的间隔（天）≈ 稳定性，因此 iv 可直接作为初始 S */
      rec.s = clamp(Math.max(rec.iv, 0.5), 0.1, FSRS.MAX_IVL);
      /* 旧 ease 1.3–3.2 映射到难度 10–1：ease 越高越简单、D 越小 */
      rec.d = clamp(10 - (rec.ease - 1.3) * 5, 1, 10);
    }
    if (!isNum(rec.d) || !(rec.d > 0)) rec.d = fsrsInitDifficulty(3);
    return rec;
  }

  function gradeFSRS(rec, g, now) {
    if (!rec || typeof rec !== 'object') rec = freshFSRS(now);
    var prevDue = rec.due;
    var prevLast = rec.last;
    ensureFSRS(rec, now);
    if (!isNum(rec.t)) rec.t = now;
    var rating = clamp((isNum(g) ? Math.round(g) : 2) + 1, 1, 4); // 0..3 → FSRS 1..4（Again/Hard/Good/Easy）
    var intervalOf = function (s) { return clamp(fsrsNextInterval(s, FSRS.REQUEST_RETENTION), 1, FSRS.MAX_IVL); };

    rec.reps++;
    rec.last = now;

    if (rec.state === 0) {
      /* 新卡片：FSRS 的学习步骤（Again 1 分钟 / Hard 5 分钟 / Good 10 分钟 / Easy 直接毕业） */
      rec.d = fsrsInitDifficulty(rating);
      if (rating === 1) {
        rec.s = fsrsInitStability(1); rec.state = 1; rec.iv = 1 / 1440;
        rec.wrong++; rec.lapses++;
      } else if (rating === 2) {
        rec.s = fsrsInitStability(2); rec.state = 1; rec.iv = 5 / 1440;
      } else if (rating === 3) {
        rec.s = fsrsInitStability(3); rec.state = 1; rec.iv = 10 / 1440;
      } else {
        rec.s = fsrsInitStability(4); rec.state = 2; rec.iv = intervalOf(rec.s);
      }
    } else if (rec.state === 1 || rec.state === 3) {
      /* 学习中 / 重学中 */
      var relearn = rec.state === 3;
      if (rating === 1) {
        rec.state = relearn ? 3 : 1;
        rec.iv = (relearn ? 10 : 1) / 1440;
        rec.wrong++;
        rec.s = clamp(Math.min(rec.s, fsrsInitStability(1)), 0.1, FSRS.MAX_IVL);
        if (relearn) rec.lapses++;
      } else if (rating === 2) {
        rec.iv = 5 / 1440;
      } else if (rating === 3) {
        rec.state = 2;
        rec.s = clamp(Math.max(rec.s, fsrsInitStability(3)), 0.1, FSRS.MAX_IVL);
        rec.iv = intervalOf(rec.s);
      } else {
        rec.state = 2;
        rec.s = clamp(Math.max(rec.s, fsrsInitStability(4)), 0.1, FSRS.MAX_IVL);
        rec.iv = intervalOf(rec.s);
      }
    } else {
      /* 复习中：按可提取性 R 与难度 D 更新稳定性 S */
      var elapsedBase = isNum(prevLast) ? prevLast : (isNum(prevDue) ? prevDue - (isNum(rec.iv) ? rec.iv : 0) * DAY : now);
      var elapsed = Math.max(0, (now - elapsedBase) / DAY);
      var retrievability = fsrsRetrievability(elapsed, rec.s);
      rec.d = fsrsNextDifficulty(rec.d, rating);
      if (rating === 1) {
        rec.lapses++;
        rec.wrong++;
        rec.s = fsrsStabilityAfterFailure(rec.d, rec.s, retrievability);
        rec.state = 3;
        rec.iv = 10 / 1440;
      } else {
        rec.s = fsrsStabilityAfterSuccess(rec.d, rec.s, retrievability, rating);
        rec.iv = intervalOf(rec.s);
      }
    }

    rec.due = now + rec.iv * DAY;
    /* 兼容字段：让旧 UI / 导出里的 ease 仍能反映难度（越高越简单） */
    rec.ease = clamp(2.5 + (5 - rec.d) * 0.25, 1.3, 3.2);
    if (!isNum(prevDue)) rec.due = now + rec.iv * DAY;
    return rec;
  }

  /* ------------------------------------------------------------
   *  复习队列：按 due 从早到晚排序 + 每日上限 + 顺延统计（不静默截断）
   *  opts: { now, dailyLimit, doneToday }
   *  返回 { queue, dueTotal, deferred, limit, doneToday, remaining }
   * ------------------------------------------------------------ */
  function buildReviewQueue(words, recMap, opts) {
    opts = opts || {};
    var now = isNum(opts.now) ? opts.now : Date.now();
    var limit = Math.max(1, parseInt(opts.dailyLimit, 10) || 60);
    var doneToday = Math.max(0, parseInt(opts.doneToday, 10) || 0);
    var remaining = Math.max(0, limit - doneToday);
    var due = [];
    (words || []).forEach(function (w) {
      var r = recMap && recMap[w.id];
      if (r && isNum(r.due) && r.due <= now) due.push(w);
    });
    due.sort(function (a, b) {
      var d = recMap[a.id].due - recMap[b.id].due;
      if (d !== 0) return d;
      return String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0;
    });
    var queue = due.slice(0, remaining);
    return {
      queue: queue,
      dueTotal: due.length,
      deferred: Math.max(0, due.length - queue.length),
      limit: limit,
      doneToday: doneToday,
      remaining: remaining
    };
  }

  var Scheduler = {
    DAY: DAY,
    FSRS: FSRS,
    stateNames: ['新卡片', '学习中', '复习中', '重学中'],
    engines: {
      sm2: { id: 'sm2', name: 'SM-2（经典）', fresh: freshSM2, grade: gradeSM2 },
      fsrs: { id: 'fsrs', name: 'FSRS（推荐）', fresh: freshFSRS, grade: gradeFSRS, ensure: ensureFSRS }
    },
    get: function (id) { return this.engines[id] || this.engines.fsrs; },
    fresh: function (id, now) { return this.get(id).fresh(isNum(now) ? now : Date.now()); },
    grade: function (rec, g, now, id) { return this.get(id).grade(rec, g, isNum(now) ? now : Date.now()); },
    ensureFSRS: ensureFSRS,
    retrievability: fsrsRetrievability,
    nextInterval: fsrsNextInterval,
    buildReviewQueue: buildReviewQueue
  };

  root.Scheduler = Scheduler;
  if (typeof module !== 'undefined' && module.exports) module.exports = Scheduler;
})(typeof window !== 'undefined' ? window : globalThis);
