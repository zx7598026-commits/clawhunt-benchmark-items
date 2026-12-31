/* 弦月唱片行 · 黑胶夜市 2027 · 设计稿像素级复刻
 * 纯逻辑（栅格、筛选、时间表、票务、几何、格式化）不依赖 DOM，末尾 module.exports 导出供 verify.mjs 复算。
 */
const DATA = {"brand":{"name":"弦月唱片行","en":"XIANYUE RECORDS","studio":"折线事务所（虚构设计工作室）","note":"全套活动、阵容、摊位、票务与场地均为虚构演示数据。"},"meta":{"event":"黑胶夜市 2027","en":"VINYL NIGHT MARKET 2027","dates":"2027.05.15 — 05.16","daysLabel":"周六 · 周日","venue":"滨江旧纱厂 3 号仓","venueNote":"虚构场地 · 江边旧厂房改造","hours":"每日 13:00 – 22:00","slogan":"把唱针放下去，让夜市转起来","ticker":["黑胶夜市 2027","8 组现场演出","12 个摊位","两日通票","滨江旧纱厂 3 号仓","每日 13:00–22:00","弦月唱片行 主办"],"pinned":"扫码入场 · 现场领取手环","year":2027},"stages":[{"id":"main","name":"主舞台","en":"MAIN STAGE","colorKey":"coral"},{"id":"terrace","name":"露台舞台","en":"TERRACE STAGE","colorKey":"mint"}],"days":[{"id":"sat","label":"周六","date":"2027-05-15","short":"SAT"},{"id":"sun","label":"周日","date":"2027-05-16","short":"SUN"}],"lineup":[{"id":"a01","name":"雾岛电台","genre":"氛围电子","stage":"main","day":"sat","start":"13:30","end":"15:00","origin":"雾岛","blurb":"用老式收音机的噪声铺出一片海雾。","colorKey":"coral"},{"id":"a02","name":"蓝盐三重奏","genre":"爵士三重奏","stage":"main","day":"sat","start":"16:00","end":"17:30","origin":"盐湾","blurb":"钢琴、贝斯与鼓刷的三重对话。","colorKey":"yellow"},{"id":"a03","name":"月台十四","genre":"合成器流行","stage":"main","day":"sat","start":"19:00","end":"20:30","origin":"旧港","blurb":"站台广播长大的少年，把末班车写成了副歌。","colorKey":"violet"},{"id":"a04","name":"慢车司机","genre":"慢摇民谣","stage":"terrace","day":"sat","start":"20:30","end":"21:30","origin":"雪岭","blurb":"一把木吉他，车速永远不超过四十。","colorKey":"mint"},{"id":"a05","name":"北纬三十度","genre":"后摇","stage":"main","day":"sun","start":"14:00","end":"15:30","origin":"北纬镇","blurb":"没有主唱，只有越走越远的吉他。","colorKey":"violet"},{"id":"a06","name":"猫眼石小组","genre":"城市放克","stage":"terrace","day":"sun","start":"15:30","end":"16:30","origin":"猫眼巷","blurb":"贝斯线像猫一样在巷子里绕来绕去。","colorKey":"yellow"},{"id":"a07","name":"珊瑚噪点","genre":"噪音实验","stage":"terrace","day":"sun","start":"17:00","end":"18:00","origin":"珊瑚湾","blurb":"把海边的电流声接进合成器。","colorKey":"mint"},{"id":"a08","name":"夜航船","genre":"梦幻流行","stage":"main","day":"sun","start":"18:30","end":"20:00","origin":"夜航码头","blurb":"压缩过的海浪声与一整面颤音墙。","colorKey":"coral"}],"vendors":[{"id":"v01","stall":"A01","name":"月纹黑胶社","category":"黑胶","specialty":"日版七寸单曲与试听台"},{"id":"v02","stall":"A02","name":"沟槽档案","category":"黑胶","specialty":"二手爵士原版与清洗服务"},{"id":"v03","stall":"A03","name":"转速三十三","category":"黑胶","specialty":"独立厂牌现货与定制封套"},{"id":"v04","stall":"B01","name":"深烘夜车","category":"咖啡","specialty":"手冲单品与冷萃罐"},{"id":"v05","stall":"B02","name":"唱片与拿铁","category":"咖啡","specialty":"唱片主题特调拿铁"},{"id":"v06","stall":"B03","name":"盐汽水吧","category":"咖啡","specialty":"气泡美式与海盐苏打"},{"id":"v07","stall":"C01","name":"折页印刷所","category":"印刷","specialty":"孔版印刷海报与现场小志"},{"id":"v08","stall":"C02","name":"铅字回响","category":"印刷","specialty":"活版字母与布面印章"},{"id":"v09","stall":"C03","name":"墨迹地图","category":"印刷","specialty":"丝网印刷帆布袋"},{"id":"v10","stall":"D01","name":"蜡线与针","category":"手作","specialty":"黑胶周边布袋与唱片垫"},{"id":"v11","stall":"D02","name":"月相陶作","category":"手作","specialty":"月相杯垫与陶制唱片镇"},{"id":"v12","stall":"D03","name":"针脚唱片柜","category":"手作","specialty":"十二寸唱片收纳箱"}],"vendorCategories":["黑胶","咖啡","印刷","手作"],"tickets":[{"id":"t1","name":"早鸟单日票","price":128,"perTier":4,"perks":["单日入场手环 ×1","夜市导览折页 ×1","全场摊位通用"]},{"id":"t2","name":"双日通票","price":228,"perTier":4,"perks":["双日入场手环 ×1","主舞台前排区优先入场","两日时间表折页 ×1"]},{"id":"t3","name":"黑胶收藏套票","price":388,"perTier":4,"perks":["双日入场手环 ×1","限量黑胶合辑 12 寸 ×1","纪念月相唱片垫 ×1","主舞台前排区优先入场"]}],"orderRules":{"minPerTier":0,"maxPerTier":4,"discountThreshold":500,"discountAmount":40,"currency":"¥"},"schedule":{"sat":[{"start":"13:30","end":"15:00","stage":"main","act":"a01"},{"start":"16:00","end":"17:30","stage":"main","act":"a02"},{"start":"19:00","end":"20:30","stage":"main","act":"a03"},{"start":"20:30","end":"21:30","stage":"terrace","act":"a04"}],"sun":[{"start":"14:00","end":"15:30","stage":"main","act":"a05"},{"start":"15:30","end":"16:30","stage":"terrace","act":"a06"},{"start":"17:00","end":"18:00","stage":"terrace","act":"a07"},{"start":"18:30","end":"20:00","stage":"main","act":"a08"}]},"faq":[{"q":"门票包含什么？","a":"三档票均为入场手环：早鸟单日票限单日；双日通票可两日入场并优先进入主舞台前排区；黑胶收藏套票另含限量黑胶合辑与纪念唱片垫，需在入口处凭票根领取。"},{"q":"现场可以用现金吗？","a":"摊位与票务处均支持虚构的「弦月券」与扫码支付；现金仅在三号仓入口的兑换亭可用。"},{"q":"可以带孩子来吗？","a":"可以。每日 18:00 前为全年龄时段，之后主舞台音量会调高，建议少年观众在露台舞台一侧活动。"},{"q":"下雨会取消吗？","a":"活动在室内三号仓举行，露台舞台遇雨会移到仓内东侧副舞台，演出时间不变，以现场公告与官方账号为准。"},{"q":"买的唱片可以寄存吗？","a":"入口处设有寄存处，每日 13:00–22:00 开放，凭手环免费寄存三件以内；贵重唱片建议自行携带。"},{"q":"如何转票？","a":"未激活的手环可在票务处由持票人换取新的凭条一次，已激活或已领取权益的票不予更换。"}]};

