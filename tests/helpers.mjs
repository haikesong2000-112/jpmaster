/**
 * 测试公共工具：定位仓库根目录、读取资源文件、在隔离的 vm 上下文里加载浏览器端脚本。
 * 仅使用 Node 内置模块，不引入任何第三方依赖。
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ASSETS_DIR = path.join(ROOT, 'app', 'src', 'main', 'assets');

/** 读取 assets 目录下的前端资源（UTF-8） */
export function readAsset(name) {
  return fs.readFileSync(path.join(ASSETS_DIR, name), 'utf8');
}

/** 读取仓库内任意文件（相对仓库根目录，UTF-8） */
export function readRepo(...segments) {
  return fs.readFileSync(path.join(ROOT, ...segments), 'utf8');
}

/** 仓库内文件/目录是否存在 */
export function repoExists(...segments) {
  return fs.existsSync(path.join(ROOT, ...segments));
}

/**
 * 在沙箱里执行浏览器端脚本（脚本通过 window.XXX 暴露数据），返回该 window 对象。
 * 例：loadBrowserScript('data_grammar.js').GRAMMAR_DATA
 */
export function loadBrowserScript(name) {
  const window = {};
  const context = vm.createContext({ window, console });
  vm.runInContext(readAsset(name), context, { filename: name });
  return window;
}

/** 是否包含中日汉字 */
export function hasKanji(text) {
  return /[\u4e00-\u9fff]/.test(String(text));
}

/** 是否包含日文假名 */
export function hasKana(text) {
  return /[\u3040-\u30ff]/.test(String(text));
}

/** 是否包含替换字符（编码损坏的典型标志） */
export function hasReplacementChar(text) {
  return String(text).includes('\uFFFD');
}

/** 课程数据脚本的加载顺序（与 ui.html 保持一致） */
export const COURSE_SCRIPTS = [
  'data_kana.js', 'data_vocab.js', 'data_grammar.js',
  'data_es.js', 'data_ko.js', 'data_fr.js', 'data_de.js', 'data_ru.js', 'data_it.js',
  'data_courses.js',
];

/** ui.html 中全部前端脚本的加载顺序 */
export const APP_SCRIPTS = ['md.js', 'scheduler.js', 'lib-core.js', 'exam-core.js', 'grammar-core.js', ...COURSE_SCRIPTS, 'app.js'];

/** 在同一个沙箱里按顺序加载全部课程数据脚本，返回 window（含 COURSES 注册表） */
export function loadCourses() {
  const window = {};
  const context = vm.createContext({ window, console });
  for (const name of COURSE_SCRIPTS) {
    vm.runInContext(readAsset(name), context, { filename: name });
  }
  return window;
}
