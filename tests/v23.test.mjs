/**
 * v2.3 功能与资源测试：
 *  - 字母表离线发音包：387 个字母 / 假名 / 谚文字母全部内置 mp3，文件名与 md5(lang|char) 对应、
 *    文件头有效；Java speakLetter/extractLetterAsset 与 JS speakLetter 接线
 *  - 权威扩展大词库：wordlists/rich/*.json 各 3,000–6,000 词、结构 / 去重 / 元数据 / 等级合法
 *  - 底部版权信息与 UI 强调色切换等视觉升级接线
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, loadCourses, readAsset, readRepo } from './helpers.mjs';

const COURSES = loadCourses().COURSES;
const COURSE_MAP = Object.fromEntries(Array.from(COURSES, (c) => [c.id, c]));
const LANG_DIR = path.join(ROOT, 'app', 'src', 'main', 'assets', 'letter_audio');
const manifest = JSON.parse(fs.readFileSync(path.join(LANG_DIR, 'manifest.json'), 'utf8'));
const md5 = (s) => crypto.createHash('md5').update(s, 'utf8').digest('hex');
const isAudio = (buf) => {
  if (!buf || buf.length < 4) return false;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;      // ID3
  if ((buf[0] & 0xff) === 0xff && (buf[1] & 0xe0) === 0xe0) return true;      // MP3
  if (buf[0] === 0x4f && buf[1] === 0x67) return true;                         // Ogg
  if (buf[0] === 0x52 && buf[1] === 0x49) return true;                         // RIFF
  return false;
};

test('字母离线发音包：每个字母表字符都有内置 mp3，点击可即时本地播放', () => {
  assert.ok(manifest.total >= 380, `内置字母发音数量应 >= 380，实际 ${manifest.total}`);
  let checked = 0;
  for (const c of Array.from(COURSES)) {
    const chars = new Set();
    for (const s of c.chart.scripts || []) {
      for (const cat of s.cats || []) {
        for (const row of cat.rows || []) {
          for (const k of row.k || []) if (k) chars.add(k);
        }
      }
    }
    const entry = manifest.languages[c.id];
    assert.ok(entry, `${c.id} 缺少字母发音清单`);
    assert.equal(entry.count, chars.size, `${c.id} 清单数量应覆盖全部字符`);
    for (const ch of chars) {
      const file = entry.chars[ch];
      assert.ok(file, `${c.id} 字符 ${JSON.stringify(ch)} 缺少内置音频`);
      assert.equal(file, md5(c.id + '|' + ch) + '.mp3', `${c.id} ${ch} 文件名应为 md5(lang|char).mp3`);
      const full = path.join(LANG_DIR, c.id, file);
      assert.ok(fs.existsSync(full), `缺少音频文件 ${c.id}/${file}`);
      const buf = fs.readFileSync(full);
      assert.ok(buf.length > 500, `${c.id} ${ch} 音频过短（${buf.length} B）`);
      assert.equal(isAudio(buf), true, `${c.id} ${ch} 不是有效音频文件`);
      checked++;
    }
  }
  assert.equal(checked, manifest.total, '清单总数应等于实际文件数');
});

test('发音接线：JS 字母点击/测验使用 speakLetter，原生优先播放内置字母音频', () => {
  const app = readAsset('app.js');
  assert.match(app, /function speakLetter\(ch\)\{/, 'app.js 应定义 speakLetter');
  assert.match(app, /BRIDGE\.speakLetter\(t, C\.ttsNet \|\| 'ja', S\.set\.rate\)/, 'speakLetter 应优先调用原生桥');
  assert.match(app, /speakLetter\(el\.dataset\.k\)/, '字母表点击应调用 speakLetter（即时播放）');
  assert.match(app, /speakLetter\(KQ\.q\.k\)/, '字母测验应调用 speakLetter');
  assert.equal(app.includes('speak(el.dataset.k)'), false, '字母表点击不应再走普通在线下载路径');

  const java = readRepo('app', 'src', 'main', 'java', 'com', 'jpmaster', 'jp', 'MainActivity.java');
  for (const token of [
    'public void speakLetter(final String text, final String lang, final double rate)',
    'private File extractLetterAsset(String text, String langCode)',
    'letter_audio/',
    'isUsableAudioFile(out)',
    'extractLetterAsset(txt, langCode)',
    'File f = extractLetterAsset(txt, langCode);      // 字母 / 假名字符直接命中内置音频',
  ]) {
    assert.ok(java.includes(token), `MainActivity 缺少字母离线发音逻辑：${token}`);
  }
});

const RICH_RULES = {
  es: { min: 5000 }, ko: { min: 3500 }, fr: { min: 5000 }, de: { min: 4500 }, ru: { min: 5000 }, it: { min: 2500 },
};
test('权威扩展大词库：6 门语言各数千词、结构完整、元数据与释义合法', () => {
  let total = 0;
  for (const id of Object.keys(RICH_RULES)) {
    const file = path.join(ROOT, 'wordlists', 'rich', `${id}.json`);
    assert.ok(fs.existsSync(file), `缺少 wordlists/rich/${id}.json`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const C = COURSE_MAP[id];
    const where = `wordlists/rich/${id}.json`;
    assert.equal(data.lang, id);
    assert.equal(data.tier, 'rich');
    assert.ok(data.count === data.rows.length && data.count >= RICH_RULES[id].min, `${where} 词量应 >= ${RICH_RULES[id].min}，实际 ${data.count}`);
    for (const meta of ['name', 'title', 'source', 'license', 'note']) {
      assert.ok(typeof data[meta] === 'string' && data[meta].trim().length > 0, `${where} 缺少元数据 ${meta}`);
    }
    const seen = new Set();
    for (const r of data.rows) {
      assert.ok(Array.isArray(r) && r.length === 5, `${where} 行应为 5 列`);
      const [w, reading, mean, pos, lv] = r;
      assert.ok(w && reading && mean && pos, `${where} 存在空字段`);
      assert.ok(w.length <= 48 && reading.length <= 60, `${where} 字段过长：${w}`);
      assert.ok(C.levels.includes(lv), `${where} 等级非法：${lv}`);
      assert.equal(/\uFFFD/.test(w + reading + mean), false, `${where} 含损坏字符`);
      assert.ok(/[\u4e00-\u9fa5]/.test(mean) || /[A-Za-z\u00C0-\u024F]/.test(mean), `${where} 释义应为中文或英文：${w} → ${mean}`);
      if (C.script === 'cyrillic') assert.match(reading, /^[\u0400-\u04FF\u0301\s-]+$/, `${where} 俄语读音非法：${w} → ${reading}`);
      if (C.script === 'hangul') assert.match(reading, /^[a-z][a-z\- ]*$/i, `${where} 韩语罗马音非法：${w} → ${reading}`);
      const key = w + '|' + reading;
      assert.equal(seen.has(key), false, `${where} 词条重复：${key}`);
      seen.add(key);
    }
    // 中英释义覆盖：韩语为中文，其余至少含英文释义
    if (id === 'ko') {
      const zh = data.rows.filter((r) => /[\u4e00-\u9fa5]/.test(r[2])).length;
      assert.ok(zh / data.rows.length > 0.9, `ko 应以中文释义为主（中文占比 ${(zh / data.rows.length * 100).toFixed(1)}%）`);
    }
    total += data.count;
  }
  assert.ok(total >= 30000, `权威扩展词库合计应 >= 30,000 词，实际 ${total}`);
});

test('词库 UI：提供「权威扩展大词库」下载入口与说明', () => {
  const app = readAsset('app.js');
  for (const fn of ['ghMirrorUrls', 'renderRichSources', 'libDownloadRich', 'speakLetter']) {
    assert.ok(new RegExp(`function\\s+${fn}\\s*\\(`).test(app), `app.js 缺少函数 ${fn}`);
  }
  for (const token of ['RICH_WORDLISTS', 'wordlists/rich/', 'richLibList', 'rich-', '权威扩展大词库', 'fastly.jsdelivr.net']) {
    assert.ok(app.includes(token), `app.js 缺少接线：${token}`);
  }
  assert.ok(RICH_RULES);
});

test('底部版权与 UI 升级：全站页脚、设置关于页版权、动态主题强调色', () => {
  const html = readAsset('ui.html');
  assert.ok(html.includes('id="appFooter"'), 'ui.html 应包含底部版权页脚');
  assert.ok(html.includes('© 2026 haikesong2000-112（语言骚舒者 / LangMaster）'), '页脚应标注版权归属');
  assert.ok(html.includes('MIT License'), '页脚应标注 MIT License');
  assert.ok(html.includes('github.com/haikesong2000-112/jpmaster'), '页脚应标注开源地址');
  const aboutCount = (html.match(/© 2026 haikesong2000-112/g) || []).length;
  assert.ok(aboutCount >= 2, '关于页也应包含版权信息');

  const app = readAsset('app.js');
  for (const token of ['const ACCENTS = {', 'ja: { acc:', 'setProperty(\'--acc\', ac.acc)', 'setProperty(\'--acc2\', ac.acc2)']) {
    assert.ok(app.includes(token), `app.js 应支持按语言切换主题强调色：${token}`);
  }
  const css = readAsset('style.css');
  for (const token of ['.app-footer{', '.app-footer .af-brand', '.quick:hover', '#tabbar button.on{', 'v2.3 视觉与交互升级', 'prefers-reduced-motion']) {
    assert.ok(css.includes(token), `style.css 缺少 UI 升级样式：${token}`);
  }
  assert.equal(css.includes('active:true'), false, 'style.css 不应残留无效属性');
});
