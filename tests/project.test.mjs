/**
 * 工程一致性与仓库规范测试：
 *  - 版本号在 app/build.gradle、MainActivity.getVersion()、package.json、CHANGELOG 与发布说明之间保持一致
 *  - AndroidManifest / 固定签名密钥等关键配置存在
 *  - README、LICENSE、CONTRIBUTING、Issue/PR 模板、CI 工作流等仓库文件齐全
 *  - 仓库中不残留 Gradle 构建产物目录
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT, readRepo, repoExists } from './helpers.mjs';

const appGradle = readRepo('app', 'build.gradle');
const versionName = (appGradle.match(/versionName\s+["']([^"']+)["']/) || [])[1];
const versionCode = Number((appGradle.match(/versionCode\s+(\d+)/) || [])[1]);

test('版本号定义有效', () => {
  assert.match(versionName || '', /^\d+\.\d+$/, 'app/build.gradle 应声明 versionName，如 "1.9"');
  assert.ok(Number.isInteger(versionCode) && versionCode >= 1, 'app/build.gradle 应声明正整数 versionCode');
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
});

test('Android 工程关键配置齐全', () => {
  const manifest = readRepo('app', 'src', 'main', 'AndroidManifest.xml');
  assert.match(manifest, /android:name="\.MainActivity"/);
  assert.match(manifest, /android:exported="true"/);
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.match(manifest, /android:label="日本語マスター"/);

  assert.match(appGradle, /applicationId\s+"com\.jpmaster\.jp"/);
  assert.match(appGradle, /compileSdk\s+34/);
  assert.match(appGradle, /minSdk\s+21/);
  assert.match(appGradle, /targetSdk\s+34/);

  const keystore = fs.statSync(`${ROOT}/jpm.keystore`);
  assert.ok(keystore.size > 1000, '仓库根目录应保留固定签名 jpm.keystore（升级覆盖安装依赖它）');

  const ignore = readRepo('.gitignore');
  assert.equal(/^\s*jpm\.keystore\s*$/m.test(ignore), false, '.gitignore 不应忽略 jpm.keystore');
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
  ];
  for (const rel of required) {
    assert.ok(repoExists(...rel.split('/')), `缺少仓库文件：${rel}`);
  }
  assert.match(readRepo('LICENSE'), /^MIT License/, 'LICENSE 应为 MIT 许可证');
  assert.equal(readRepo('LICENSE').includes('haikesong2000-112'), true, 'LICENSE 应包含版权人');
});

test('工作流 YAML 基本规范', () => {
  for (const wf of ['.github/workflows/build-from-zip.yml', '.github/workflows/ci.yml']) {
    const text = readRepo(...wf.split('/'));
    assert.equal(text.includes('\t'), false, `${wf} 不应包含 Tab 字符`);
    assert.match(text, /^name:\s+\S+/m, `${wf} 应有 name`);
    assert.match(text, /^on:\s*$/m, `${wf} 应有 on 触发器`);
    assert.match(text, /runs-on:\s+ubuntu-latest/, `${wf} 应运行在 ubuntu-latest`);
    assert.match(text, /uses:\s+actions\/checkout@v4/, `${wf} 应使用 actions/checkout@v4`);
  }
  const build = readRepo('.github', 'workflows', 'build-from-zip.yml');
  assert.match(build, /assembleDebug/, 'APK 构建工作流应执行 assembleDebug');
  assert.match(build, /jpm\.keystore/, 'APK 构建工作流应复用固定签名 jpm.keystore');

  const ci = readRepo('.github', 'workflows', 'ci.yml');
  assert.match(ci, /npm test/, 'CI 工作流应运行 npm test');
});

test('仓库不残留构建产物目录', () => {
  for (const dir of ['.gradle', 'build', 'out', 'app/build', '.idea']) {
    assert.equal(repoExists(...dir.split('/')), false, `仓库中不应包含构建产物目录 ${dir}/`);
  }
});
