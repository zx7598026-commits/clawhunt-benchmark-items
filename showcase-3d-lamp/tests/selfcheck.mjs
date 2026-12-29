// 《「拾光」护眼台灯 · 3D 产品展示台》自检脚本（仅用 Node 内置模块，无第三方依赖）
// 用法：node tests/selfcheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(HERE, '..');
const SHOW = path.join(PKG, 'showcase');
const ASSETS = path.join(PKG, 'assets');
let pass = 0, fail = 0;
const fails = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; fails.push(name + (detail ? ' :: ' + detail : '')); console.log('FAIL  ' + name + (detail ? ' :: ' + detail : '')); }
}
function read(p) { return fs.readFileSync(p, 'utf8'); }
const data = JSON.parse(read(path.join(ASSETS, 'product-data.json')));
const tokens = JSON.parse(read(path.join(ASSETS, 'design-tokens.json')));
const js = (n) => read(path.join(SHOW, 'js', n));
const appJs = js('app.js'), sceneJs = js('scene.js'), dataJs = js('data.js'), css = read(path.join(SHOW, 'style.css')), html = read(path.join(SHOW, 'index.html'));
function deepEq(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((v, i) => deepEq(v, b[i]));
  if (typeof a === 'object') { const ka = Object.keys(a), kb = Object.keys(b); return ka.length === kb.length && ka.every((k) => deepEq(a[k], b[k])); }
  return false;
}

// 1. data.js 与唯一数据源 product-data.json 完全一致
{
  const sandbox = { window: {} };
  vm.runInNewContext(dataJs, sandbox);
  ok('data.js 与 product-data.json 深比较一致', deepEq(sandbox.window.SHIGUANG_DATA, data));
  ok('data.js 头部注明由 product-data.json 生成', dataJs.indexOf('product-data.json') >= 0);
}

// 2. 文件清单
{
  const need = ['index.html', 'style.css', 'js/data.js', 'js/math.js', 'js/geometry.js', 'js/renderer.js', 'js/scene.js', 'js/app.js', 'README.md'];
  const missing = need.filter((f) => !fs.existsSync(path.join(SHOW, f)));
  ok('showcase 必备文件齐全（' + need.length + ' 项）', missing.length === 0, missing.join(','));
  const all = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'screenshots') walk(p); } else all.push(e.name); } })(SHOW);
  const badExt = all.filter((f) => /\.(png|jpe?g|gif|webp|bmp|ico|woff2?|ttf|otf|eot)$/i.test(f));
  ok('成品目录无位图与字体文件', badExt.length === 0, badExt.join(','));
}

