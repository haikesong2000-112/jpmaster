/**
 * 工程一致性、安全与仓库规范测试：
 *  - 版本号跨文件一致；README / CHANGELOG / 发布说明同步
 *  - 仓库内不保存 keystore / 密码；CI 通过 GitHub Actions Secrets 注入签名
 *  - 存在 Gradle Wrapper；仓库无构建产物与旧签名 APK 归档
 *  - 桌面自动化脚本满足安全约束（无 token.txt、无脚本自更新、watcher 默认关闭）
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readRepo, repoExists } from './helpers.mjs';

const appGradle = readRepo('app', 'build.gradle');
const versionName = (appGradle.match(/versionName\s+["']([^"']+)["']/) || [])[1];
const versionCode = Number((appGradle.match(/versionCode\s+(\d+)/) || [])[1]);

function walk(dir, out = [], base = ROOT) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.gradle', 'build', 'out'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out, base);
    else out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out;
}
const allFiles = () => walk(ROOT);

test('版本号定义有效', () => {
  assert.match(versionName || '', /^\d+\.\d+$/, 'app/build.gradle 应声明 versionName，如 "2.1"');
  assert.ok(Number.isInteger(versionCode) && versionCode >= 11, 'app/build.gradle 应声明递增的 versionCode');
});

test('版本号在各处保持一致', () => {
  const java = readRepo('app', 'src', 'main', 'java', 'com', 'jpmaster', 'jp', 'MainActivity.java');
  const m = java.match(/public String getVersion\(\)\s*\{\s*return "([^"]+)";/);
  assert.ok(m, 'MainActivity 应实现 getVersion()');
  assert.equal(m[1], versionName, 'MainActivity.getVersion() 应与 versionName 一致');

  const pkg = JSON.parse(readRepo('package.json'));
  assert.ok(pkg.version.startsWith(versionName), `package.json version（${pkg.version}）应以 ${versionName} 开头`);

  const changelog = readRepo('CHANGELOG.md');
  assert.ok(changelog.includes(`## [${versionName}]`), `CHANGELOG.md 应包含 ## [${versionName}] 小节`);

  assert.ok(repoExists('docs', `RELEASE_NOTES_v${versionName}.md`), `应存在 docs/RELEASE_NOTES_v${versionName}.md`);
  const readme = readRepo('README.md');
  assert.ok(readme.includes(`v${versionName}`), 'README.md 应标明当前版本号');
  assert.ok(readme.includes('语言骚舒者'), 'README.md 应使用新应用名「语言骚舒者」');
  assert.ok(readme.includes('西班牙语') && readme.includes('意大利语'), 'README.md 应介绍新增的 6 门语言');
  assert.ok(readme.includes('FSRS'), 'README.md 应说明 FSRS / SM-2 调度器');
});

test('Android 工程与签名配置（不落库密钥）', () => {
  const manifest = readRepo('app', 'src', 'main', 'AndroidManifest.xml');
  assert.match(manifest, /android:name="\.MainActivity"/);
  assert.match(manifest, /android:exported="true"/);
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.match(manifest, /android:label="语言骚舒者"/);

  assert.match(appGradle, /applicationId\s+"com\.jpmaster\.jp"/);
  assert.match(appGradle, /compileSdk\s+34/);
  assert.match(appGradle, /minSdk\s+21/);
  assert.match(appGradle, /targetSdk\s+34/);

  /* 签名通过环境变量或本机 keystore.properties 注入，不再读取仓库内 jpm.keystore，也没有明文密码 */
  assert.match(appGradle, /JPM_KEYSTORE_FILE/, 'app/build.gradle 应从环境变量读取签名路径');
  assert.match(appGradle, /JPM_KEYSTORE_PASSWORD/, 'app/build.gradle 应从环境变量读取 keystore 密码');
  assert.match(appGradle, /keystore\.properties/, 'app/build.gradle 应支持本机 keystore.properties');
  assert.equal(appGradle.includes('jpmPass123'), false, 'build.gradle 不应包含明文密码');
  assert.equal(appGradle.includes('jpm.keystore'), false, 'build.gradle 不应引用仓库内 keystore');

  /* 仓库内不得存在任何 keystore / 签名配置文件 / 旧归档 APK */
  const files = allFiles();
  assert.deepEqual(files.filter((f) => /\.(keystore|jks|p12|pfx)$/i.test(f)), [], '仓库中不应包含 keystore / jks 文件');
  assert.deepEqual(files.filter((f) => f === 'jpm.keystore' || f.endsWith('keystore.properties')), [], '仓库中不应包含 jpm.keystore 或 keystore.properties');
  assert.deepEqual(files.filter((f) => /\.apk$/i.test(f)), [], '仓库中不应归档 APK 文件（通过 Release apk-latest 分发）');

  /* 文本文件中不得残留旧密码 / 旧签名密钥指纹 */
  const forbidden = ['jpmPass123', '80DB956ADA2147F250DD617530CB7F4A4DF4053FE272EB20059C41843933BB18', 'AC178A3EDAA3C168A8E4AF9138DB695EFDA7C02949EED8250AEE2704C87C3DA5'];
  for (const rel of files) {
    if (rel.startsWith('tests/')) continue;      // 测试文件自身包含用于断言的禁止字符串
    if (!/\.(md|txt|js|mjs|json|yml|yaml|gradle|properties|java|xml|ps1|cmd)$/i.test(rel)) continue;
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const word of forbidden) {
      assert.equal(text.includes(word), false, `${rel} 不应包含已废弃的密码 / 旧签名 APK 指纹：${word}`);
    }
  }

  const ignore = readRepo('.gitignore');
  assert.match(ignore, /keystore\.properties/, '.gitignore 应忽略 keystore.properties');
  assert.match(ignore, /\*\.keystore/, '.gitignore 应忽略 *.keystore');
});

