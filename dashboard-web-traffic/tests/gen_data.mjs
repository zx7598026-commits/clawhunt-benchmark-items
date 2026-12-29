// tests/gen_data.mjs —— 确定性生成 assets/traffic-data.json 与 dashboard/js/data.js 镜像（Node ≥ 18，零依赖）
// 用法：node tests/gen_data.mjs   （从题包根目录运行；固定种子 20261230，重复运行逐字节一致）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SEED = 20261230;
const START = Date.UTC(2026, 7, 3); // 2026-08-03
const DAYS = 150;                  // 2026-08-03 → 2026-12-30（含）

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const jit = (range) => 1 + (rnd() * 2 - 1) * range;   // 乘性抖动：1 ± range
const jitAbs = (range) => (rnd() * 2 - 1) * range;    // 加性抖动：± range

const CHANNELS = [
  { id: 'direct',   name: '直接访问', color: '#2563EB', base: 980,  ppv: 2.6, bounce: 0.42, dur: 215, eng: 0.46, conv: 0.021, vpv: 1.42, weekend: 0.95, mix: { desktop: 0.44, mobile: 0.48, tablet: 0.08 } },
  { id: 'search',   name: '自然搜索', color: '#0D9488', base: 1650, ppv: 1.9, bounce: 0.48, dur: 190, eng: 0.36, conv: 0.028, vpv: 1.38, weekend: 0.92, mix: { desktop: 0.36, mobile: 0.58, tablet: 0.06 } },
  { id: 'social',   name: '社交媒体', color: '#D97706', base: 620,  ppv: 1.5, bounce: 0.66, dur: 85,  eng: 0.22, conv: 0.009, vpv: 1.22, weekend: 1.15, mix: { desktop: 0.08, mobile: 0.86, tablet: 0.06 } },
  { id: 'referral', name: '外部引荐', color: '#7C3AED', base: 340,  ppv: 2.1, bounce: 0.45, dur: 175, eng: 0.33, conv: 0.024, vpv: 1.40, weekend: 0.90, mix: { desktop: 0.40, mobile: 0.54, tablet: 0.06 } },
  { id: 'email',    name: '邮件订阅', color: '#DB2777', base: 210,  ppv: 3.1, bounce: 0.30, dur: 330, eng: 0.58, conv: 0.058, vpv: 1.30, weekend: 0.85, mix: { desktop: 0.52, mobile: 0.42, tablet: 0.06 } },
  { id: 'paid',     name: '付费推广', color: '#64748B', base: 520,  ppv: 1.7, bounce: 0.55, dur: 110, eng: 0.27, conv: 0.031, vpv: 1.35, weekend: 0.88, mix: { desktop: 0.30, mobile: 0.64, tablet: 0.06 } },
];
const DEVICES = [
  { id: 'desktop', name: '桌面端' },
  { id: 'mobile', name: '手机' },
  { id: 'tablet', name: '平板' },
];
// 周一…周日的整体活跃系数
const WEEKDAY = [1.06, 1.12, 1.10, 1.06, 0.98, 0.80, 0.84];

// 三个已登记的异常日（图表标注 + 注释列表）
const ANOMALIES = [
  { date: '2026-09-17', kind: 'spike', label: '站外转载带来峰值：社交渠道访问约为平日 2.8 倍' },
  { date: '2026-11-03', kind: 'dip',   label: '站点维护 4 小时：全渠道访问约为平日 0.62 倍' },
  { date: '2026-12-12', kind: 'spike', label: '年度盘点专题 + 邮件推送：邮件渠道约为平日 3.2 倍' },
];
function eventFactor(channelId, dateStr) {
  if (dateStr === '2026-09-17') { if (channelId === 'social') return 2.8; if (channelId === 'direct') return 1.12; return 1.02; }
  if (dateStr === '2026-11-03') return 0.62;
  if (dateStr === '2026-12-12') { if (channelId === 'email') return 3.2; if (channelId === 'direct') return 1.25; if (channelId === 'social') return 1.15; return 1.03; }
  return 1;
}
function isoDay(ms) { return new Date(ms).toISOString().slice(0, 10); }

