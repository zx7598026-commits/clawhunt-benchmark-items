#!/usr/bin/env node
// 零依赖自检（只需 Node，不联网、不启动浏览器）：node tests/selfcheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0;
let fail = 0;
const fails = [];

function check(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log('PASS  ' + name);
  } else {
    fail += 1;
    fails.push(name);
    console.log('FAIL  ' + name + (detail === undefined ? '' : ' :: ' + String(detail).slice(0, 240)));
  }
}
function p(rel) { return path.join(PKG, rel); }
function read(rel) { return fs.readFileSync(p(rel), 'utf8'); }
function exists(rel) { return fs.existsSync(p(rel)); }
function listFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { out.push(...listFiles(full)); } else { out.push(full); }
  }
  return out;
}

// ===== A. 文件齐全 =====
const REQUIRED = [
  'README.md', 'brief.md', 'rubric.md', 'SOURCES.md', 'LICENSE', 'VERIFICATION.md', 'DIFFERENTIATION.md',
  'assets/traffic-data.json', 'assets/design-tokens.json', 'assets/metrics-spec.md', 'assets/wireframe.svg',
  'dashboard/index.html', 'dashboard/README.md', 'dashboard/css/style.css',
  'dashboard/js/data.js', 'dashboard/js/tokens.js', 'dashboard/js/metrics.js', 'dashboard/js/charts.js', 'dashboard/js/app.js',
  'tests/gen_data.mjs', 'tests/selfcheck.mjs', 'tests/e2e_playwright.py'
];
const missing = REQUIRED.filter(rel => !exists(rel));
check('题包文件齐全（文档 / 素材 / 成品 / 测试共 ' + REQUIRED.length + ' 个）', missing.length === 0, missing.join(','));

// ===== B. 截图 =====
const SHOTS = [
  ['01_desktop_light_default.png', 1440, 900],
  ['02_desktop_dark_default.png', 1440, 900],
  ['03_desktop_light_window7.png', 1440, 900],
  ['04_desktop_metric_pageviews_30d.png', 1440, 900],
  ['05_desktop_channel_social.png', 1440, 900],
  ['06_desktop_window60_annotations.png', 1440, 900],
  ['07_desktop_tooltip.png', 1440, 900],
  ['08_desktop_pages_sorted_asc.png', 1440, 900],
  ['09_desktop_dark_channel_email_7d.png', 1440, 900],
  ['10_desktop_full_page.png', 1440, 0],
  ['11_mobile_light_default.png', 780, 1688],
  ['12_mobile_dark_social.png', 780, 1688],
  ['13_mobile_full_page.png', 780, 0]
];
function pngInfo(file) {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString('hex', 0, 8) !== '89504e470d0a1a0a') { return null; }
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bytes: b.length };
}
const shotBad = [];
for (const [name, w, h] of SHOTS) {
  const rel = 'dashboard/screenshots/' + name;
  if (!exists(rel)) { shotBad.push(name + ':missing'); continue; }
  const info = pngInfo(p(rel));
  if (!info) { shotBad.push(name + ':notpng'); continue; }
  if (info.w !== w) { shotBad.push(name + ':w=' + info.w); }
  if (h > 0 && info.h !== h) { shotBad.push(name + ':h=' + info.h); }
  if (w === 1440 && h === 0 && info.h <= 900) { shotBad.push(name + ':not-full'); }
  if (w === 780 && h === 0 && info.h <= 1688) { shotBad.push(name + ':not-full'); }
  if (info.bytes < 20000) { shotBad.push(name + ':small=' + info.bytes); }
}
const extraShots = fs.readdirSync(p('dashboard/screenshots')).filter(n => n.endsWith('.png')).filter(n => !SHOTS.some(s => s[0] === n));
check('截图 13 张齐全：PNG 签名与尺寸正确（桌面 1440×900、手机 780×1688 即 390×844@2x、整页图更高），无多余 PNG',
  shotBad.length === 0 && extraShots.length === 0, shotBad.concat(extraShots).join(','));
const e2eSrc = read('tests/e2e_playwright.py');
const notInE2e = SHOTS.filter(s => !e2eSrc.includes(s[0])).map(s => s[0]);
check('E2E 脚本引用了全部 13 个截图文件名', notInE2e.length === 0, notInE2e.join(','));