test('Gradle Wrapper 齐全', () => {
  for (const rel of ['gradlew', 'gradlew.bat', 'gradle/wrapper/gradle-wrapper.jar', 'gradle/wrapper/gradle-wrapper.properties']) {
    assert.ok(repoExists(...rel.split('/')), `缺少 Gradle Wrapper 文件：${rel}`);
  }
  const props = readRepo('gradle', 'wrapper', 'gradle-wrapper.properties');
  assert.match(props, /gradle-8\.5-(bin|all)\.zip/, 'Wrapper 应指向 Gradle 8.5 发行版');
  assert.match(readRepo('gradlew'), /GradleWrapperMain|gradlew/, 'gradlew 应为 Gradle Wrapper 启动脚本');
  const attrs = readRepo('.gitattributes');
  assert.match(attrs, /gradlew text eol=lf/, '.gitattributes 应保持 gradlew 为 LF');
  assert.match(attrs, /\*\.cmd text eol=crlf/, '.gitattributes 应保持 .cmd 为 CRLF');
});

test('仓库文档与协作模板齐全', () => {
  const required = [
    'README.md',
    'LICENSE',
    'CONTRIBUTING.md',
    'CODE_OF_CONDUCT.md',
    'CHANGELOG.md',
    '.gitignore',
    '.gitattributes',
    '.editorconfig',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/workflows/build-from-zip.yml',
    '.github/workflows/ci.yml',
    'app/src/main/assets/scheduler.js',
    'app/src/main/assets/lib-core.js',
    'app/src/main/assets/exam-core.js',
    'app/src/main/assets/grammar-core.js',
    'wordlists/es.json',
    'wordlists/ko.json',
    'wordlists/fr.json',
    'wordlists/de.json',
    'wordlists/ru.json',
    'wordlists/it.json',
    'wordlists/rich/es.json',
    'wordlists/rich/ko.json',
    'wordlists/rich/fr.json',
    'wordlists/rich/de.json',
    'wordlists/rich/ru.json',
    'wordlists/rich/it.json',
    'app/src/main/assets/letter_audio/manifest.json',
    'app/src/main/assets/data_es.js',
    'app/src/main/assets/data_ko.js',
    'app/src/main/assets/data_fr.js',
    'app/src/main/assets/data_de.js',
    'app/src/main/assets/data_ru.js',
    'app/src/main/assets/data_it.js',
    'app/src/main/assets/data_courses.js',
    `docs/RELEASE_NOTES_v${versionName}.md`,
    'desktop/README.md',
    'desktop/scripts-auto.mjs',
    'desktop/auto-release.ps1',
    'desktop/auto-update.ps1',
    'desktop/read-token.ps1',
    'desktop/set-token.ps1',
    'desktop/一键发布.cmd',
    'desktop/一键更新.cmd',
    'desktop/保存令牌.cmd',
  ];
  for (const rel of required) {
    assert.ok(repoExists(...rel.split('/')), `缺少仓库文件：${rel}`);
  }
  assert.equal(repoExists('desktop', '监听自动发布.cmd'), false, '常驻监听快捷入口应已移除');
  assert.match(readRepo('LICENSE'), /^MIT License/, 'LICENSE 应为 MIT 许可证');
  assert.equal(readRepo('LICENSE').includes('haikesong2000-112'), true, 'LICENSE 应包含版权人');
});