const daily = [];
for (let i = 0; i < DAYS; i++) {
  const ms = START + i * 86400000;
  const date = isoDay(ms);
  const wd = (new Date(ms).getUTCDay() + 6) % 7; // 0=周一 … 6=周日
  const growth = 0.86 + 0.32 * (i / (DAYS - 1));
  const byChannel = {};
  for (const ch of CHANNELS) {
    const weekend = wd >= 5 ? ch.weekend : 1;
    const visits = Math.max(1, Math.round(ch.base * growth * WEEKDAY[wd] * weekend * eventFactor(ch.id, date) * jit(0.07)));
    const pageviews = Math.max(visits, Math.round(visits * (ch.ppv + jitAbs(0.25))));
    const bounces = Math.min(visits - 1, Math.max(0, Math.round(visits * (ch.bounce + jitAbs(0.04)))));
    const nonBounce = visits - bounces;
    const engaged = Math.min(nonBounce, Math.round(nonBounce * (ch.eng + jitAbs(0.05))));
    const visitors = Math.max(1, Math.round(visits / (ch.vpv + jitAbs(0.06))));
    const conversions = Math.min(engaged, Math.round(visitors * (ch.conv + jitAbs(0.003))));
    const durationSec = Math.round(visits * (ch.dur + jitAbs(18)));
    byChannel[ch.id] = { visitors, visits, pageviews, bounces, durationSec, engaged, conversions };
  }
  daily.push({ date, weekday: wd, byChannel });
}

// 7 × 24 分时权重矩阵（周一…周日 × 0…23 时；全部单元格之和 = 1）
const HOUR_SHAPE = [0.18, 0.10, 0.06, 0.04, 0.05, 0.10, 0.28, 0.62, 0.92, 1.02, 1.05, 1.08, 1.12, 1.04, 0.98, 1.00, 1.06, 1.12, 1.22, 1.38, 1.52, 1.46, 1.18, 0.66];
const rawWeights = [];
let wsum = 0;
for (let d = 0; d < 7; d++) {
  const row = [];
  for (let h = 0; h < 24; h++) {
    let m = 1;
    if (d >= 5 && h < 10) m = 0.72;
    if (d >= 5 && h >= 19) m = 1.18;
    if (d === 4 && h >= 21) m = 1.08; // 周五晚间略高
    const w = HOUR_SHAPE[h] * m;
    row.push(w); wsum += w;
  }
  rawWeights.push(row);
}
const hourlyWeights = rawWeights.map(row => row.map(w => Number((w / wsum).toFixed(6))));
// 把舍入误差补回最大单元格，使总和尽量贴近 1（记录在 note 中）
let cellSum = 0; let maxCell = [0, 0];
for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) { cellSum += hourlyWeights[d][h]; if (hourlyWeights[d][h] > hourlyWeights[maxCell[0]][maxCell[1]]) maxCell = [d, h]; }
const hourlySum = Number(cellSum.toFixed(6));

const PAGES = [
  { path: '/notes/monthly-picks', title: '每月精选 · 2026 年度合辑', share: 0.132 },
  { path: '/', title: '首页', share: 0.118 },
  { path: '/notes/remote-work-gear', title: '远程办公桌搭清单', share: 0.094 },
  { path: '/topics/city-walk', title: '城市漫步专题', share: 0.086 },
  { path: '/notes/pour-over-coffee', title: '手冲咖啡入门：水温与研磨', share: 0.078 },
  { path: '/guides/weekly-review', title: '周复盘模板与示例', share: 0.071 },
  { path: '/notes/autumn-reading-list', title: '秋季书单：12 本', share: 0.063 },
  { path: '/topics/home-kitchen', title: '小厨房改造专题', share: 0.055 },
  { path: '/about', title: '关于栖岸', share: 0.043 },
  { path: '/subscribe', title: '订阅周刊', share: 0.038 },
];