// ===== C. 成品目录静态检查 =====
const CODE_FILES = ['dashboard/index.html', 'dashboard/css/style.css', 'dashboard/js/metrics.js', 'dashboard/js/charts.js', 'dashboard/js/app.js'];
const DASH_FILES = ['dashboard/index.html', 'dashboard/README.md', 'dashboard/css/style.css', 'dashboard/js/data.js', 'dashboard/js/tokens.js', 'dashboard/js/metrics.js', 'dashboard/js/charts.js', 'dashboard/js/app.js'];
const BANNED_CODE = [
  ['fetch()', /\bfetch\s*\(/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['WebSocket', /WebSocket/],
  ['sendBeacon', /sendBeacon/],
  ['importScripts', /importScripts/],
  ['EventSource', /EventSource/],
  ['@import', /@import/],
  ['@font-face', /@font-face/],
  ['innerHTML', /innerHTML/],
  ['eval()', /\beval\s*\(/],
  ['new Function', /new\s+Function\b/],
  ['document.write', /document\.write\s*\(/],
  ['浏览器存储', /localStorage|sessionStorage|document\.cookie/],
  ['凭证类字样', /api[_-]?key|secret|password|passwd|bearer\s|authorization|webhook|private\s+key|owner-key/i]
];
const codeHits = [];
for (const rel of DASH_FILES) {
  const text = read(rel);
  for (const [label, re] of BANNED_CODE) { if (re.test(text)) { codeHits.push(rel + ':' + label); } }
}
check('成品目录（HTML/CSS/JS/README）零禁用项：无 fetch/XHR/WebSocket/sendBeacon/importScripts/EventSource/@import/@font-face/innerHTML/eval/new Function/动态写入/存储/凭证字样',
  codeHits.length === 0, codeHits.join(','));
const html = read('dashboard/index.html');
const styleAttr = /style\s*=\s*["'][^"']*["']/.test(html);
check('index.html 无内联 style 属性、无 <style> 块，样式仅来自 css/style.css', !styleAttr && !/<style[\s>]/i.test(html));
const linkHits = [];
for (const rel of DASH_FILES) {
  const text = read(rel).replace(/data:[^"'\s)]+/g, 'data:').replace(/xmlns(:\w+)?\s*=\s*['"][^'"]*['"]/g, '');
  const m = text.match(/https?:\/\/|(?:src|href)\s*=\s*["']\/\/[^"']*/i);
  if (m) { linkHits.push(rel + ':' + m[0].slice(0, 40)); }
}
check('成品目录零外链（仅允许 favicon 的 data URI 与 SVG xmlns 命名空间）', linkHits.length === 0, linkHits.join(','));
const badExt = /\.(png|jpe?g|gif|webp|ico|bmp|avif|woff2?|ttf|otf|eot)$/i;
const allDash = listFiles(p('dashboard')).map(f => path.relative(PKG, f).replace(/\\/g, '/')).filter(f => !f.startsWith('dashboard/screenshots/'));
const badAssets = allDash.filter(f => badExt.test(f));
const allowedDash = allDash.filter(f => !/README\.md$/.test(f)).sort();
const expectedDash = ['dashboard/css/style.css', 'dashboard/index.html', 'dashboard/js/app.js', 'dashboard/js/charts.js', 'dashboard/js/data.js', 'dashboard/js/metrics.js', 'dashboard/js/tokens.js'];
check('成品目录无位图/字体等二进制素材，可运行文件恰为 1 HTML + 1 CSS + 5 JS', badAssets.length === 0 && JSON.stringify(allowedDash) === JSON.stringify(expectedDash), allowedDash.join(','));
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map(m => m[1]);
check('index.html 脚本顺序 data→tokens→metrics→charts→app，全部为本地相对路径、共 5 个',
  JSON.stringify(scripts) === JSON.stringify(['js/data.js', 'js/tokens.js', 'js/metrics.js', 'js/charts.js', 'js/app.js']), scripts.join(','));
check('index.html 含中文 lang、初始 data-theme=light、viewport 与本地样式表链接',
  /<html lang="zh-CN" data-theme="light">/.test(html) && /name="viewport"/.test(html) && /<link rel="stylesheet" href="css\/style\.css">/.test(html));

// ===== D. 数据镜像、哈希与不变量 =====
const DATA = JSON.parse(read('assets/traffic-data.json'));
const TOKENS = JSON.parse(read('assets/design-tokens.json'));
function loadWindow(rel, key) {
  const sandbox = { window: {} };
  vm.runInNewContext(read(rel), sandbox, { timeout: 2000 });
  return JSON.parse(JSON.stringify(sandbox.window[key]));
}
const dataMirror = loadWindow('dashboard/js/data.js', 'TRAFFIC_DATA');
const tokensMirror = loadWindow('dashboard/js/tokens.js', 'DASH_TOKENS');
check('dashboard/js/data.js 与 assets/traffic-data.json 深比较一致', JSON.stringify(dataMirror) === JSON.stringify(DATA));
check('dashboard/js/tokens.js 与 assets/design-tokens.json 深比较一致', JSON.stringify(tokensMirror) === JSON.stringify(TOKENS));
const sha = crypto.createHash('sha256').update(fs.readFileSync(p('assets/traffic-data.json'))).digest('hex');
check('traffic-data.json 字节数与 SHA-256 与确定性生成记录一致（223,340 B；a944acfd…3d9f）',
  fs.statSync(p('assets/traffic-data.json')).size === 223340 && sha === 'a944acfd1d3a6b5ff4e420bd69f9d42dae8afb49b231e4af80490d1660da3d9f', sha);
check('gen_data.mjs 为确定性生成器（seed 20261230）且文档声明与数据 meta 一致',
  read('tests/gen_data.mjs').includes('20261230') && DATA.meta.seed === 20261230 && DATA.meta.days === 150 && DATA.meta.site === '栖岸笔记');

const CH = DATA.channels.map(c => c.id);
const FIELDS = ['visitors', 'visits', 'pageviews', 'bounces', 'durationSec', 'engaged', 'conversions'];
const DAILY = DATA.daily;
let okStruct = DAILY.length === 150 && DAILY[0].date === '2026-08-03' && DAILY[DAILY.length - 1].date === '2026-12-30' && CH.length === 6;
for (let i = 0; i < DAILY.length && okStruct; i++) {
  if (i > 0 && DAILY[i].date <= DAILY[i - 1].date) { okStruct = false; }
  if (Object.keys(DAILY[i].byChannel).length !== CH.length) { okStruct = false; }
  for (const c of CH) {
    for (const f of FIELDS) {
      const v = DAILY[i].byChannel[c][f];
      if (!Number.isInteger(v) || v < 0) { okStruct = false; }
    }
  }
}
check('daily 结构：150 天升序 2026-08-03→2026-12-30，每天 6 渠道 × 7 个非负整数字段（共 6,300 格）', okStruct);
const wSum = DATA.hourly.weights.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
const wShape = DATA.hourly.weights.length === 7 && DATA.hourly.weights.every(r => r.length === 24);
check('weights 7×24=168 格且总和为 1（6 位小数权重，误差 < 1e-6）', wShape && Math.abs(wSum - 1) < 1e-6, wSum.toFixed(8));
const retOk = DATA.retention.cohorts.length === 8 && DATA.retention.cohorts.every(c => c.rates.length === 8 && c.rates[0] === 100) && DATA.retention.days.join(',') === 'D0,D1,D2,D3,D4,D5,D6,D7';
check('retention：8 队列 × D0–D7 共 8 天，D0 全为 100', retOk);
const shareSum = DATA.pages.reduce((s, x) => s + x.share, 0);
check('pages：10 个页面且 share 合计 0.778', DATA.pages.length === 10 && Math.abs(shareSum - 0.778) < 1e-9, shareSum);
const mixOk = CH.every(c => Math.abs(Object.values(DATA.deviceMix[c]).reduce((a, b) => a + b, 0) - 1) < 1e-9);
check('deviceMix：6 渠道 × 3 设备占比各自合计为 1', mixOk && DATA.devices.map(d => d.id).join(',') === 'desktop,mobile,tablet');
check('anomalies：3 条登记（2026-09-17 spike / 2026-11-03 dip / 2026-12-12 spike）',
  DATA.anomalies.length === 3 && DATA.anomalies.map(a => a.date + ':' + a.kind).join(',') === '2026-09-17:spike,2026-11-03:dip,2026-12-12:spike');

// ===== E. metrics.js 独立复算（节点侧，0.5 进位） =====
const M = require(p('dashboard/js/metrics.js'));
const N = DAILY.length;
function r1(x) { return Math.floor(x * 10 + 0.5) / 10; }
function fmtInt(n) { return String(Math.floor(n + 0.5)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtPct(x) { return (Math.floor(x * 10 + 0.5) / 10).toFixed(1) + '%'; }
function fmtDur(sec) { const t = Math.max(0, Math.floor(sec + 0.5)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
function fmtDelta(d) {
  if (d === null || d === undefined) { return '—'; }
  const v = r1(d);
  if (v === 0) { return '0.0%'; }
  return (v > 0 ? '+' : '-') + Math.abs(v).toFixed(1) + '%';
}
function sumRange(a, b, channel) {
  const t = {};
  for (const f of FIELDS) { t[f] = 0; }
  const ids = channel === 'all' ? CH : [channel];
  for (let i = a; i <= b; i++) {
    for (const c of ids) { for (const f of FIELDS) { t[f] += DAILY[i].byChannel[c][f]; } }
  }
  return t;
}
function windowOf(days, channel) {
  const end = N - 1;
  const start = end - days + 1;
  return { start, end, cur: sumRange(start, end, channel), prev: start - days >= 0 ? sumRange(start - days, start - 1, channel) : null };
}
function kpiVals(t) {
  return {
    visitors: t.visitors, visits: t.visits, pageviews: t.pageviews,
    avgDurationSec: t.durationSec / t.visits, bounceRate: t.bounces / t.visits * 100, convRate: t.conversions / t.visitors * 100
  };
}
function expectedKpis(days, channel) {
  const w = windowOf(days, channel);
  const cur = kpiVals(w.cur);
  const prev = w.prev ? kpiVals(w.prev) : null;
  const out = {};
  for (const k of Object.keys(cur)) {
    const v = cur[k];
    const display = k === 'avgDurationSec' ? fmtDur(v) : (k === 'bounceRate' || k === 'convRate') ? fmtPct(v) : fmtInt(v);
    let delta = null, deltaText = '—', good = null;
    if (prev) {
      delta = r1((v - prev[k]) / prev[k] * 100);
      deltaText = fmtDelta(delta);
      if (Math.abs(delta) >= 0.05) { good = k === 'bounceRate' ? delta < 0 : delta > 0; }
    }
    out[k] = { display, deltaText, delta, good };
  }
  return out;
}
const KPI_IDS = ['visitors', 'visits', 'pageviews', 'avgDurationSec', 'bounceRate', 'convRate'];
function compareKpis(days, channel) {
  const exp = expectedKpis(days, channel);
  const got = M.kpis(M.aggregate(DATA, { days, channel }));
  const bad = [];
  if (got.length !== 6) { bad.push('len=' + got.length); return bad; }
  for (let i = 0; i < KPI_IDS.length; i++) {
    const k = KPI_IDS[i], g = got[i], e = exp[k];
    if (g.id !== k) { bad.push(k + ':order'); }
    if (g.display !== e.display) { bad.push(k + ':display ' + g.display + ' vs ' + e.display); }
    if (g.deltaText !== e.deltaText) { bad.push(k + ':delta ' + g.deltaText + ' vs ' + e.deltaText); }
    if ((g.good === null ? null : !!g.good) !== (e.good === null ? null : !!e.good)) { bad.push(k + ':good ' + g.good + ' vs ' + e.good); }
  }
  return bad;
}
const k30 = M.kpis(M.aggregate(DATA, { days: 30, channel: 'all' }));
const k30text = k30.map(k => k.display + ' ' + k.deltaText).join(' | ');
check('KPI（30 天 · 全部渠道）6 项显示与环比：109,528 +9.0% | 148,488 +9.1% | 303,961 +8.6% | 2:56 -0.6% | 49.2% +0.4% | 2.5% -0.2%',
  k30text === '109,528 +9.0% | 148,488 +9.1% | 303,961 +8.6% | 2:56 -0.6% | 49.2% +0.4% | 2.5% -0.2%', k30text);
check('KPI 方向着色（30 天 · 全部渠道）：前三项与转化率、平均时长为好/坏按规则，跳出率上升为 bad（good 标记 true,true,true,false,false,false）',
  k30.map(k => (k.good === null ? 'flat' : (k.good ? 'good' : 'bad'))).join(',') === 'good,good,good,bad,bad,bad', k30.map(k => k.id + ':' + k.good).join(','));
const comboChecks = [['30 天 · 全部渠道', 30, 'all'], ['7 天 · 全部渠道', 7, 'all'], ['60 天 · 全部渠道', 60, 'all'], ['7 天 · 邮件订阅', 7, 'email'], ['30 天 · 社交媒体', 30, 'social'], ['60 天 · 付费推广', 60, 'paid']];
const comboBad = [];
for (const [label, days, channel] of comboChecks) { const b = compareKpis(days, channel); if (b.length) { comboBad.push(label + ':' + b.join('/')); } }
check('KPI 独立复算一致（6 组：30/7/60 天全部渠道 + 7 天邮件 + 30 天社交 + 60 天付费，含显示、环比、good/bad）', comboBad.length === 0, comboBad.join('; '));
check('取整与格式边界：formatInt(1234567)=1,234,567；formatPct(49.25)=49.3%；formatDuration(176.5)=2:57；formatDelta(null)=—；formatDelta(0)=0.0%',
  M.formatInt(1234567) === '1,234,567' && M.formatPct(49.25) === '49.3%' && M.formatDuration(176.5) === '2:57' && M.formatDelta(null) === '—' && M.formatDelta(0) === '0.0%' && M.formatDelta(-0.04) === '0.0%');

const a30 = M.aggregate(DATA, { days: 30, channel: 'all' });
const w30 = windowOf(30, 'all');
const c30 = w30.cur;
const rankExp = CH.map(c => ({ id: c, visits: sumRange(w30.start, w30.end, c).visits })).sort((a, b) => b.visits - a.visits || a.id.localeCompare(b.id));
const totalVisits = rankExp.reduce((s, r) => s + r.visits, 0);
const rankGot = M.channelRank(DATA, a30);
const rankBad = [];
rankGot.forEach((r, i) => {
  const e = rankExp[i];
  if (r.id !== e.id || r.visits !== e.visits || r.rank !== i + 1) { rankBad.push(r.id + ':val'); }
  if (Math.abs(r.share - e.visits / totalVisits * 100) > 1e-9) { rankBad.push(r.id + ':shareRaw'); }
  if (fmtInt(r.visits) + ' · ' + fmtPct(r.share) !== fmtInt(e.visits) + ' · ' + fmtPct(e.visits / totalVisits * 100)) { rankBad.push(r.id + ':shareFmt'); }
});
const rankText = rankGot.map(r => r.id + ':' + fmtInt(r.visits) + ' ' + fmtPct(r.share)).join(' | ');
check('渠道排行（30 天）：search 55,934 · 37.7% | direct 33,798 · 22.8% | social 22,363 · 15.1% | paid 17,534 · 11.8% | referral 11,453 · 7.7% | email 7,406 · 5.0%',
  rankBad.length === 0 && rankText === 'search:55,934 37.7% | direct:33,798 22.8% | social:22,363 15.1% | paid:17,534 11.8% | referral:11,453 7.7% | email:7,406 5.0%', rankBad.join(',') + ' ' + rankText);
const rankSoc = M.channelRank(DATA, M.aggregate(DATA, { days: 30, channel: 'social' }));
check('渠道排行始终对比全部 6 渠道（渠道筛选只改变 active 标记）',
  rankSoc.length === 6 && rankSoc[0].visits === 55934 && rankSoc.filter(r => r.active).map(r => r.id).join(',') === 'social');

function expectedDevices(days, channel) {
  const w = windowOf(days, channel);
  const ids = channel === 'all' ? CH : [channel];
  const raw = {};
  for (const dev of ['desktop', 'mobile', 'tablet']) {
    let s = 0;
    for (const c of ids) { s += sumRange(w.start, w.end, c).visits * DATA.deviceMix[c][dev]; }
    raw[dev] = Math.floor(s + 0.5);
  }
  const tot = raw.desktop + raw.mobile + raw.tablet;
  const shares = { desktop: raw.desktop / tot * 100, mobile: raw.mobile / tot * 100, tablet: raw.tablet / tot * 100 };
  return { raw, shares, total: tot };
}
const dev30 = expectedDevices(30, 'all');
const devGot = M.deviceSplit(DATA, a30);
const devText = devGot.map(r => fmtInt(r.visits) + ' ' + fmtPct(r.share)).join(' | ');
check('设备分布（30 天）：50,489 / 88,414 / 9,585，占比 34.0% / 59.5% / 6.5%（先四舍五入再按合计算占比）',
  devGot.length === 3 && devGot.every((r, i) => r.id === ['desktop', 'mobile', 'tablet'][i] && r.visits === dev30.raw[r.id] && Math.abs(r.share - dev30.shares[r.id]) < 1e-9)
  && devText === '50,489 34.0% | 88,414 59.5% | 9,585 6.5%', devText);
const devSoc = expectedDevices(30, 'social');
const devSocGot = M.deviceSplit(DATA, M.aggregate(DATA, { days: 30, channel: 'social' }));
const devSocText = devSocGot.map(r => fmtInt(r.visits) + ' ' + fmtPct(r.share)).join(' | ');
check('设备分布随渠道重算（30 天 · 社交媒体）：与独立复算一致且手机占比 > 80%',
  devSocGot.every(r => r.visits === devSoc.raw[r.id] && Math.abs(r.share - devSoc.shares[r.id]) < 1e-9) && devSoc.shares.mobile > 80, devSocText);

const W = DATA.hourly.weights;
function heatExp(days, channel) {
  const visits = windowOf(days, channel).cur.visits;
  const cells = [];
  let max = -1, min = null, sum = 0, top = [0, 0];
  for (let d = 0; d < 7; d++) {
    const row = [];
    for (let h = 0; h < 24; h++) {
      const v = Math.floor(visits * W[d][h] + 0.5);
      row.push(v);
      sum += v;
      if (v > max) { max = v; top = [d, h]; }
      if (min === null || v < min) { min = v; }
    }
    cells.push(row);
  }
  return { cells, max, min, sum, top };
}
const hexp = heatExp(30, 'all');
const hgot = M.hourlyCells(DATA, a30);
check('分时热力图（30 天）：168 格逐格 = 四舍五入(148,488 × 权重)，合计 148,474，最大 1,969，标记峰值格 (5,20) 周六 20 时（周六与周日 20 时权重并列最高，按遍历顺序取第一个）',
  JSON.stringify(hgot.cells) === JSON.stringify(hexp.cells) && hgot.sum === hexp.sum && hgot.max === hexp.max
  && hgot.topWeekday === hexp.top[0] && hgot.topHour === hexp.top[1]
  && hexp.sum === 148474 && hexp.max === 1969 && hexp.top.join(',') === '5,20', JSON.stringify([hgot.sum, hgot.max, hgot.topWeekday, hgot.topHour]));
const h7ok = JSON.stringify(M.hourlyCells(DATA, M.aggregate(DATA, { days: 7, channel: 'all' })).cells) === JSON.stringify(heatExp(7, 'all').cells);
const hsok = JSON.stringify(M.hourlyCells(DATA, M.aggregate(DATA, { days: 30, channel: 'social' })).cells) === JSON.stringify(heatExp(30, 'social').cells);
check('热力图随窗口/渠道重算：近 7 天全部渠道与 30 天社交媒体逐格与独立复算一致', h7ok && hsok);

const f30 = M.funnel(a30);
const fvals = [c30.visits, c30.visits - c30.bounces, c30.engaged, c30.conversions];
check('漏斗（30 天）：148,488 → 75,401 → 28,545 → 2,722；较上一步 100.0% / 50.8% / 37.9% / 9.5%；占首步 100.0% / 50.8% / 19.2% / 1.8%',
  f30.map(s => s.value).join(',') === fvals.join(',') && fvals.join(',') === '148488,75401,28545,2722'
  && f30.map(s => fmtPct(s.fromPrev)).join('/') === '100.0%/50.8%/37.9%/9.5%'
  && f30.map(s => fmtPct(s.fromFirst)).join('/') === '100.0%/50.8%/19.2%/1.8%',
  f30.map(s => s.value + ' ' + fmtPct(s.fromPrev) + ' ' + fmtPct(s.fromFirst)).join(' | '));

const pv30 = c30.pageviews;
const pgExp = DATA.pages.map((x, i) => ({ index: i, path: x.path, title: x.title, share: x.share, pageviews: Math.floor(pv30 * x.share + 0.5) }))
  .sort((a, b) => b.pageviews - a.pageviews || b.share - a.share || a.index - b.index);
const pr = M.pageRows(DATA, a30);
const pgBad = [];
if (pr.rows.length !== 10) { pgBad.push('len=' + pr.rows.length); }
pr.rows.forEach((r, i) => {
  const e = pgExp[i];
  if (!e || r.path !== e.path || r.pageviews !== e.pageviews || r.rank !== i + 1) { pgBad.push(r.path + ':val'); }
  if (e && (fmtInt(r.pageviews) !== fmtInt(e.pageviews) || fmtPct(r.share * 100) !== fmtPct(e.share * 100))) { pgBad.push(r.path + ':fmt'); }
});
check('热门页面（30 天）：10 行降序，逐行 pageviews = 四舍五入(303,961 × share)；首行 每月精选 40,123 · 13.2%，第 10 行 订阅周刊 11,551 · 3.8%',
  pgBad.length === 0 && pr.rows[0].title === '每月精选 · 2026 年度合辑' && pr.rows[0].pageviews === 40123 && pr.rows[0].path === '/notes/monthly-picks'
  && pr.rows[9].title === '订阅周刊' && pr.rows[9].pageviews === 11551 && pr.rows[9].path === '/subscribe', pgBad.join(','));
check('热门页面合计 share = 0.778（77.8%）', Math.abs(pr.topShare - 0.778) < 1e-9 && fmtPct(pr.topShare * 100) === '77.8%', pr.topShare);

const an60 = M.anomaliesInRange(DATA, '2026-11-01', '2026-12-30');
const an30 = M.anomaliesInRange(DATA, '2026-12-01', '2026-12-30');
const an7 = M.anomaliesInRange(DATA, '2026-12-24', '2026-12-30');
check('异常日按窗口过滤：60 天 2 条（11-03、12-12）、30 天 1 条（12-12）、7 天 0 条',
  an60.length === 2 && an60[0].date === '2026-11-03' && an60[1].date === '2026-12-12' && an30.length === 1 && an30[0].date === '2026-12-12' && an7.length === 0);

const a7e = M.aggregate(DATA, { days: 7, channel: 'email' });
const csv7 = M.csvText(DATA, a7e);
const l7 = csv7.split('\n');
const rowExp = r => [r.date, r.visitors, r.visits, r.pageviews, r.bounces, r.durationSec, r.engaged, r.conversions].join(',');
const csvBad = [];
if (l7[0] !== M.CSV_HEADER || l7[0] !== '日期,独立访客,访问次数,浏览量,跳出次数,总停留秒数,深度互动,转化次数') { csvBad.push('header'); }
if (l7.length !== 9 || l7[8] !== '') { csvBad.push('lines=' + l7.length); }
if (!csv7.endsWith('\n') || csv7.includes('\r')) { csvBad.push('eol'); }
const w7 = windowOf(7, 'email');
for (let i = 0; i < 7; i++) {
  const e = sumRange(w7.start + i, w7.start + i, 'email');
  if (l7[i + 1] !== rowExp({ date: DAILY[w7.start + i].date, ...e })) { csvBad.push('row' + (i + 1)); }
}
if (l7[1] !== '2026-12-24,211,272,868,83,93935,103,13') { csvBad.push('firstRow'); }
if (M.csvFileName(a7e) !== 'qiannote-traffic-7d-email.csv') { csvBad.push('name7'); }
check('CSV（近 7 天 · 邮件订阅）：表头 + 7 行逐行与数据一致（首行 2026-12-24,211,272,868,83,93935,103,13），文件名 qiannote-traffic-7d-email.csv，LF、末尾换行',
  csvBad.length === 0, csvBad.join(','));
const csv30 = M.csvText(DATA, a30);
const l30 = csv30.split('\n');
check('CSV（近 30 天 · 全部渠道）：表头 + 30 行 + 末尾换行，首行 2026-12-01、末行 2026-12-30，文件名 qiannote-traffic-30d-all.csv',
  l30.length === 32 && l30[31] === '' && l30[1].startsWith('2026-12-01,') && l30[30].startsWith('2026-12-30,') && !csv30.includes('\r') && M.csvFileName(a30) === 'qiannote-traffic-30d-all.csv');

// ===== F. 文档结构、禁词与数字一致 =====
const DOCS = ['README.md', 'brief.md', 'rubric.md', 'SOURCES.md', 'LICENSE', 'VERIFICATION.md', 'DIFFERENTIATION.md', 'assets/metrics-spec.md', 'dashboard/README.md'];
const BANNED_DOC = /TODO|FIXME|待补|占位符|lorem ipsum|PENDING|__PACKCOMMIT__/i;
const docHits = [];
for (const rel of DOCS) { const m = read(rel).match(BANNED_DOC); if (m) { docHits.push(rel + ':' + m[0]); } }
check('9 份文档无禁词（TODO / FIXME / 待补 / 占位符 / lorem ipsum / PENDING / 未回填标记）', docHits.length === 0, docHits.join(','));
const rubric = read('rubric.md');
const rHeads = [...rubric.matchAll(/^### (\d+)\. .*$/gm)].map(m => ({ n: Number(m[1]), line: m[0] }));
const cats = { '视觉': 0, '功能': 0, '定量': 0 };
for (const h of rHeads) { for (const c of Object.keys(cats)) { if (h.line.endsWith('（' + c + '）')) { cats[c] += 1; } } }
check('rubric 结构：14 条编号 1–14，类别 视觉 4 / 功能 6 / 定量 4',
  rHeads.length === 14 && rHeads.every((h, i) => h.n === i + 1) && cats['视觉'] === 4 && cats['功能'] === 6 && cats['定量'] === 4, JSON.stringify(cats) + ' n=' + rHeads.length);
const blocks = rubric.split(/^### \d+\. /m).slice(1);
const badBlocks = blocks.map((b, i) => (['验收问题', '判定口径（是）', '判定口径（否）', '验证方法', '证据'].filter(k => !b.includes(k)).length ? (i + 1) : 0)).filter(Boolean);
check('rubric 每条都含 验收问题 / 判定口径（是）/ 判定口径（否）/ 验证方法 / 证据 五个字段', blocks.length === 14 && badBlocks.length === 0, badBlocks.join(','));
const brief = read('brief.md');
const rNums = [...brief.matchAll(/^### R(\d+)/gm)].map(m => Number(m[1]));
check('brief 两轮委托：R1–R18 共 18 条连续编号，并含映射表（R→落点→证据）',
  rNums.length === 18 && rNums.every((n, i) => n === i + 1) && brief.includes('映射表') && brief.includes('第一轮') && brief.includes('第二轮'), rNums.join(','));
const spec = read('assets/metrics-spec.md');
const specKeys = ['148,488', '109,528', '303,961', '55,934', '50,489', '88,414', '1,969', '40,123', '77.8%', '2,722', 'qiannote-traffic-', '日期,独立访客,访问次数,浏览量,跳出次数,总停留秒数,深度互动,转化次数', '四舍五入', '0.5 进位', 'weights', 'deviceMix', 'topWeekday'];
const specMiss = specKeys.filter(k => !spec.includes(k));
check('metrics-spec 覆盖口径与参考数值（取整、KPI、排行、设备、热力峰值、页面、CSV 表头与文件名、峰值遍历规则）', specMiss.length === 0, specMiss.join(','));
const lic = read('LICENSE');
check('LICENSE：代码 MIT + 非代码内容 CC BY 4.0 双许可与署名',
  lic.includes('MIT License') && /CC BY 4\.0|Creative Commons Attribution 4\.0/.test(lic) && lic.includes('Flow Compass Traffic Dashboard Benchmark Item'));
const src = read('SOURCES.md');
check('SOURCES.md：声明确定性生成（seed 20261230）、虚构站点、原创与无第三方素材',
  src.includes('20261230') && src.includes('qiannote.example') && src.includes('原创') && src.includes('gen_data.mjs'));

// 末尾还有 3 项文档一致性检查（截图清单、VERIFICATION、README），一并计入总项数
const selfTotal = pass + fail + 3;
const ver = read('VERIFICATION.md');
const readme = read('README.md');
const missShotDoc = SHOTS.filter(s => !ver.includes(s[0])).map(s => s[0]);
check('VERIFICATION.md 列出全部 13 张截图文件名', missShotDoc.length === 0, missShotDoc.join(','));
check('VERIFICATION.md 与实测一致：E2E「104 通过 / 0 失败」、截图 13 张、自检 ' + selfTotal + ' / ' + selfTotal + ' 通过、复现命令',
  ver.includes('104 通过 / 0 失败') && ver.includes('截图 13 张') && ver.includes('**' + selfTotal + ' / ' + selfTotal + '**')
  && ver.includes('node tests/selfcheck.mjs') && ver.includes('e2e_playwright.py'));
check('README.md 导航齐全：自检 ' + selfTotal + ' / ' + selfTotal + '、E2E 104 / 104、快速开始、四张截图引用、MIT 与 CC-BY-4.0 许可声明',
  readme.includes('**' + selfTotal + ' / ' + selfTotal + '**') && readme.includes('104 / 104') && readme.includes('dashboard/index.html')
  && readme.includes('MIT') && readme.includes('CC-BY-4.0') && readme.includes('screenshots/01_desktop_light_default.png')
  && readme.includes('screenshots/02_desktop_dark_default.png') && readme.includes('screenshots/11_mobile_light_default.png')
  && readme.includes('screenshots/05_desktop_channel_social.png'));

console.log('-'.repeat(64));
console.log('自检结果：' + pass + ' 通过 / ' + fail + ' 失败（共 ' + (pass + fail) + ' 项）');
if (fail > 0) {
  console.log('失败项：' + fails.join('；'));
  process.exitCode = 1;
}
