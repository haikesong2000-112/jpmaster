/**
 * 前端资源测试：
 *  - 所有 JS 资源通过 node --check 语法检查
 *  - ui.html 引用的本地样式 / 脚本都存在，且数据脚本先于 app.js 加载
 *  - md.js 可在无 DOM 环境下加载，并能渲染基础 Markdown / LaTeX 片段
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ASSETS_DIR, APP_SCRIPTS, readAsset, loadBrowserScript } from './helpers.mjs';

const JS_ASSETS = APP_SCRIPTS;
const EXPECTED_SCRIPTS = APP_SCRIPTS;

test('JS 资源通过 node --check 语法检查', () => {
  for (const name of JS_ASSETS) {
    const file = path.join(ASSETS_DIR, name);
    assert.ok(fs.existsSync(file), `缺少资源文件 ${name}`);
    const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${name} 语法检查失败：\n${r.stderr}`);
  }
});

test('ui.html：引用的本地资源都存在，数据脚本先于 app.js 加载', () => {
  const html = readAsset('ui.html');
  assert.match(html, /<title>语言骚舒者/, '页面标题应为 语言骚舒者');

  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 14, 'ui.html 应引用 style.css 与全部脚本');
  for (const ref of refs) {
    if (/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) continue;
    assert.ok(fs.existsSync(path.join(ASSETS_DIR, ref)), `ui.html 引用了不存在的资源：${ref}`);
  }

  const order = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, EXPECTED_SCRIPTS, '脚本加载顺序应为 md.js → scheduler.js → lib-core.js → 各语言数据 → data_courses.js → app.js');
});

test('ui.html：多语言入口与关键容器齐全', () => {
  const html = readAsset('ui.html');
  for (const id of ['langChips', 'setLang', 'setLevel', 'setScheduler', 'setReviewLimit', 'jlptCard', 'jlptTitle', 'jaLibBox', 'nonJaLibHint', 'kanaScriptSeg', 'kanaCatSeg', 'kanaTitle', 'kanaQuizTitle', 'aiHeaderTitle', 'aboutVer', 'aboutLangs', 'grammarHint', 'gPracticeBtn', 'gWeakBtn', 'examSetHint']) {
    assert.ok(html.includes(`id="${id}"`), `ui.html 缺少 id="${id}" 的容器`);
  }
  assert.match(html, /id="tabKanaTxt"/, '底部导航应可动态切换字母表名称');
  assert.match(html, /id="quickKanaTxt"/, '首页快捷入口应可动态切换字母表名称');
});

test('app.js：多语言、调度器、AI 闭环、语法练习、考试倒计时与安全存储接线存在', () => {
  const app = readAsset('app.js');
  for (const fn of ['activeCourse', 'loadCourseData', 'switchCourse', 'applyCourseChrome', 'renderLangChips', 'wordId', 'buildBaseWords', 'validReading', 'aiSys', 'promptPresets', 'aiQuickList', 'wordAsks', 'rebuildGrammar', 'langLibIds', 'libPrefix', 'kanaKey', 'reviewPlan', 'gradeWord', 'weakWords', 'weakGrammar', 'validateGenRows', 'undoLastGen', 'initSecureKey', 'secureStoreKey', 'examState', 'examLevel', 'examInfo', 'renderJlpt', 'openGramPractice', 'buildPracticeQueue', 'gPracticeGrade', 'renderGramPracticeCard', 'renderOfficialSources', 'libDownloadOfficial']) {
    assert.ok(new RegExp(`function\\s+${fn}\\s*\\(`).test(app), `app.js 缺少函数 ${fn}`);
  }
  assert.match(app, /ExamCore\.computeExam\(cfg, examState\(\), new Date\(\)\)/, '考试倒计时应通过 ExamCore 计算');
  assert.match(app, /GrammarCore\.buildQuestionSet\(/, '语法练习应通过 GrammarCore 生成题目');
  assert.match(app, /const COURSES = Array\.isArray\(window\.COURSES\)/, 'app.js 应从 window.COURSES 读取课程注册表');
  assert.match(app, /S\.set\.lang/, 'app.js 应持久化当前学习语言');
  assert.match(app, /S\.langLv/, 'app.js 应记住各语言上次选择的等级');
  assert.match(app, /BRIDGE\.speakNet\(t, S\.set\.rate, C\.ttsNet/, '在线语音应传入当前语言代码');
  assert.match(app, /BRIDGE\.speak\(t, C\.tts \|\| 'ja-JP', S\.set\.rate\)/, '系统 TTS 应传入当前语言 BCP-47 标签');
  assert.match(app, /Scheduler\.grade\(r, g, now, schedulerId\(\)\)/, '评分应通过调度层 Scheduler 执行');
  assert.match(app, /Scheduler\.buildReviewQueue/, '复习队列应通过调度层按 due + 每日上限生成');
  assert.match(app, /S\.set\.reviewLimit/, '每日复习上限应可配置');
  assert.match(app, /LibCore\.libParse/, '词库解析应委托给 lib-core.js');
  assert.match(app, /LibCore\.validateGenRow/, 'AI 生成校验应委托给 lib-core.js');
  assert.match(app, /SECURE_BRIDGE\.secureGet\('ai_key'\)/, 'API Key 应优先从原生安全存储读取');
  assert.match(app, /secureStoreKey\(a\.key\)/, '保存 AI 配置时应把 Key 写入安全存储');
  assert.match(app, /setCopy\.ai = Object\.assign\(\{\}, S\.set\.ai, \{ key: '' \}\)/, '导出备份必须移除 API Key');
  assert.match(app, /function weakWords\(limit\)/, 'AI 上下文应包含易错单词');
  const scheduler = readAsset('scheduler.js');
  assert.match(scheduler, /rec\.iv = 10 \/ 1440/, 'SM-2 遗忘曲线：忘记后应重置为 10 分钟（10/1440 天）');
  assert.match(scheduler, /Math\.min\(365, rec\.iv \* rec\.ease \* 1\.35\)/, 'SM-2 遗忘曲线：秒懂最长间隔应为 365 天');
  assert.equal(app.includes('PROMPT_PRESETS'), false, '旧的日语硬编码提示词常量应已替换为 promptPresets()');
  assert.equal(app.includes('AI_QUICK'), false, '旧的日语硬编码快捷提问应已替换为 aiQuickList()');
});

test('md.js：可加载并渲染基础 Markdown / LaTeX', () => {
  const { MDRender } = loadBrowserScript('md.js');
  assert.ok(MDRender && typeof MDRender.render === 'function', 'window.MDRender.render 应存在');
  for (const fn of ['latex', 'mermaid', 'chart']) {
    assert.equal(typeof MDRender[fn], 'function', `window.MDRender.${fn} 应存在`);
  }

  const heading = MDRender.render('# 语法笔记');
  assert.match(heading, /<div class="md-h md-h1">语法笔记<\/div>/, '应渲染一级标题');

  const emphasis = MDRender.render('**重要** 与 `code`');
  assert.match(emphasis, /<b>重要<\/b>/, '应渲染粗体');
  assert.match(emphasis, /<code class="md-ic">code<\/code>/, '应渲染行内代码');

  const list = MDRender.render('- 列表项\n- 第二项');
  assert.match(list, /<ul class="md-list"><li>列表项<\/li><li>第二项<\/li><\/ul>/, '应渲染无序列表');

  const table = MDRender.render('| 句型 | 释义 |\n| --- | --- |\n| ～は～です | 是…… |');
  assert.match(table, /<table class="md-table">/, '应渲染表格');
  assert.match(table, /<td[^>]*>～は～です<\/td>/, '表格单元格内容应保留');

  const formula = MDRender.render('行内公式 $x^2$ 结束');
  assert.match(formula, /行内公式 <span class="lt">x<sup>2<\/sup><\/span> 结束/, '应渲染 LaTeX 上标并保留前后文字');

  const frac = MDRender.render('$\\frac{1}{2}$');
  assert.match(frac, /class="lt-frac"/, '应渲染 \\frac 分式');
  assert.equal(frac.includes('\\frac'), false, '已知命令不应原样露出反斜杠');
  assert.equal(frac.includes('{1}'), false, '命令花括号不应原样输出');
});