const HERO_GEOM = {
  view: [640, 640],
  vinyl: { cx: 248, cy: 320, rOuter: 232, rLabel: 74, grooveRings: [200, 172, 144, 116], grooveStroke: 1.5, holeR: 7 },
  orbit: { cx: 248, cy: 320, r: 296, angleDeg: 24, dotR: 10 },
  moon: { cx: 486, cy: 142, r: 58, maskCx: 504, maskCy: 132, maskR: 46 }
};

function round(n, digits) {
  const p = Math.pow(10, digits);
  return Math.round((n + Number.EPSILON) * p) / p;
}

function colX(i) { return 96 + 106 * i; }
function spanW(n) { return 106 * n - 24; }

function filterLineup(lineup, opts) {
  const stage = opts && opts.stage ? opts.stage : "all";
  const day = opts && opts.day ? opts.day : "all";
  return lineup.filter(function (item) {
    if (stage !== "all" && item.stage !== stage) return false;
    if (day !== "all" && item.day !== day) return false;
    return true;
  });
}

function filterVendors(vendors, category) {
  if (!category || category === "all") return vendors.slice();
  return vendors.filter(function (v) { return v.category === category; });
}

function buildSchedule(data, day) {
  const list = (data.schedule && data.schedule[day]) || [];
  const rows = list.map(function (row) {
    const act = data.lineup.find(function (a) { return a.id === row.act; });
    const stage = data.stages.find(function (s) { return s.id === row.stage; });
    return {
      start: row.start, end: row.end, stage: row.stage,
      stageName: stage ? stage.name : row.stage,
      stageColor: stage ? stage.colorKey : "coral",
      act: row.act, actName: act ? act.name : row.act,
      genre: act ? act.genre : "",
      colorKey: act ? act.colorKey : "coral"
    };
  });
  rows.sort(function (a, b) { return a.start.localeCompare(b.start) || a.stage.localeCompare(b.stage); });
  return {
    day: day,
    rows: rows,
    count: rows.length,
    main: rows.filter(function (r) { return r.stage === "main"; }).length,
    terrace: rows.filter(function (r) { return r.stage === "terrace"; }).length
  };
}

