#!/usr/bin/env node
/**
 * scripts-auto.mjs · 语言骚舒者桌面自动化核心（零第三方依赖，Node 20+）
 *
 * 模式：
 *   release  比较本地 source\ 与 GitHub 仓库工程文件 → 有变化则提交到仓库 → 等待 GitHub Actions
 *            「Build Debug APK」构建完成 → 下载 Release apk-latest 的 APK 到本地 apk\
 *   update   自动更新：同步仓库工程源码到 source\，下载最新 Release APK 到 apk\
 *            （出于供应链安全考虑，本脚本不会自动覆盖 tools\ 下的任何脚本文件）
 *   watch    仅用于显式诊断：必须同时传入 --allow-watch；默认关闭，不建议常驻运行
 *
 * 通用参数：
 *   --workspace <目录>     应用工作目录（含 source\ apk\ tools\），默认取脚本上级目录
 *   --repo <owner/name>    默认 haikesong2000-112/jpmaster
 *   --branch <分支>        默认 main
 *   --dry-run              只打印将要执行的操作，不写文件、不调用写接口
 *   --allow-watch          watch 模式必须显式传入（默认关闭常驻监听）
 *   --token-file <路径>    仅用于测试 / 临时令牌文件（不推荐长期使用）
 *
 * 令牌读取顺序（不会打印令牌）：
 *   1) 环境变量 GITHUB_TOKEN / GH_TOKEN
 *   2) Windows 凭据管理器（通用凭据，目标名 LangMaster:GitHubToken；由 tools\set-token.ps1 写入）
 *
 * 仅使用 Node 内置模块（fs / path / os / crypto / https / child_process）。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import https from 'node:https';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const TOOLS_DIR = path.dirname(SCRIPT_FILE);
const API_HOST = 'api.github.com';
const APP_NAME = '语言骚舒者';
const ROOT_PROJECT_FILES = new Set(['build.gradle', 'settings.gradle', 'gradle.properties']);
const DESKTOP_PREFIX = 'desktop/';
const CRED_TARGET = 'LangMaster:GitHubToken';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => console.log(`[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] ${msg}`);

function parseArgs(argv) {
  const mode = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'release';
  const opts = {
    mode,
    workspace: '',
    repo: 'haikesong2000-112/jpmaster',
    branch: 'main',
    tokenFile: '',
    dryRun: false,
    allowWatch: false,
    timeoutSec: 900,
    intervalSec: 15,
    maxChecks: 0,
  };
  for (let i = mode === argv[0] && argv[0] && !argv[0].startsWith('-') ? 1 : 0; i < argv.length; i++) {
    const a = argv[i];
    const take = () => {
      const v = argv[++i];
      if (v === undefined) { console.error(`参数 ${a} 缺少取值`); process.exit(1); }
      return v;
    };
    switch (a) {
      case '--workspace': opts.workspace = take(); break;
      case '--repo': opts.repo = take(); break;
      case '--branch': opts.branch = take(); break;
      case '--token-file': opts.tokenFile = take(); break;
      case '--dry-run': opts.dryRun = true; break;
      case '--allow-watch': opts.allowWatch = true; break;
      case '--no-self-update': break; // 兼容旧参数：脚本已不再自更新
      case '--timeout': opts.timeoutSec = Number(take()) || 900; break;
      case '--interval': opts.intervalSec = Math.max(2, Number(take()) || 15); break;
      case '--max-checks': opts.maxChecks = Number(take()) || 0; break;
      case '-h': case '--help': printHelp(); process.exit(0); break;
      default: console.error(`未知参数：${a}`); printHelp(); process.exit(1);
    }
  }
  if (!opts.workspace) {
    const parent = path.dirname(TOOLS_DIR);
    opts.workspace = fs.existsSync(path.join(parent, 'source')) ? parent : path.join(os.homedir(), 'Desktop', APP_NAME);
  }
  opts.workspace = path.resolve(opts.workspace);
  return opts;
}

function printHelp() {
  console.log('用法：node scripts-auto.mjs <release|update> [--workspace 目录] [--repo owner/name] [--branch main]');
  console.log('                               [--dry-run] [--timeout 900]');
  console.log('      node scripts-auto.mjs watch --allow-watch [--interval 15]   （默认关闭，不推荐常驻）');
  console.log('令牌：请设置环境变量 GITHUB_TOKEN，或运行 tools\\set-token.ps1 将令牌写入 Windows 凭据管理器。');
}

/* ------------------------------ 基础工具 ------------------------------ */
function gitBlobSha(buf) {
  return crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
}
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}
/* 令牌只从环境变量 / Windows 凭据管理器（或显式测试用 --token-file）读取，不再读取明文令牌文件 */
function readCredentialManagerToken() {
  const helper = path.join(TOOLS_DIR, 'read-token.ps1');
  if (!fs.existsSync(helper)) return '';
  try {
    const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', helper, '-Target', CRED_TARGET], {
      encoding: 'utf8',
      timeout: 15000,
      windowsHide: true,
    });
    if (r.status === 0 && r.stdout && r.stdout.trim()) return r.stdout.trim();
  } catch { /* 忽略，走后续提示 */ }
  return '';
}