const COHORTS = [
  { label: '10-26 周', start: '2026-10-26', size: 9840,  rates: [100.0, 39.8, 27.1, 21.4, 17.9, 15.2, 13.4, 11.8] },
  { label: '11-02 周', start: '2026-11-02', size: 10520, rates: [100.0, 40.6, 27.6, 21.9, 18.2, 15.6, 13.8, 12.1] },
  { label: '11-09 周', start: '2026-11-09', size: 11160, rates: [100.0, 41.2, 28.3, 22.4, 18.8, 16.1, 14.2, 12.5] },
  { label: '11-16 周', start: '2026-11-16', size: 11780, rates: [100.0, 42.0, 28.9, 23.1, 19.3, 16.6, 14.7, 12.9] },
  { label: '11-23 周', start: '2026-11-23', size: 12040, rates: [100.0, 41.5, 28.5, 22.8, 19.0, 16.3, 14.4, 12.7] },
  { label: '11-30 周', start: '2026-11-30', size: 12610, rates: [100.0, 43.1, 29.8, 23.9, 20.1, 17.3, 15.2, 13.4] },
  { label: '12-07 周', start: '2026-12-07', size: 13150, rates: [100.0, 44.3, 30.6, 24.6, 20.8, 17.9, 15.8, 13.9] },
  { label: '12-14 周', start: '2026-12-14', size: 13880, rates: [100.0, 45.0, 31.2, 25.2, 21.3, 18.4, 16.2, 14.3] },
];

const data = {
  meta: {
    site: '栖岸笔记',
    tagline: '城市生活与个人成长内容社区（虚构）',
    domain: 'qiannote.example',
    startDate: isoDay(START),
    endDate: isoDay(START + (DAYS - 1) * 86400000),
    days: DAYS,
    seed: SEED,
    generator: 'tests/gen_data.mjs',
    windows: [7, 30, 60],
    defaultWindow: 30,
    defaultMetric: 'visits',
    rounding: '四舍五入（0.5 进位）',
    note: '全部为确定性脚本生成的虚构数据，不含任何真实网站、用户或业务信息；daily 按日期升序。',
  },
  channels: CHANNELS.map(c => ({ id: c.id, name: c.name, color: c.color })),
  devices: DEVICES,
  deviceMix: Object.fromEntries(CHANNELS.map(c => [c.id, c.mix])),
  daily,
  hourly: {
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    hours: Array.from({ length: 24 }, (_, h) => h),
    weights: hourlyWeights,
    weightSum: hourlySum,
    note: 'weights[weekday][hour] 为权重，全部单元格之和约为 1；单元格访问次数 = 四舍五入(窗口访问次数 × 权重)。',
  },
  pages: PAGES,
  retention: {
    cohortCount: COHORTS.length,
    days: ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'],
    cohorts: COHORTS,
    note: '按周划分的新访客留存队列；rates[k] 为第 k 天留存率（%，1 位小数），D0 恒为 100.0。',
  },
  anomalies: ANOMALIES,
};

const json = JSON.stringify(data, null, 2) + '\n';
fs.writeFileSync(path.join(ROOT, 'assets', 'traffic-data.json'), json, 'utf8');
const mirror = '// 由 tests/gen_data.mjs 从 assets/traffic-data.json 生成的镜像，请勿手改。\nwindow.TRAFFIC_DATA = ' + JSON.stringify(data) + ';\n';
fs.writeFileSync(path.join(ROOT, 'dashboard', 'js', 'data.js'), mirror, 'utf8');
// 设计变量镜像（由 assets/design-tokens.json 生成 dashboard/js/tokens.js）
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'design-tokens.json'), 'utf8'));
const tokensMirror = '// 由 tests/gen_data.mjs 从 assets/design-tokens.json 生成的镜像，请勿手改。\nwindow.DASH_TOKENS = ' + JSON.stringify(tokens) + ';\n';
fs.writeFileSync(path.join(ROOT, 'dashboard', 'js', 'tokens.js'), tokensMirror, 'utf8');

// 打印摘要供核对
const last30 = daily.slice(-30);
let v = 0, pv = 0, cv = 0, bs = 0;
for (const d of last30) for (const c of CHANNELS) { const x = d.byChannel[c.id]; v += x.visits; pv += x.pageviews; cv += x.conversions; bs += x.bounces; }
console.log('gen ok days=' + daily.length + ' ' + data.meta.startDate + ' → ' + data.meta.endDate);
console.log('last30 visits=' + v + ' pageviews=' + pv + ' conversions=' + cv + ' bounceRate=' + (bs / v * 100).toFixed(2) + '%');
console.log('hourly weightSum=' + hourlySum + ' maxCell=' + JSON.stringify(maxCell));
console.log('bytes json=' + Buffer.byteLength(json) + ' mirror=' + Buffer.byteLength(mirror));