function clampQty(qty, rules) {
  const n = Math.floor(Number(qty) || 0);
  if (n < rules.minPerTier) return rules.minPerTier;
  if (n > rules.maxPerTier) return rules.maxPerTier;
  return n;
}

function computeOrder(tiers, quantities, rules) {
  const lines = [];
  let count = 0;
  let subtotal = 0;
  tiers.forEach(function (t, i) {
    const qty = clampQty(quantities && quantities[i] !== undefined ? quantities[i] : 0, rules);
    const sub = t.price * qty;
    lines.push({ id: t.id, name: t.name, price: t.price, qty: qty, subtotal: sub });
    count += qty;
    subtotal += sub;
  });
  const discount = subtotal >= rules.discountThreshold && subtotal > 0 ? rules.discountAmount : 0;
  return { lines: lines, count: count, subtotal: subtotal, discount: discount, total: subtotal - discount };
}

function formatMoney(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? "-" : "";
  const s = String(Math.abs(v));
  let out = "";
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ",";
    out += s[i];
  }
  return sign + "¥" + out;
}

function orbitPoint(geom, angleDeg) {
  const rad = angleDeg * Math.PI / 180;
  return {
    x: round(geom.orbit.cx + geom.orbit.r * Math.cos(rad), 2),
    y: round(geom.orbit.cy - geom.orbit.r * Math.sin(rad), 2)
  };
}

function vinylOuter(geom) {
  const v = geom.vinyl;
  return { cx: v.cx, cy: v.cy, r: v.rOuter, left: v.cx - v.rOuter, top: v.cy - v.rOuter, right: v.cx + v.rOuter, bottom: v.cy + v.rOuter };
}

const engine = {
  DATA: DATA,
  HERO_GEOM: HERO_GEOM,
  colX: colX,
  spanW: spanW,
  filterLineup: filterLineup,
  filterVendors: filterVendors,
  buildSchedule: buildSchedule,
  computeOrder: computeOrder,
  clampQty: clampQty,
  formatMoney: formatMoney,
  orbitPoint: orbitPoint,
  vinylOuter: vinylOuter
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = engine;
}