// 3. 禁用项扫描（成品目录全部文本文件）
{
  const textFiles = ['index.html', 'style.css', 'js/data.js', 'js/math.js', 'js/geometry.js', 'js/renderer.js', 'js/scene.js', 'js/app.js', 'README.md'];
  const allSrc = textFiles.map((f) => ({ f, s: read(path.join(SHOW, f)) }));
  const banned = [
    ['fetch(', /fetch\s*\(/], ['XMLHttpRequest', /XMLHttpRequest/], ['WebSocket', /WebSocket/], ['sendBeacon', /sendBeacon/],
    ['importScripts', /importScripts/], ['EventSource', /EventSource/], ['@import', /@import/], ['@font-face', /@font-face/],
    ['内联 style 属性', /\sstyle\s*=\s*["']/], ['innerHTML', /\.innerHTML\b/], ['document.write', /document\.write\s*\(/],
    ['凭证类字样', /(api[_-]?key|secret|password|access[_-]?token|bearer\s)/i], ['eval(', /\beval\s*\(/], ['new Function', /new\s+Function\s*\(/]
  ];
  for (const [name, re] of banned) {
    const hit = allSrc.filter((x) => re.test(x.s)).map((x) => x.f);
    ok('成品目录无「' + name + '」', hit.length === 0, hit.join(','));
  }
  // 外链：只允许 SVG 命名空间与 favicon 的 xmlns
  const extHit = [];
  for (const { f, s } of allSrc) {
    const urls = s.match(/https?:\/\/[^\s"'<>)]+/g) || [];
    const bad = urls.filter((u) => u !== 'http://www.w3.org/2000/svg');
    if (bad.length) extHit.push(f + ': ' + bad.slice(0, 3).join(' '));
  }
  ok('成品目录无外部链接（仅允许 SVG xmlns）', extHit.length === 0, extHit.join(' | '));
  const htmlUrls = (html.match(/(?:href|src)\s*=\s*"(https?:)?\/\//g) || []);
  ok('index.html 无协议相对 / 绝对外链资源', htmlUrls.length === 0, htmlUrls.join(','));
}

// 4. 脚本加载顺序与界面挂钩
{
  const order = ['js/data.js', 'js/math.js', 'js/geometry.js', 'js/renderer.js', 'js/scene.js', 'js/app.js'];
  const idx = order.map((f) => html.indexOf('src="' + f + '"'));
  ok('index.html 按依赖顺序加载 6 个脚本', idx.every((v, i) => v > 0 && (i === 0 || v > idx[i - 1])), JSON.stringify(idx));
  const ids = ['gl', 'stage', 'hotspots', 'tip', 'tipTitle', 'tipText', 'tipClose', 'fallback', 'colorRow', 'cctRow', 'specGrid', 'lampToggle', 'dimRange', 'dimOut', 'explodeRange', 'explodeOut', 'hotspotToggle', 'viewReset'];
  const miss = ids.filter((id) => html.indexOf('id="' + id + '"') < 0);
  ok('index.html 含 app.js 所需的 ' + ids.length + ' 个挂载点', miss.length === 0, miss.join(','));
  ok('index.html 使用 zh-CN 且声明 viewport', /<html lang="zh-CN">/.test(html) && /name="viewport"/.test(html));
  ok('index.html 有 favicon（data URI，不产生网络请求）', /rel="icon" href="data:image\/svg\+xml,/.test(html));
}

// 5. 设计令牌落地到 style.css
{
  const c = tokens.color;
  const keys = ['bg-top', 'bg-bottom', 'text', 'text-muted', 'accent', 'accent-strong', 'focus-ring', 'ok', 'danger'];
  const miss = keys.filter((k) => css.indexOf(c[k]) < 0);
  ok('style.css 使用 design-tokens 的 ' + keys.length + ' 个颜色值', miss.length === 0, miss.join(','));
  ok('style.css 定义 3 套颜色与 3 档色温的样式', ['moonwhite', 'indigo', 'pine', 'warm', 'neutral', 'cool'].every((k) => css.indexOf(k) >= 0));
  ok('style.css 含响应式断点与减少动效偏好', /@media\s*\(max-width:/.test(css) && /prefers-reduced-motion/.test(css));
}

// 6. 在沙箱里加载几何 / 场景模块，核对尺寸与部件
{
  const sandbox = { window: {}, Math, Float32Array, Uint16Array, Array, Object, Number, String, JSON, isFinite, console };
  sandbox.window = sandbox;
  for (const f of ['math.js', 'geometry.js', 'scene.js']) vm.runInNewContext(js(f), sandbox);
  const S = sandbox.SGScene, M = sandbox.SGM.M4, G = sandbox.SGG;
  const scene = S.createScene(data);
  const top = S.HEAD[1] + 0.06;
  ok('灯罩顶部高度 = 0.42 m（规格 420 mm）', Math.abs(top - 0.42) < 1e-6, String(top));
  ok('灯罩直径 = 0.18 m（规格 Ø180）', Math.abs(data.dimensions.shadeDiameter / 1000 - 0.18) < 1e-9 && scene.geo.shade.positions.some((v, i) => i % 3 === 0 && Math.abs(Math.abs(v) - 0.092) < 1e-6));
  ok('底座直径 = 0.16 m（规格 Ø160）', Math.abs(S.PIVOT[1] - 0.026) < 1e-9 && scene.geo.base.positions.some((v, i) => i % 3 === 0 && Math.abs(Math.abs(v) - 0.08) < 1e-6));
  ok('下灯臂 0.30 m 后倾 22°，末端 ≈ (0, 0.3042, -0.1274)', Math.abs(S.JOINT[1] - 0.3042) < 2e-4 && Math.abs(S.JOINT[2] + 0.1274) < 2e-4, JSON.stringify(S.JOINT));
  ok('上灯臂 0.28 m 前倾 68°，灯罩中心 z ≈ 0.1322', Math.abs(S.HEAD[2] - 0.1322) < 5e-4, String(S.HEAD[2]));
  ok('灯臂截面 22 × 16 mm', Math.abs(scene.geo.lowerArm.positions.reduce((m, v, i) => i % 3 === 0 ? Math.max(m, v) : m, 0) - 0.011) < 1e-9 && Math.abs(scene.geo.lowerArm.positions.reduce((m, v, i) => i % 3 === 2 ? Math.max(m, v) : m, 0) - 0.008) < 1e-9);
  ok('转轴关节半径 17 mm（圆柱半径 0.017）', Math.abs(scene.geo.joint.positions.reduce((m, v, i) => i % 3 === 0 ? Math.max(m, Math.abs(v)) : m, 0) - 0.017) < 1e-6);
  const comps = data.components.map((c) => c.id);
  ok('5 个部件都有独立变换（base/lowerArm/joint/upperArm/head）', comps.length === 5 && comps.every((id, i) => { const a = S.partModel(id, 0), b = S.partModel(id, 1); return a.length === 16 && (id === 'base' ? true : !deepEq(Array.from(a), Array.from(b))); }), comps.join(','));
  const expl = comps.map((id) => S.partModel(id, 1)[13]);
  ok('爆炸视图中下臂 / 关节 / 上臂 / 灯罩依次上移', expl[1] > 0.05 && expl[2] > expl[1] && expl[3] > 0.04 && expl[4] > 0.15, expl.map((v) => v.toFixed(3)).join(','));
  const hs = data.hotspots;
  const world = hs.map((h) => S.hotspotWorld(h.id, 0));
  ok('5 个热点锚点均在台灯包围盒内（0≤x,z≤0.2, 0≤y≤0.42）', world.length === 5 && world.every((p) => Math.abs(p[0]) <= 0.1 && Math.abs(p[2]) <= 0.16 && p[1] >= 0 && p[1] <= 0.42), JSON.stringify(world.map((p) => p.map((v) => +v.toFixed(3)))));
  ok('爆炸时灯罩热点随部件上移', S.hotspotWorld('ring', 1)[1] - S.hotspotWorld('ring', 0)[1] > 0.15);
  ok('geometry.js 生成有效网格（索引不越界、法线已归一）', ['base', 'touch', 'lowerArm', 'joint', 'upperArm', 'shade', 'ring', 'cone', 'floor'].every((k) => { const m = scene.geo[k]; const n = m.positions.length / 3; if (m.normals.length !== m.positions.length || m.indices.length % 3 !== 0) return false; for (let i = 0; i < m.indices.length; i++) if (m.indices[i] >= n) return false; return true; }));
}

// 7. 数学库：透视 / 投影 / 求逆
{
  const sandbox = { window: {}, Math, Float32Array, Array, Number, isFinite };
  sandbox.window = sandbox;
  vm.runInNewContext(js('math.js'), sandbox);
  const M = sandbox.SGM.M4;
  const eye = [0.8, 0.75, 1.5], tgt = [0, 0.2, 0], v = M.lookAt(eye, tgt, [0, 1, 0]);
  const proj = M.perspective(30 * Math.PI / 180, 1.25, 0.05, 30);
  const vp = M.multiply(proj, v);
  const p = M.project(vp, tgt);
  ok('lookAt 目标点投影到画面中心（NDC≈0, w>0）', Math.abs(p[0]) < 1e-5 && Math.abs(p[1]) < 1e-5 && p[3] > 0.5, JSON.stringify(p.map((x) => +x.toFixed(4))));
  const behind = [eye[0] * 2 - tgt[0], eye[1] * 2 - tgt[1], eye[2] * 2 - tgt[2]]; // 相机背后（比 eye 更远离目标）
  const p2 = M.project(vp, behind);
  ok('相机后方点 w ≤ 0（热点会被隐藏）', p2[3] <= 0, String(p2[3]));
  const prod = M.multiply(v, M.invert(v));
  const id = M.identity();
  ok('invert(view) × view = 单位矩阵', Array.from(prod).every((x, i) => Math.abs(x - id[i]) < 1e-5));
  const up = M.transformPoint(M.multiply(M.translate(0, 1.5, 0), M.rotateX(Math.PI / 2)), [0, 1, 0]);
  ok('rotateX(90°) 把 +Y 转到 +Z', Math.abs(up[0]) < 1e-6 && Math.abs(up[1] - 1.5) < 1e-6 && Math.abs(up[2] - 1) < 1e-6, JSON.stringify(up));
}

// 8. 素材：三视图 SVG 含关键尺寸
{
  const svg = read(path.join(ASSETS, 'orthographic-views.svg'));
  ok('三视图 SVG 为 1200×560 且含正/侧/俯三组', /viewBox="0 0 1200 560"/.test(svg) && ['front-view', 'side-view', 'top-view'].every((k) => svg.indexOf(k) >= 0));
  ok('三视图标注 420 / Ø180 / Ø160 / 300 / 280 / 22° / 68°', ['420', 'Ø180', 'Ø160', '300', '280', '22°', '68°'].every((k) => svg.indexOf(k) >= 0));
}

console.log('');
console.log('自检结果：' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) { console.log('失败项：'); fails.forEach((f) => console.log('  - ' + f)); process.exit(1); }