test('工作流：Secrets 注入签名、Wrapper 构建、无明文密钥', () => {
  for (const wf of ['.github/workflows/build-from-zip.yml', '.github/workflows/ci.yml']) {
    const text = readRepo(...wf.split('/'));
    assert.equal(text.includes('\t'), false, `${wf} 不应包含 Tab 字符`);
    assert.match(text, /^name:\s+\S+/m, `${wf} 应有 name`);
    assert.match(text, /^on:\s*$/m, `${wf} 应有 on 触发器`);
    assert.match(text, /runs-on:\s+ubuntu-latest/, `${wf} 应运行在 ubuntu-latest`);
    assert.match(text, /uses:\s+actions\/checkout@v4/, `${wf} 应使用 actions/checkout@v4`);
  }
  const build = readRepo('.github/workflows/build-from-zip.yml');
  for (const secret of ['ANDROID_KEYSTORE_BASE64', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD']) {
    assert.ok(build.includes(`secrets.${secret}`), `APK 构建工作流应从 secrets.${secret} 读取签名`);
  }
  assert.match(build, /JPM_KEYSTORE_FILE/, '工作流应通过 JPM_KEYSTORE_FILE 注入签名路径');
  assert.match(build, /\.\/gradlew --no-daemon assembleDebug/, 'APK 构建工作流应使用 Gradle Wrapper 构建');
  assert.equal(/keytool -genkeypair/.test(build), false, '工作流不应再自动生成 keystore');
  assert.equal(build.includes('jpmPass123'), false, '工作流不应包含明文密码');
  assert.equal(build.includes('jpm.keystore'), false, '工作流不应引用仓库内 keystore');

  const ci = readRepo('.github/workflows/ci.yml');
  assert.match(ci, /npm test/, 'CI 工作流应运行 npm test');
});

test('仓库不残留构建产物目录', () => {
  for (const dir of ['.gradle', 'build', 'out', 'app/build', '.idea']) {
    assert.equal(repoExists(...dir.split('/')), false, `仓库中不应包含构建产物目录 ${dir}/`);
  }
});

test('桌面自动化脚本：满足安全约束', () => {
  const mjs = readRepo('desktop', 'scripts-auto.mjs');
  for (const token of ['release', 'update', 'Build Debug APK', 'apk-latest', 'jpmaster-debug.apk', '--allow-watch', 'Windows 凭据管理器', 'read-token.ps1']) {
    assert.ok(mjs.includes(token), `desktop/scripts-auto.mjs 应包含 ${token}`);
  }
  assert.equal(mjs.includes('selfUpdateScripts'), false, '不应存在脚本自更新实现');
  assert.equal(mjs.includes('renameSync'), false, '不应在运行时覆盖 tools 目录下的脚本文件');
  assert.equal(/token\.txt/.test(mjs), false, '脚本不应读取 token.txt');
  assert.match(mjs, /if \(!opts\.allowWatch\)/, 'watch 模式必须显式传入 --allow-watch');

  const rel = readRepo('desktop', 'auto-release.ps1');
  assert.match(rel, /scripts-auto\.mjs/, 'auto-release.ps1 应调用 scripts-auto.mjs');
  assert.match(rel, /Read-Host/, 'auto-release.ps1 上传前应二次确认');
  assert.equal(/-Watch/.test(rel), false, 'auto-release.ps1 不应提供默认监听的 -Watch 开关');
  const upd = readRepo('desktop', 'auto-update.ps1');
  assert.match(upd, /scripts-auto\.mjs/, 'auto-update.ps1 应调用 scripts-auto.mjs');

  assert.match(readRepo('desktop', 'read-token.ps1'), /CredReadW/, 'read-token.ps1 应读取 Windows 凭据管理器');
  assert.match(readRepo('desktop', 'set-token.ps1'), /CredWriteW/, 'set-token.ps1 应写入 Windows 凭据管理器');
  assert.match(readRepo('desktop', 'set-token.ps1'), /AsSecureString/, 'set-token.ps1 应隐藏令牌输入');

  for (const cmd of ['一键发布.cmd', '一键更新.cmd', '保存令牌.cmd']) {
    const text = readRepo('desktop', cmd);
    assert.match(text, /chcp 65001/, `${cmd} 应设置 UTF-8 代码页`);
    assert.match(text, /powershell/i, `${cmd} 应调用 PowerShell 脚本`);
  }
});