/* ---------- 界面驱动（不参与复算；仅在浏览器中运行） ---------- */
if (typeof document !== "undefined") {
  (function () {
    const $ = function (id) { return document.getElementById(id); };
    const D = DATA;
    const state = { stage: "all", day: "all", vendor: "all", scheduleDay: "sat", qty: [0, 0, 0], faqOpen: 0 };

    const els = {
      lineupGrid: $("lineup-grid"), lineupCount: $("lineup-count"), lineupEmpty: $("lineup-empty"),
      lineupReset: $("lineup-reset"),
      vendorGrid: $("vendor-grid"), vendorCount: $("vendor-count"), vendorEmpty: $("vendor-empty"),
      scheduleTabs: $("schedule-tabs"), schedulePanel: $("schedule-panel"), scheduleCount: $("schedule-count"),
      ticketGrid: $("ticket-grid"), orderCount: $("order-count"), orderSubtotal: $("order-subtotal"),
      orderDiscount: $("order-discount"), orderTotal: $("order-total"), btnClear: $("btn-clear"),
      faqList: $("faq-list")
    };

    const lineupCards = {};
    const vendorCards = {};
    const tierUi = [];

    function esc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function stageName(id) {
      const s = D.stages.find(function (x) { return x.id === id; });
      return s ? s.name : id;
    }
    function dayLabel(id) {
      const d = D.days.find(function (x) { return x.id === id; });
      return d ? d.label : id;
    }

    /* ---------- 阵容 ---------- */
    function buildLineup() {
      D.lineup.forEach(function (act, i) {
        const art = document.createElement("article");
        art.className = "card lineup-card";
        art.setAttribute("data-id", act.id);
        art.setAttribute("data-stage", act.stage);
        art.setAttribute("data-day", act.day);
        art.innerHTML =
          '<div class="card-top">' +
            '<span class="idx mono">' + (i + 1 < 10 ? "0" : "") + (i + 1) + '</span>' +
            '<span class="stage-dot dot-' + act.colorKey + '" aria-hidden="true"></span>' +
          '</div>' +
          '<h3>' + esc(act.name) + '</h3>' +
          '<p class="tag-row"><span class="tag">' + esc(act.genre) + '</span></p>' +
          '<hr class="rule">' +
          '<p class="mono time-line">' + dayLabel(act.day) + ' ' + act.start + '–' + act.end + '</p>' +
          '<p class="meta-line">' + stageName(act.stage) + ' · 来自' + esc(act.origin) + '</p>' +
          '<p class="blurb">' + esc(act.blurb) + '</p>';
        art.setAttribute("aria-label", act.name + "，" + act.genre + "，" + stageName(act.stage) + "，" + dayLabel(act.day) + " " + act.start + " 至 " + act.end);
        els.lineupGrid.appendChild(art);
        lineupCards[act.id] = art;
      });
    }

    function renderLineup() {
      const list = filterLineup(D.lineup, { stage: state.stage, day: state.day });
      const visible = {};
      list.forEach(function (a) { visible[a.id] = true; });
      D.lineup.forEach(function (a) {
        lineupCards[a.id].hidden = !visible[a.id];
      });
      els.lineupCount.textContent = "显示 " + list.length + " / " + D.lineup.length + " 组";
      els.lineupEmpty.hidden = list.length > 0;
      const chips = document.querySelectorAll("#lineup-filters .chip");
      for (let i = 0; i < chips.length; i++) {
        const c = chips[i];
        const group = c.getAttribute("data-group");
        const val = c.getAttribute("data-value");
        const active = group === "stage" ? state.stage === val : state.day === val;
        c.setAttribute("aria-pressed", active ? "true" : "false");
      }
    }

    /* ---------- 摊位 ---------- */
    function buildVendors() {
      D.vendors.forEach(function (v) {
        const art = document.createElement("article");
        art.className = "card vendor-card";
        art.setAttribute("data-id", v.id);
        art.setAttribute("data-category", v.category);
        art.innerHTML =
          '<div class="card-top">' +
            '<span class="stall mono">' + esc(v.stall) + '</span>' +
            '<span class="cat">' + esc(v.category) + '</span>' +
          '</div>' +
          '<h3>' + esc(v.name) + '</h3>' +
          '<p class="blurb">' + esc(v.specialty) + '</p>' +
          '<p class="mono stall-line">STALL ' + esc(v.stall) + ' · ' + esc(v.category) + '</p>';
        art.setAttribute("aria-label", v.stall + " " + v.name + "，" + v.category + "摊位，" + v.specialty);
        els.vendorGrid.appendChild(art);
        vendorCards[v.id] = art;
      });
    }

    function renderVendors() {
      const list = filterVendors(D.vendors, state.vendor);
      const visible = {};
      list.forEach(function (v) { visible[v.id] = true; });
      D.vendors.forEach(function (v) {
        vendorCards[v.id].hidden = !visible[v.id];
      });
      els.vendorCount.textContent = "显示 " + list.length + " / " + D.vendors.length + " 个摊位";
      els.vendorEmpty.hidden = list.length > 0;
      const chips = document.querySelectorAll("#vendor-filters .chip");
      for (let i = 0; i < chips.length; i++) {
        chips[i].setAttribute("aria-pressed", chips[i].getAttribute("data-value") === state.vendor ? "true" : "false");
      }
    }

    /* ---------- 时间表 ---------- */
    function renderSchedule() {
      const s = buildSchedule(D, state.scheduleDay);
      const tabs = els.scheduleTabs.querySelectorAll('[role="tab"]');
      for (let i = 0; i < tabs.length; i++) {
        const on = tabs[i].getAttribute("data-day") === state.scheduleDay;
        tabs[i].setAttribute("aria-selected", on ? "true" : "false");
        tabs[i].tabIndex = on ? 0 : -1;
      }
      let html = "";
      D.stages.forEach(function (st) {
        const rows = s.rows.filter(function (r) { return r.stage === st.id; });
        html += '<div class="schedule-col" role="group" aria-label="' + esc(st.name) + '">' +
          '<h3 class="stage-title"><span class="stage-dot dot-' + st.colorKey + '" aria-hidden="true"></span>' + esc(st.name) + ' <span class="mono stage-en">' + esc(st.en) + '</span></h3>';
        rows.forEach(function (r) {
          html += '<div class="slot">' +
            '<span class="mono slot-time">' + r.start + "–" + r.end + '</span>' +
            '<span class="slot-bar bar-' + r.stageColor + '" aria-hidden="true"></span>' +
            '<span class="slot-act">' + esc(r.actName) + '</span>' +
            '<span class="slot-genre">' + esc(r.genre) + '</span>' +
            '</div>';
        });
        html += '</div>';
      });
      els.schedulePanel.innerHTML = html;
      els.schedulePanel.setAttribute("aria-labelledby", "tab-" + state.scheduleDay);
      els.scheduleCount.textContent = dayLabel(state.scheduleDay) + "共 " + s.count + " 场：主舞台 " + s.main + " 场，露台舞台 " + s.terrace + " 场";
    }

    /* ---------- 票务 ---------- */
    function buildTickets() {
      D.tickets.forEach(function (t, i) {
        const art = document.createElement("article");
        art.className = "card ticket-card";
        art.setAttribute("data-id", t.id);
        let perks = "";
        t.perks.forEach(function (p) { perks += '<li><span aria-hidden="true">✓</span> ' + esc(p) + '</li>'; });
        art.innerHTML =
          '<span class="ticket-mark mark-' + i + '" aria-hidden="true"></span>' +
          '<h3>' + esc(t.name) + '</h3>' +
          '<p class="price"><span class="mono price-num">' + formatMoney(t.price) + '</span><span class="price-unit">/ 张 · 限购 ' + t.perTier + ' 张</span></p>' +
          '<ul class="perks">' + perks + '</ul>' +
          '<div class="stepper" role="group" aria-label="' + esc(t.name) + '数量">' +
            '<button type="button" class="step-btn" data-act="dec" aria-label="减少一张' + esc(t.name) + '">−</button>' +
            '<output class="step-val mono" aria-live="polite">0</output>' +
            '<button type="button" class="step-btn" data-act="inc" aria-label="增加一张' + esc(t.name) + '">＋</button>' +
            '<span class="line-sub mono"></span>' +
          '</div>';
        els.ticketGrid.appendChild(art);
        tierUi.push({
          card: art,
          qtyEl: art.querySelector(".step-val"),
          subEl: art.querySelector(".line-sub"),
          dec: art.querySelector('[data-act="dec"]'),
          inc: art.querySelector('[data-act="inc"]')
        });
        art.querySelector('[data-act="dec"]').addEventListener("click", function () { setQty(i, state.qty[i] - 1); });
        art.querySelector('[data-act="inc"]').addEventListener("click", function () { setQty(i, state.qty[i] + 1); });
      });
    }

    function setQty(i, value) {
      state.qty[i] = clampQty(value, D.orderRules);
      renderOrder();
    }

    function renderOrder() {
      const o = computeOrder(D.tickets, state.qty, D.orderRules);
      o.lines.forEach(function (line, i) {
        tierUi[i].qtyEl.textContent = String(line.qty);
        tierUi[i].subEl.textContent = "小计 " + formatMoney(line.subtotal);
        tierUi[i].dec.disabled = line.qty <= D.orderRules.minPerTier;
        tierUi[i].inc.disabled = line.qty >= D.orderRules.maxPerTier;
      });
      els.orderCount.textContent = "票数 " + o.count + " 张";
      els.orderSubtotal.textContent = formatMoney(o.subtotal);
      els.orderDiscount.textContent = o.discount > 0 ? "−" + formatMoney(o.discount) : "−¥0";
      els.orderTotal.textContent = formatMoney(o.total);
      els.orderTotal.setAttribute("data-total", String(o.total));
    }

    function clearOrder() {
      state.qty = [0, 0, 0];
      renderOrder();
    }

    /* ---------- FAQ ---------- */
    function buildFaq() {
      D.faq.forEach(function (f, i) {
        const wrap = document.createElement("div");
        wrap.className = "faq-item";
        const qid = "faq-q-" + (i + 1);
        const pid = "faq-a-" + (i + 1);
        wrap.innerHTML =
          '<h3 class="faq-h">' +
            '<button type="button" class="faq-btn" id="' + qid + '" aria-expanded="false" aria-controls="' + pid + '">' +
              '<span>' + esc(f.q) + '</span><span class="faq-mark" aria-hidden="true">+</span>' +
            '</button>' +
          '</h3>' +
          '<div class="faq-panel" id="' + pid + '" role="region" aria-labelledby="' + qid + '" hidden><p>' + esc(f.a) + '</p></div>';
        els.faqList.appendChild(wrap);
        const btn = wrap.querySelector(".faq-btn");
        btn.addEventListener("click", function () {
          state.faqOpen = state.faqOpen === i ? -1 : i;
          renderFaq();
        });
      });
    }

    function renderFaq() {
      const items = els.faqList.querySelectorAll(".faq-item");
      for (let i = 0; i < items.length; i++) {
        const open = state.faqOpen === i;
        const btn = items[i].querySelector(".faq-btn");
        const panel = items[i].querySelector(".faq-panel");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.querySelector(".faq-mark").textContent = open ? "−" : "+";
        panel.hidden = !open;
        items[i].classList.toggle("is-open", open);
      }
    }

    /* ---------- 绑定 ---------- */
    function bindChips(selector, handler) {
      const chips = document.querySelectorAll(selector + " .chip");
      for (let i = 0; i < chips.length; i++) {
        chips[i].addEventListener("click", function () {
          handler(chips[i].getAttribute("data-group") || "vendor", chips[i].getAttribute("data-value"));
        });
      }
    }

    function bind() {
      bindChips("#lineup-filters", function (group, value) {
        if (group === "stage") state.stage = value;
        else state.day = value;
        renderLineup();
      });
      els.lineupReset.addEventListener("click", function () {
        state.stage = "all";
        state.day = "all";
        renderLineup();
      });
      bindChips("#vendor-filters", function (group, value) {
        state.vendor = value;
        renderVendors();
      });
      els.scheduleTabs.addEventListener("click", function (ev) {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[role="tab"]') : null;
        if (!btn) return;
        state.scheduleDay = btn.getAttribute("data-day");
        renderSchedule();
      });
      els.scheduleTabs.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
        const tabs = Array.prototype.slice.call(els.scheduleTabs.querySelectorAll('[role="tab"]'));
        const idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        const next = ev.key === "ArrowRight" ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
        ev.preventDefault();
        state.scheduleDay = tabs[next].getAttribute("data-day");
        renderSchedule();
        tabs[next].focus();
      });
      els.btnClear.addEventListener("click", clearOrder);
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") {
          if (state.faqOpen >= 0) {
            const items = els.faqList.querySelectorAll(".faq-btn");
            if (items[state.faqOpen]) items[state.faqOpen].focus();
          }
        }
      });
    }

    buildLineup();
    buildVendors();
    buildTickets();
    buildFaq();
    bind();
    renderLineup();
    renderVendors();
    renderSchedule();
    renderOrder();
    renderFaq();
  })();
}