function findToken(opts) {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim()) return { value: process.env.GITHUB_TOKEN.trim(), from: 'env:GITHUB_TOKEN' };
  if (process.env.GH_TOKEN && process.env.GH_TOKEN.trim()) return { value: process.env.GH_TOKEN.trim(), from: 'env:GH_TOKEN' };
  const cred = readCredentialManagerToken();
  if (cred) return { value: cred, from: `Windows 凭据管理器（${CRED_TARGET}）` };
  if (opts.tokenFile) {
    try {
      if (fs.existsSync(opts.tokenFile)) {
        const v = fs.readFileSync(opts.tokenFile, 'utf8').trim();
        if (v) return { value: v, from: `临时令牌文件 ${opts.tokenFile}` };
      }
    } catch { /* 忽略 */ }
  }
  return null;
}

function httpsRequest(method, urlStr, headers, bodyBuf) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr.startsWith('http') ? urlStr : `https://${API_HOST}${urlStr}`);
    const finalHeaders = { ...headers, Host: u.hostname, ...(bodyBuf ? { 'Content-Length': bodyBuf.length } : {}) };
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method,
        headers: finalHeaders,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      }
    );
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

function createApi(token) {
  const baseHeaders = {
    Authorization: 'Bearer ' + token,
    'User-Agent': 'LangMaster-desktop-auto',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  async function api(method, urlPath, body, { allow404 = false, binary = false, rawAccept = '' } = {}) {
    const headers = { ...baseHeaders };
    if (rawAccept) headers.Accept = rawAccept;
    const bodyBuf = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    if (bodyBuf) headers['Content-Type'] = 'application/json';
    for (let attempt = 1; attempt <= 4; attempt++) {
      let res;
      try {
        res = await httpsRequest(method, urlPath, headers, bodyBuf);
        // 跟随重定向（Release 资产下载会 302 到 objects.githubusercontent.com 临时地址，不带令牌）
        let hops = 0;
        while ([301, 302, 303, 307, 308].includes(res.status) && res.headers.location && hops < 5) {
          hops++;
          const nextUrl = new URL(res.headers.location, `https://${API_HOST}`).toString();
          res = await httpsRequest('GET', nextUrl, { 'User-Agent': 'LangMaster-desktop-auto', Accept: '*/*' }, null);
        }
      } catch (e) {
        if (attempt === 4) throw new Error(`${method} ${urlPath} 网络错误：${e.message}`);
        await sleep(1500 * attempt);
        continue;
      }
      const text = res.body.toString('utf8');
      if (res.status >= 200 && res.status < 300) {
        if (binary) return res.body;
        return text ? JSON.parse(text) : null;
      }
      if (res.status === 404 && allow404) return null;
      if ((res.status === 403 || res.status === 429 || res.status >= 500) && attempt < 4) {
        let msg = '';
        try { msg = JSON.parse(text).message || ''; } catch { msg = text; }
        if (/rate limit/i.test(msg) && attempt >= 2) throw new Error(`${method} ${urlPath} → HTTP ${res.status}：${msg}`);
        await sleep(1500 * attempt);
        continue;
      }
      let msg = text;
      try { msg = JSON.parse(text).message || text; } catch { /* 保留原文 */ }
      const err = new Error(`${method} ${urlPath} → HTTP ${res.status}：${msg}`);
      err.status = res.status;
      throw err;
    }
    throw new Error(`${method} ${urlPath} 重试耗尽`);
  }
  return { api };
}

/* ------------------------------ 版本与本地文件 ------------------------------ */
function readAppVersion(workspace) {
  const gradlePath = path.join(workspace, 'source', 'app', 'build.gradle');
  const text = fs.existsSync(gradlePath) ? fs.readFileSync(gradlePath, 'utf8') : '';
  const name = (text.match(/versionName\s+["']([^"']+)["']/) || [])[1] || '0.0';
  const code = Number((text.match(/versionCode\s+(\d+)/) || [])[1] || 0);
  return { versionName: name, versionCode: code };
}

function isProjectPath(rel) {
  rel = rel.replace(/\\/g, '/');
  if (ROOT_PROJECT_FILES.has(rel)) return true;
  if (!rel.startsWith('app/')) return false;
  if (/(^|\/)(build|\.gradle|out|\.idea|\.git)(\/|$)/.test(rel)) return false;
  if (/\.(iml|apk|log|keystore|jks|p12|pfx|properties)$/i.test(rel) && !/\/gradle\.properties$/i.test(rel)) {
    // 签名配置 / 本机配置（keystore.properties、local.properties 等）一律不同步、不上传
    if (/(^|\/)(keystore|local)\.properties$/i.test(rel) || /\.(keystore|jks|p12|pfx)$/i.test(rel)) return false;
  }
  if (/(^|\/)keystore\.properties$/i.test(rel) || /\.(keystore|jks)$/i.test(rel)) return false;
  if (rel.endsWith('local.properties')) return false;
  return true;
}

function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (ent.isDirectory()) {
      if (['.gradle', 'build', 'out', '.idea', '.git'].includes(ent.name)) continue;
      walkFiles(full, base, out);
    } else if (ent.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

/** 扫描本地 source\ 里的工程文件，返回 Map<relPath, { buf, sha, mode }> */
function localProjectFiles(workspace) {
  const srcDir = path.join(workspace, 'source');
  const map = new Map();
  for (const rel of walkFiles(srcDir)) {
    if (!isProjectPath(rel)) continue;
    const buf = fs.readFileSync(path.join(srcDir, rel));
    map.set(rel, { buf, sha: gitBlobSha(buf), mode: '100644' });
  }
  return map;
}

function localProjectSnapshot(workspace) {
  return [...localProjectFiles(workspace).entries()].map(([k, v]) => `${k}:${v.sha}`).sort().join('\n');
}

/* ------------------------------ 远端数据 ------------------------------ */
async function getBranchHead(api, repo, branch) {
  const ref = await api('GET', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch).replace(/%2F/g, '/')}`);
  const sha = ref.object.sha;
  const commit = await api('GET', `/repos/${repo}/git/commits/${sha}`);
  return { sha, treeSha: commit.tree.sha };
}

async function getRemoteTree(api, repo, ref) {
  const tree = await api('GET', `/repos/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`);
  if (tree.truncated) throw new Error('仓库文件树过大被截断，无法完整同步');
  return new Map(tree.tree.filter((t) => t.type === 'blob').map((t) => [t.path, t]));
}

async function downloadBlob(api, repo, sha) {
  const blob = await api('GET', `/repos/${repo}/git/blobs/${sha}`);
  return Buffer.from(blob.content.replace(/\n/g, ''), blob.encoding === 'base64' ? 'base64' : 'utf8');
}

async function fetchLatestReleaseApk(api, repo) {
  const rel = await api('GET', `/repos/${repo}/releases/tags/apk-latest`, null, { allow404: true });
  if (!rel) throw new Error('未找到 Release：apk-latest（请确认仓库已运行过 Build Debug APK 工作流）');
  const asset = (rel.assets || []).find((a) => a.name === 'jpmaster-debug.apk');
  if (!asset) throw new Error('Release apk-latest 中没有 jpmaster-debug.apk 资产');
  const buf = await api('GET', `/repos/${repo}/releases/assets/${asset.id}`, null, { binary: true, rawAccept: 'application/octet-stream' });
  if (!buf || buf.length < 50 * 1024) throw new Error(`下载的 APK 大小异常：${buf ? buf.length : 0} 字节`);
  return { buf, asset };
}

function saveApkToWorkspace(workspace, buf, version, sourceNote) {
  const apkDir = path.join(workspace, 'apk');
  fs.mkdirSync(apkDir, { recursive: true });
  const file = `jpmaster-debug-v${version.versionName}.apk`;
  const target = path.join(apkDir, file);
  // 清理旧版本归档，只保留最新
  for (const name of fs.readdirSync(apkDir)) {
    if (/^jpmaster-debug-v.+\.apk$/i.test(name) && name !== file) {
      try { fs.unlinkSync(path.join(apkDir, name)); } catch { /* 忽略占用 */ }
    }
  }
  fs.writeFileSync(target, buf);
  const info = {
    app: APP_NAME,
    versionName: version.versionName,
    versionCode: version.versionCode,
    file,
    size: buf.length,
    sha256: sha256(buf),
    source: sourceNote,
    savedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(apkDir, 'latest.json'), JSON.stringify(info, null, 2) + '\n', 'utf8');
  return { target, info };
}

/* ------------------------------ 脚本更新检查（只提示，不自动覆盖） ------------------------------ */
/* 出于供应链安全：本脚本不会下载或覆盖 tools\ 下的任何脚本文件；
   如仓库 desktop/ 有更新，只打印提示，由用户自行审查后手动更新。 */
async function checkScriptUpdates(api, repo, opts) {
  try {
    const tree = await getRemoteTree(api, repo, opts.branch);
    const entries = [...tree.values()].filter((t) => t.path.startsWith(DESKTOP_PREFIX));
    const changed = [];
    for (const ent of entries) {
      const name = ent.path.slice(DESKTOP_PREFIX.length);
      if (!name || name.includes('..') || name.includes('/')) continue;
      const target = path.join(TOOLS_DIR, name);
      const curSha = fs.existsSync(target) ? gitBlobSha(fs.readFileSync(target)) : '';
      if (curSha !== ent.sha) changed.push(name);
    }
    if (changed.length) {
      log(`提示：仓库 desktop/ 中的脚本与本机不同（${changed.join('、')}）。出于安全考虑不会自动覆盖，请自行审查仓库文件后手动更新。`);
    }
    return changed;
  } catch (e) {
    log(`脚本更新检查跳过：${e.message}`);
    return [];
  }
}

/* ------------------------------ release：上传并等待构建 ------------------------------ */
async function cmdRelease(api, opts) {
  const workspace = opts.workspace;
  const sourceDir = path.join(workspace, 'source');
  if (!fs.existsSync(sourceDir)) throw new Error(`未找到源码目录：${sourceDir}`);
  await checkScriptUpdates(api, opts.repo, opts);

  const version = readAppVersion(workspace);
  const local = localProjectFiles(workspace);
  const head = await getBranchHead(api, opts.repo, opts.branch);
  const remote = await getRemoteTree(api, opts.repo, head.sha);

  const writes = [];
  for (const [rel, info] of local) {
    const r = remote.get(rel);
    if (!r || r.sha !== info.sha) writes.push({ rel, local: info, remoteSha: r ? r.sha : null });
  }
  const deletes = [];
  for (const [rel] of remote) {
    if (isProjectPath(rel) && !local.has(rel)) deletes.push(rel);
  }
  writes.sort((a, b) => a.rel.localeCompare(b.rel));
  deletes.sort();

  log(`${APP_NAME} v${version.versionName}（versionCode ${version.versionCode}）· 本地工程文件 ${local.size} 个`);
  if (!writes.length && !deletes.length) {
    log('本地源码与 GitHub 仓库完全一致，无需上传。');
    await downloadAndSaveLatest(api, opts, version, 'release (源码无变化)');
    return 0;
  }
  log(`检测到更新：写入/覆盖 ${writes.length} 个文件，删除 ${deletes.length} 个文件`);
  for (const w of writes) log(`  ${w.remoteSha ? '更新' : '新增'} ${w.rel} (${w.local.buf.length} B)`);
  for (const d of deletes) log(`  删除 ${d}`);

  if (opts.dryRun) {
    log('演练模式（--dry-run）：未提交、未触发构建。');
    return 0;
  }

  /* 1) 创建 blobs + tree + commit */
  const treeEntries = [];
  for (const w of writes) {
    const blob = await api('POST', `/repos/${opts.repo}/git/blobs`, { content: w.local.buf.toString('base64'), encoding: 'base64' });
    treeEntries.push({ path: w.rel, mode: '100644', type: 'blob', sha: blob.sha });
  }
  for (const d of deletes) treeEntries.push({ path: d, mode: '100644', type: 'blob', sha: null });
  const tree = await api('POST', `/repos/${opts.repo}/git/trees`, { base_tree: head.treeSha, tree: treeEntries });
  const changedList = writes.map((w) => w.rel).concat(deletes.map((d) => d + '（删除）'));
  const message = [
    `chore(release): 自动发布 v${version.versionName}`,
    '',
    `由桌面自动发布脚本上传（${writes.length} 个文件更新 / ${deletes.length} 个文件删除）。`,
    '',
    ...changedList.slice(0, 40).map((x) => `- ${x}`),
    changedList.length > 40 ? `- …等共 ${changedList.length} 项` : '',
  ].filter((l, i) => l !== '' || i === 1).join('\n');
  const commit = await api('POST', `/repos/${opts.repo}/git/commits`, { message, tree: tree.sha, parents: [head.sha] });
  await api('PATCH', `/repos/${opts.repo}/git/refs/heads/${encodeURIComponent(opts.branch).replace(/%2F/g, '/')}`, { sha: commit.sha, force: false });
  const short = commit.sha.slice(0, 7);
  log(`已上传到 ${opts.repo}@${opts.branch}：${short}（${writes.length} 项变更）`);

  /* 2) 等待 GitHub Actions 的 Build Debug APK 运行完成 */
  log('等待 GitHub Actions「Build Debug APK」构建（通常 1-4 分钟）…');
  const run = await waitForBuildRun(api, opts, commit.sha);
  if (!run) throw new Error(`等待构建超时（${opts.timeoutSec}s）。可到 https://github.com/${opts.repo}/actions 查看状态`);
  if (run.conclusion !== 'success') throw new Error(`构建未成功：${run.conclusion || run.status}（${run.html_url}）`);
  log(`构建成功：${run.html_url}`);

  /* 3) 下载最新 APK 到桌面 apk\ */
  await downloadAndSaveLatest(api, opts, version, `commit ${short}`);
  return 0;
}

async function downloadAndSaveLatest(api, opts, version, sourceNote) {
  const { buf, asset } = await fetchLatestReleaseApk(api, opts.repo);
  const versionInApk = version;
  if (opts.dryRun) {
    log(`演练模式：Release apk-latest 的 jpmaster-debug.apk 大小 ${buf.length} B，将保存为 apk/jpmaster-debug-v${versionInApk.versionName}.apk`);
    return;
  }
  const { target, info } = saveApkToWorkspace(opts.workspace, buf, versionInApk, sourceNote);
  log(`已下载 APK：${target}`);
  log(`  ${info.size} 字节 · SHA-256 ${info.sha256}`);
}

async function waitForBuildRun(api, opts, sha) {
  const deadline = Date.now() + opts.timeoutSec * 1000;
  let lastReport = '';
  let seenRun = false;
  while (Date.now() < deadline) {
    let data = null;
    try {
      data = await api('GET', `/repos/${opts.repo}/actions/runs?head_sha=${sha}&per_page=20`);
    } catch (e) {
      log(`查询构建状态失败（稍后重试）：${e.message}`);
    }
    const runs = (data && data.workflow_runs) || [];
    const build = runs.find((r) => /Build Debug APK/i.test(r.name || ''));
    if (build) {
      seenRun = true;
      const report = `${build.status}${build.conclusion ? '/' + build.conclusion : ''}`;
      if (report !== lastReport) {
        log(`构建状态：${report}`);
        lastReport = report;
      }
      if (build.status === 'completed') return build;
    } else if (!seenRun) {
      // 工作流可能延迟几秒才创建，静默等待
    }
    await sleep(8000);
  }
  return null;
}

/* ------------------------------ update：同步仓库到本地 ------------------------------ */
async function cmdUpdate(api, opts) {
  const workspace = opts.workspace;
  const sourceDir = path.join(workspace, 'source');
  await checkScriptUpdates(api, opts.repo, opts);
  if (!fs.existsSync(sourceDir) && !opts.dryRun) fs.mkdirSync(sourceDir, { recursive: true });

  const head = await getBranchHead(api, opts.repo, opts.branch);
  const tree = await getRemoteTree(api, opts.repo, head.sha);
  const remoteProject = new Map();
  for (const [rel, ent] of tree) {
    if (!isProjectPath(rel)) continue;
    remoteProject.set(rel, ent);
  }
  const local = localProjectFiles(workspace);
  const toWrite = [];
  for (const [rel, ent] of remoteProject) {
    const cur = local.get(rel);
    if (!cur || cur.sha !== ent.sha) toWrite.push({ rel, ent });
  }
  const toDelete = [];
  for (const rel of local.keys()) {
    if (!remoteProject.has(rel)) toDelete.push(rel);
  }
  toWrite.sort((a, b) => a.rel.localeCompare(b.rel));

  log(`仓库 ${opts.repo}@${opts.branch}（${head.sha.slice(0, 7)}）· 远端工程文件 ${remoteProject.size} 个`);
  log(`源码同步：需下载/更新 ${toWrite.length} 个文件，删除本地多余 ${toDelete.length} 个文件`);
  for (const w of toWrite) log(`  ${local.has(w.rel) ? '更新' : '新增'} ${w.rel}`);
  for (const d of toDelete) log(`  删除 ${d}`);

  if (!opts.dryRun) {
    for (const w of toWrite) {
      const buf = await downloadBlob(api, opts.repo, w.ent.sha);
      const target = path.join(sourceDir, w.rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buf);
    }
    for (const rel of toDelete) {
      try { fs.unlinkSync(path.join(sourceDir, rel)); } catch { /* 忽略 */ }
    }
  }

  const version = readAppVersion(workspace);
  log(`本地源码版本：v${version.versionName}（versionCode ${version.versionCode}）`);
  await downloadAndSaveLatest(api, opts, version, `sync ${head.sha.slice(0, 7)}`);
  log(opts.dryRun ? '演练模式（--dry-run）：未写入任何文件。' : `自动更新完成：源码更新 ${toWrite.length} 个文件、删除 ${toDelete.length} 个文件，最新 APK 已保存到 apk\\。`);
  return 0;
}

/* ------------------------------ watch：监听变化自动发布 ------------------------------ */
async function cmdWatch(api, opts) {
  if (!opts.allowWatch) {
    throw new Error('watch 模式默认关闭（常驻监听会反复读取本机令牌并自动推送，安全风险较高）。如确有需要请显式传入 --allow-watch，或使用「一键发布.cmd」手动发布。');
  }
  const workspace = opts.workspace;
  const interval = opts.intervalSec * 1000;
  log(`已显式启用监听模式（--allow-watch）：${path.join(workspace, 'source')}，每 ${opts.intervalSec}s 检查一次${opts.dryRun ? '，演练模式' : ''}，Ctrl+C 退出`);
  let last = localProjectSnapshot(workspace);
  let pending = false;
  let checks = 0;
  while (true) {
    await sleep(interval);
    checks++;
    const cur = localProjectSnapshot(workspace);
    if (cur !== last) {
      if (!pending) {
        pending = true;
        log('检测到源码变化，等待写入完成后自动发布…');
      }
      last = cur;
    } else if (pending) {
      pending = false;
      log('源码已稳定，开始自动发布…');
      try {
        await cmdRelease(api, opts);
      } catch (e) {
        log(`自动发布失败：${e.message}`);
      }
      last = localProjectSnapshot(workspace);
    }
    if (opts.maxChecks && checks >= opts.maxChecks) break;
  }
  log('监听结束。');
  return 0;
}

/* ------------------------------ 入口 ------------------------------ */
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!['release', 'update', 'watch'].includes(opts.mode)) {
    printHelp();
    process.exit(1);
  }
  const tok = findToken(opts);
  if (!tok) {
    console.error('未找到 GitHub 令牌。请任选其一：');
    console.error('  1) 运行 tools\\set-token.ps1（或双击「保存令牌.cmd」）把令牌存入 Windows 凭据管理器；');
    console.error('  2) 设置环境变量 GITHUB_TOKEN 后重试。');
    process.exit(2);
  }
  const { api } = createApi(tok.value);
  log(`令牌来源：${tok.from}`);
  try {
    let code = 0;
    if (opts.mode === 'release') code = await cmdRelease(api, opts);
    else if (opts.mode === 'update') code = await cmdUpdate(api, opts);
    else if (opts.mode === 'watch') code = await cmdWatch(api, opts);
    process.exit(code);
  } catch (e) {
    console.error('失败：' + e.message);
    process.exit(1);
  }
}

main();
