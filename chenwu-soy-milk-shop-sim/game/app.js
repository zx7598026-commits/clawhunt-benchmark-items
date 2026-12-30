/* 晨雾豆浆铺 · app.js — 纯静态经营模拟游戏（无外链、无网络请求、无浏览器存储） */
(function () {
  "use strict";

  // 以下三份数据分别与 assets/products.json、events.json、rules.json 逐字段一致（由 verify.mjs 比对）
  var PRODUCTS = [{"id":"p01","name":"现磨豆浆","category":"豆饮","unitCost":1,"priceMin":3,"priceMax":6,"prepMin":1,"weight":5,"unlockRep":0,"note":"店里的招牌，清晨现磨，出餐最快。"},{"id":"p02","name":"原味豆花","category":"豆饮","unitCost":2,"priceMin":4,"priceMax":8,"prepMin":2,"weight":4,"unlockRep":0,"note":"咸甜自选，街坊常点。"},{"id":"p03","name":"油条","category":"面点","unitCost":2,"priceMin":4,"priceMax":8,"prepMin":2,"weight":4,"unlockRep":0,"note":"现炸酥脆，配豆浆最受欢迎。"},{"id":"p04","name":"茶叶蛋","category":"小食","unitCost":1,"priceMin":2,"priceMax":6,"prepMin":1,"weight":3,"unlockRep":0,"note":"提前卤好，出餐不占灶台。"},{"id":"p05","name":"葱油拌面","category":"面点","unitCost":4,"priceMin":8,"priceMax":14,"prepMin":4,"weight":3,"unlockRep":50,"note":"口碑达到 50 后解锁，制作耗时较长。"},{"id":"p06","name":"鲜肉包","category":"面点","unitCost":3,"priceMin":6,"priceMax":10,"prepMin":3,"weight":4,"unlockRep":50,"note":"口碑达到 50 后解锁，早餐主力。"},{"id":"p07","name":"韭菜盒子","category":"面点","unitCost":2,"priceMin":5,"priceMax":9,"prepMin":3,"weight":3,"unlockRep":55,"note":"口碑达到 55 后解锁。"},{"id":"p08","name":"饭团","category":"主食","unitCost":3,"priceMin":6,"priceMax":10,"prepMin":2,"weight":3,"unlockRep":55,"note":"口碑达到 55 后解锁，适合赶时间的上班族。"},{"id":"p09","name":"米浆","category":"豆饮","unitCost":1,"priceMin":3,"priceMax":7,"prepMin":1,"weight":3,"unlockRep":60,"note":"口碑达到 60 后解锁。"},{"id":"p10","name":"豆腐脑","category":"豆饮","unitCost":2,"priceMin":4,"priceMax":8,"prepMin":2,"weight":3,"unlockRep":60,"note":"口碑达到 60 后解锁。"},{"id":"p11","name":"手抓饼","category":"面点","unitCost":3,"priceMin":6,"priceMax":10,"prepMin":3,"weight":3,"unlockRep":65,"note":"口碑达到 65 后解锁。"},{"id":"p12","name":"南瓜粥","category":"主食","unitCost":2,"priceMin":4,"priceMax":8,"prepMin":2,"weight":3,"unlockRep":70,"note":"口碑达到 70 后解锁。"}];
  var EVENTS = [{"id":"e01","name":"晴天","footfallPct":110,"extraCost":0,"repBonus":0,"note":"天气晴好，出门吃早餐的人多一点。"},{"id":"e02","name":"小雨","footfallPct":85,"extraCost":0,"repBonus":0,"note":"小雨淅沥，街上的行人变少了。"},{"id":"e03","name":"早高峰","footfallPct":130,"extraCost":0,"repBonus":0,"note":"附近写字楼上班族集中出门，客流上涨 30%。"},{"id":"e04","name":"周末集市","footfallPct":125,"extraCost":0,"repBonus":0,"note":"街角有周末集市，客流上涨 25%。"},{"id":"e05","name":"学校放假","footfallPct":75,"extraCost":0,"repBonus":0,"note":"附近学校放假，学生客流减少。"},{"id":"e06","name":"网红探店","footfallPct":140,"extraCost":0,"repBonus":3,"note":"探店视频小火一把，客流上涨 40%，当日口碑额外 +3。"},{"id":"e07","name":"食安抽检","footfallPct":100,"extraCost":15,"repBonus":0,"note":"临时抽检，需要支付 15 元检测费。"},{"id":"e08","name":"原料涨价","footfallPct":100,"extraCost":10,"repBonus":0,"note":"豆子与面粉进价波动，当日额外成本 10 元。"},{"id":"e09","name":"台风预警","footfallPct":65,"extraCost":0,"repBonus":0,"note":"台风预警，街上行人稀少。"},{"id":"e10","name":"社区团购日","footfallPct":120,"extraCost":5,"repBonus":0,"note":"社区团购带来团客，客流转好，但需分摊 5 元物料。"},{"id":"e11","name":"设备维修","footfallPct":100,"extraCost":20,"repBonus":0,"note":"磨浆机临时维修，当日额外成本 20 元。"},{"id":"e12","name":"平常一天","footfallPct":100,"extraCost":0,"repBonus":0,"note":"没有特别的事，客流按常规计算。"}];
  var RULES = {"version":"1.0.0","note":"晨雾豆浆铺数值规则（全部整数运算，结果可手算复现）。","dayCount":30,"baseCustomers":40,"rentPerDay":30,"capacityMinutes":180,"repMin":0,"repMax":100,"repStart":50,"repGoodDelta":1,"repStockoutDelta":-2,"repIdleDelta":-1,"appealMinPct":120,"appealMaxPct":60,"maxBuyPerProduct":30,"defaultSeed":20260101,"difficulties":{"easy":{"name":"轻松模式","startCash":300,"goal":1200,"startRep":55},"standard":{"name":"标准模式","startCash":200,"goal":1500,"startRep":50},"hard":{"name":"挑战模式","startCash":150,"goal":1800,"startRep":45}},"defaultDifficulty":"standard","ratings":[{"grade":"S","title":"街坊传奇","ratioMin":1.6},{"grade":"A","title":"口碑名店","ratioMin":1.2},{"grade":"B","title":"站稳脚跟","ratioMin":1},{"grade":"C","title":"勉强糊口","ratioMin":0}],"formulas":{"eventIndex":"(day * 5 + seed) % 12","customers":"floor(baseCustomers * event.footfallPct / 100 * (50 + rep) / 100)","appealPct":"round(120 - 60 * (price - priceMin) / (priceMax - priceMin))","potentialDemand":"floor(customers * weight / totalWeight * appealPct / 100)","production":"按商品 id 顺序，每款可制作份数 = floor(剩余产能分钟 / prepMin)，销量 = min(库存, 潜在需求, 可制作份数)","revenue":"sum(sold * price)","dayProfit":"revenue - rentPerDay - event.extraCost - 当日采购成本","cashEnd":"cashStart - 当日采购成本 + revenue - rentPerDay - event.extraCost","repChange":"无上架商品：-1；任一商品潜在需求 > 库存：-2；否则有销量：+1；再叠加事件 repBonus，并钳制在 [0,100]","rating":"比率 = 最终资金 / goal；比率 ≥ 1.6 为 S，≥ 1.2 为 A，≥ 1.0 为 B，否则 C；第 30 天前资金 < 0 立即破产（输）"},"spoilage":"当日未售出的备货在结算后清零（早餐讲究新鲜，不支持跨天库存）。"};

  var PMAP = {};
  for (var pi = 0; pi < PRODUCTS.length; pi++) PMAP[PRODUCTS[pi].id] = PRODUCTS[pi];

  /* ---------- Pure simulation logic ---------- */
  function eventForDay(day, seed) {
    var len = EVENTS.length;
    var idx = ((day * 5 + seed) % len + len) % len;
    return EVENTS[idx];
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function appealPct(product, price) {
    var p = clamp(Number(price), product.priceMin, product.priceMax);
    var ratio = (p - product.priceMin) / (product.priceMax - product.priceMin);
    return Math.round(RULES.appealMinPct - (RULES.appealMinPct - RULES.appealMaxPct) * ratio);
  }

  function customersFor(event, rep) {
    return Math.floor(RULES.baseCustomers * event.footfallPct / 100 * (50 + rep) / 100);
  }

  function unlockedProducts(rep) {
    var out = [];
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].unlockRep <= rep) out.push(PRODUCTS[i]);
    }
    return out;
  }

  function settleDay(input) {
    var event = eventForDay(input.day, input.seed);
    var rep = input.rep;
    var customers = customersFor(event, rep);
    var active = [];
    var totalWeight = 0;
    for (var i = 0; i < PRODUCTS.length; i++) {
      var pr = PRODUCTS[i];
      if (input.onSale && input.onSale[pr.id] && pr.unlockRep <= rep) {
        active.push(pr);
        totalWeight += pr.weight;
      }
    }
    var rows = [];
    var revenue = 0;
    var totalSold = 0;
    var remainingMinutes = RULES.capacityMinutes;
    var anyStockout = false;
    if (totalWeight > 0) {
      for (var k = 0; k < active.length; k++) {
        var p = active[k];
        var price = clamp(Number(input.prices && input.prices[p.id] !== undefined ? input.prices[p.id] : p.priceMin), p.priceMin, p.priceMax);
        var appeal = appealPct(p, price);
        var potential = Math.floor(customers * p.weight / totalWeight * appeal / 100);
        var stock = Math.max(0, Math.floor(Number(input.stocks && input.stocks[p.id]) || 0));
        var cap = Math.floor(remainingMinutes / p.prepMin);
        var sold = Math.min(stock, potential, cap);
        remainingMinutes -= sold * p.prepMin;
        var rev = sold * price;
        revenue += rev;
        totalSold += sold;
        var stockout = potential > stock;
        if (stockout) anyStockout = true;
        rows.push({
          id: p.id, name: p.name, potential: potential, sold: sold, revenue: rev,
          price: price, appeal: appeal, stock: stock, stockout: stockout
        });
      }
    }
    var repBase;
    if (totalWeight === 0) repBase = RULES.repIdleDelta;
    else if (anyStockout) repBase = RULES.repStockoutDelta;
    else if (totalSold > 0) repBase = RULES.repGoodDelta;
    else repBase = RULES.repIdleDelta;
    var repDelta = repBase + (event.repBonus || 0);
    var newRep = clamp(rep + repDelta, RULES.repMin, RULES.repMax);
    var rent = RULES.rentPerDay;
    var eventCost = event.extraCost;
    var purchaseCost = Number(input.purchaseCost) || 0;
    var profit = revenue - rent - eventCost - purchaseCost;
    var newCash = input.cash + revenue - rent - eventCost;
    return {
      day: input.day, event: event, customers: customers, totalWeight: totalWeight,
      rows: rows, totalSold: totalSold, revenue: revenue, rent: rent, eventCost: eventCost,
      purchaseCost: purchaseCost, profit: profit, repBase: repBase, repDelta: repDelta,
      repBefore: rep, newRep: newRep, newCash: newCash
    };
  }

  function ratingFor(cash, goal) {
    if (cash < 0) {
      return { grade: "—", title: "破产歇业", win: false, bankrupt: true, ratio: cash / goal };
    }
    var ratio = cash / goal;
    var picked = RULES.ratings[RULES.ratings.length - 1];
    for (var i = 0; i < RULES.ratings.length; i++) {
      if (ratio >= RULES.ratings[i].ratioMin) {
        picked = RULES.ratings[i];
        break;
      }
    }
    return { grade: picked.grade, title: picked.title, win: ratio >= 1, bankrupt: false, ratio: ratio };
  }

  /* ---------- Utilities ---------- */
  var state = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function yuan(n) {
    var sign = n < 0 ? "-" : "";
    return sign + "¥" + Math.abs(Math.round(n));
  }
  function signed(n) {
    return (n > 0 ? "+" : "") + n;
  }
  function announce(text) {
    var el = $("phase-announce");
    if (el) el.textContent = text;
  }

  function difficulty() {
    return RULES.difficulties[state.difficulty] || RULES.difficulties[RULES.defaultDifficulty];
  }

  /* ---------- Game setup ---------- */
  function startGame(diffId) {
    var d = RULES.difficulties[diffId] || RULES.difficulties[RULES.defaultDifficulty];
    state = {
      difficulty: diffId,
      seed: RULES.defaultSeed,
      day: 1,
      phase: "purchase",
      cash: d.startCash,
      rep: d.startRep,
      stocks: {},
      prices: {},
      onSale: {},
      tempBuy: {},
      purchaseCost: 0,
      history: [],
      logs: [],
      lastSettle: null
    };
    for (var i = 0; i < PRODUCTS.length; i++) {
      var p = PRODUCTS[i];
      state.stocks[p.id] = 0;
      state.prices[p.id] = p.priceMin;
      state.onSale[p.id] = true;
      state.tempBuy[p.id] = 0;
    }
    $("screen-title").hidden = true;
    $("screen-end").hidden = true;
    $("screen-game").hidden = false;
    renderAll();
    announce("游戏开始：第 1 天，采购备货阶段。");
  }

  /* ---------- Rendering ---------- */
  function renderHud() {
    var d = difficulty();
    $("day-label").textContent = "第 " + state.day + " / " + RULES.dayCount + " 天";
    $("cash-label").textContent = yuan(state.cash);
    $("cash-label").className = "hud-value " + (state.cash < 0 ? "neg" : "");
    $("rep-label").textContent = state.rep + " / 100";
    $("rep-progress").value = state.rep;
    $("goal-label").textContent = yuan(d.goal);
    var event = eventForDay(state.day, state.seed);
    $("event-name").textContent = event.name;
    $("event-effect").textContent = "客流 " + event.footfallPct + "% · 额外成本 " + yuan(event.extraCost) + (event.repBonus ? " · 口碑奖励 +" + event.repBonus : "");
    $("event-note").textContent = event.note;
    var steps = ["purchase", "pricing", "settle"];
    for (var i = 0; i < steps.length; i++) {
      var el = $("step-" + steps[i]);
      if (steps[i] === state.phase) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    }
    $("phase-purchase").hidden = state.phase !== "purchase";
    $("phase-pricing").hidden = state.phase !== "pricing";
    $("phase-settle").hidden = state.phase !== "settle";
  }

  function renderPurchase() {
    var unlocked = unlockedProducts(state.rep);
    var html = "";
    for (var i = 0; i < PRODUCTS.length; i++) {
      var p = PRODUCTS[i];
      if (p.unlockRep > state.rep) {
        html += '<tr class="is-locked"><td>' + esc(p.name) + '</td><td class="num">¥' + p.unitCost + '</td><td colspan="2" class="lock-note">口碑达到 ' + p.unlockRep + " 解锁（当前 " + state.rep + "）</td></tr>";
        continue;
      }
      var qty = state.tempBuy[p.id] || 0;
      html += '<tr>' +
        '<td>' + esc(p.name) + ' <span class="small muted">· ' + esc(p.category) + '</span></td>' +
        '<td class="num">¥' + p.unitCost + '</td>' +
        '<td><input type="number" id="buy-' + p.id + '" min="0" max="' + RULES.maxBuyPerProduct + '" step="1" value="' + qty + '" aria-label="' + esc(p.name) + ' 备货数量（0 到 ' + RULES.maxBuyPerProduct + '）"></td>' +
        '<td class="num">¥<span id="sub-' + p.id + '">' + (qty * p.unitCost) + '</span></td>' +
      '</tr>';
    }
    $("purchase-body").innerHTML = html;
    updatePurchaseTotals();
    void unlocked;
  }

  function updatePurchaseTotals() {
    var unlocked = unlockedProducts(state.rep);
    var total = 0;
    for (var i = 0; i < unlocked.length; i++) {
      var p = unlocked[i];
      var input = $("buy-" + p.id);
      var qty = input ? parseInt(input.value, 10) : 0;
      if (!isFinite(qty) || qty < 0) qty = 0;
      if (qty > RULES.maxBuyPerProduct) qty = RULES.maxBuyPerProduct;
      if (input && String(qty) !== input.value) input.value = qty;
      state.tempBuy[p.id] = qty;
      var sub = qty * p.unitCost;
      total += sub;
      var subEl = $("sub-" + p.id);
      if (subEl) subEl.textContent = String(sub);
    }
    var remaining = state.cash - total;
    $("purchase-total").textContent = yuan(total);
    $("purchase-remaining").textContent = yuan(remaining);
    var hint = $("purchase-hint");
    var next = $("btn-to-price");
    if (total > state.cash) {
      hint.textContent = "预算不足：采购合计 " + yuan(total) + " 超过当前资金 " + yuan(state.cash) + "，请减少备货。";
      hint.className = "phase-hint";
      next.disabled = true;
    } else {
      hint.textContent = "当前清单共 " + countStock() + " 份备货，花费 " + yuan(total) + "；确认后进入定价上架。";
      hint.className = "phase-hint info";
      next.disabled = false;
    }
  }

  function countStock() {
    var n = 0;
    var unlocked = unlockedProducts(state.rep);
    for (var i = 0; i < unlocked.length; i++) n += state.tempBuy[unlocked[i].id] || 0;
    return n;
  }

  function renderPricing() {
    var unlocked = unlockedProducts(state.rep);
    var html = "";
    for (var i = 0; i < unlocked.length; i++) {
      var p = unlocked[i];
      var on = state.onSale[p.id] !== false;
      var price = state.prices[p.id] !== undefined ? state.prices[p.id] : p.priceMin;
      html += '<tr>' +
        '<td><input type="checkbox" id="chk-' + p.id + '"' + (on ? " checked" : "") + ' aria-label="' + esc(p.name) + ' 上架"></td>' +
        '<td>' + esc(p.name) + ' <span class="small muted">· ' + esc(p.category) + '</span></td>' +
        '<td class="num">¥' + p.unitCost + '</td>' +
        '<td><input type="number" id="price-' + p.id + '" min="' + p.priceMin + '" max="' + p.priceMax + '" step="1" value="' + price + '" aria-label="' + esc(p.name) + ' 售价（' + p.priceMin + ' 到 ' + p.priceMax + ' 元）"></td>' +
        '<td>吸引力 <strong id="appeal-' + p.id + '">' + appealPct(p, price) + '%</strong> <span class="small muted">（区间 ' + p.priceMin + '–' + p.priceMax + '）</span></td>' +
        '<td class="num">' + (state.stocks[p.id] || 0) + ' 份</td>' +
      '</tr>';
    }
    $("pricing-body").innerHTML = html;
    updatePricingSummary();
  }

  function updatePricingSummary() {
    var unlocked = unlockedProducts(state.rep);
    var onCount = 0;
    var stockCount = 0;
    var zeroStock = [];
    var badPrice = false;
    for (var i = 0; i < unlocked.length; i++) {
      var p = unlocked[i];
      var chk = $("chk-" + p.id);
      var input = $("price-" + p.id);
      var on = chk ? chk.checked : true;
      state.onSale[p.id] = on;
      var price = input ? parseInt(input.value, 10) : p.priceMin;
      if (!isFinite(price)) price = p.priceMin;
      var clamped = clamp(price, p.priceMin, p.priceMax);
      if (input && String(clamped) !== input.value) input.value = clamped;
      state.prices[p.id] = clamped;
      var appealEl = $("appeal-" + p.id);
      if (appealEl) appealEl.textContent = appealPct(p, clamped) + "%";
      if (on) {
        onCount += 1;
        stockCount += state.stocks[p.id] || 0;
        if ((state.stocks[p.id] || 0) === 0) zeroStock.push(p.name);
      }
    }
    $("onsale-count").textContent = String(onCount);
    $("stock-count").textContent = String(stockCount);
    var hint = $("pricing-hint");
    var btn = $("btn-to-settle");
    if (onCount === 0) {
      hint.textContent = "请至少上架 1 款商品，否则无法开始营业。";
      hint.className = "phase-hint";
      btn.disabled = true;
    } else {
      var extra = zeroStock.length ? " 提示：上架商品中「" + zeroStock.join("、") + "」库存为 0，今日不会售出且会被记为缺货。" : "";
      hint.textContent = "已上架 " + onCount + " 款，库存合计 " + stockCount + " 份；售价均在允许区间内。" + extra;
      hint.className = "phase-hint info";
      btn.disabled = false;
    }
  }

  function renderSettle() {
    var r = state.lastSettle;
    if (!r) return;
    $("settle-profit").textContent = yuan(r.profit);
    $("settle-profit").className = r.profit < 0 ? "neg" : "pos";
    $("settle-cash").textContent = yuan(r.newCash);
    $("settle-cash").className = r.newCash < 0 ? "neg" : "";
    var summary = [
      ["今日事件", r.event.name + "（客流 " + r.event.footfallPct + "%）"],
      ["顾客数", r.customers + " 人"],
      ["营收", yuan(r.revenue)],
      ["当日采购", yuan(r.purchaseCost)],
      ["租金", yuan(r.rent)],
      ["事件额外成本", yuan(r.eventCost)],
      ["今日利润", yuan(r.profit)],
      ["口碑变化", r.repBefore + " → " + r.newRep + "（" + signed(r.repDelta) + "）"],
      ["结算后资金", yuan(r.newCash)]
    ];
    var sumHtml = "";
    for (var s = 0; s < summary.length; s++) {
      sumHtml += "<li><span class=\"small muted\">" + esc(summary[s][0]) + "</span><strong>" + esc(summary[s][1]) + "</strong></li>";
    }
    $("settle-summary").innerHTML = sumHtml;
    var html = "";
    for (var i = 0; i < r.rows.length; i++) {
      var row = r.rows[i];
      var status;
      if (row.stockout) status = "缺货 " + (row.potential - row.stock) + " 份";
      else if (row.potential === 0) status = "无需求";
      else if (row.sold === row.potential) status = "售罄";
      else status = "未售完";
      html += '<tr>' +
        '<td>' + esc(row.name) + '</td>' +
        '<td class="num">' + row.potential + '</td>' +
        '<td class="num">' + row.sold + '</td>' +
        '<td class="num">' + yuan(row.revenue) + '</td>' +
        '<td' + (row.stockout ? ' class="neg"' : "") + '>' + status + '</td>' +
      '</tr>';
    }
    if (!r.rows.length) html = '<tr><td colspan="5" class="small muted">今日没有上架商品，没有销量。</td></tr>';
    $("settle-body").innerHTML = html;
    var hint = $("settle-hint");
    var btn = $("btn-next-day");
    if (state.cash < 0) {
      hint.textContent = "资金为负（" + yuan(state.cash) + "），铺子撑不住了，点击查看最终结果。";
      hint.className = "phase-hint";
      btn.textContent = "查看最终结果";
    } else if (state.day >= RULES.dayCount) {
      hint.textContent = "第 30 天营业结束，点击查看 30 天总结与评级。";
      hint.className = "phase-hint info";
      btn.textContent = "查看最终评级";
    } else {
      hint.textContent = "结算完成：卖出 " + r.totalSold + " 份，利润 " + yuan(r.profit) + "。未售出的备货已清零。";
      hint.className = "phase-hint info";
      btn.textContent = "下一天 →";
    }
  }

  function chartSvgEmpty(message) {
    return '<svg viewBox="0 0 420 200" aria-hidden="true" focusable="false"><text class="chart-empty" x="210" y="104" text-anchor="middle">' + esc(message) + "</text></svg>";
  }

  function renderCharts() {
    var hist = state.history;
    if (!hist.length) {
      $("chart-cash").innerHTML = chartSvgEmpty("完成第 1 天营业后显示资金走势");
      $("chart-sales").innerHTML = chartSvgEmpty("完成第 1 天营业后显示每日销量");
      return;
    }
    var W = 420, H = 200, left = 46, right = 16, top = 18, bottom = 32;
    var plotW = W - left - right, plotH = H - top - bottom;
    // Cash line chart
    var minC = 0, maxC = 100;
    for (var i = 0; i < hist.length; i++) {
      minC = Math.min(minC, hist[i].cash);
      maxC = Math.max(maxC, hist[i].cash);
    }
    var span = maxC - minC || 1;
    function xAt(i) { return hist.length === 1 ? left + plotW / 2 : left + (plotW * i) / (hist.length - 1); }
    function yAt(v) { return top + plotH - ((v - minC) / span) * plotH; }
    var pts = [];
    var dots = "";
    for (var k = 0; k < hist.length; k++) {
      var x = Math.round(xAt(k));
      var y = Math.round(yAt(hist[k].cash));
      pts.push(x + "," + y);
      dots += '<circle class="chart-dot" cx="' + x + '" cy="' + y + '" r="3"></circle>';
    }
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" aria-hidden="true" focusable="false">';
    svg += '<line class="chart-axis" x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + (H - bottom) + '"></line>';
    svg += '<line class="chart-axis" x1="' + left + '" y1="' + (H - bottom) + '" x2="' + (W - right) + '" y2="' + (H - bottom) + '"></line>';
    svg += '<text class="chart-label" x="' + (left - 6) + '" y="' + (top + 4) + '" text-anchor="end">' + maxC + "</text>";
    svg += '<text class="chart-label" x="' + (left - 6) + '" y="' + (H - bottom + 4) + '" text-anchor="end">' + minC + "</text>";
    svg += '<polyline class="chart-line" points="' + pts.join(" ") + '"></polyline>';
    svg += dots;
    svg += '<text class="chart-label" x="' + left + '" y="' + (H - 8) + '">第 1 天</text>';
    svg += '<text class="chart-label" x="' + (W - right) + '" y="' + (H - 8) + '" text-anchor="end">第 ' + hist[hist.length - 1].day + " 天</text>";
    svg += '<text class="chart-value" x="' + (W - right) + '" y="' + (top + 2) + '" text-anchor="end">' + yuan(hist[hist.length - 1].cash) + "</text>";
    svg += "</svg>";
    $("chart-cash").innerHTML = svg;

    // Sales bar chart
    var maxS = 1;
    for (var m = 0; m < hist.length; m++) maxS = Math.max(maxS, hist[m].sales);
    var band = plotW / hist.length;
    var barW = Math.min(30, Math.max(4, band * 0.6));
    var bsvg = '<svg viewBox="0 0 ' + W + " " + H + '" aria-hidden="true" focusable="false">';
    bsvg += '<line class="chart-axis" x1="' + left + '" y1="' + (H - bottom) + '" x2="' + (W - right) + '" y2="' + (H - bottom) + '"></line>';
    for (var n = 0; n < hist.length; n++) {
      var bh = Math.max(1, Math.round((hist[n].sales / maxS) * plotH));
      var bx = Math.round(left + band * n + (band - barW) / 2);
      var by = H - bottom - bh;
      bsvg += '<rect class="chart-bar" x="' + bx + '" y="' + by + '" width="' + Math.round(barW) + '" height="' + bh + '" rx="3"></rect>';
      if (hist.length <= 12 || n === hist.length - 1 || n === 0) {
        bsvg += '<text class="chart-value" x="' + Math.round(bx + barW / 2) + '" y="' + (by - 4) + '" text-anchor="middle">' + hist[n].sales + "</text>";
      }
    }
    bsvg += '<text class="chart-label" x="' + left + '" y="' + (H - 8) + '">第 1 天</text>';
    bsvg += '<text class="chart-label" x="' + (W - right) + '" y="' + (H - 8) + '" text-anchor="end">第 ' + hist[hist.length - 1].day + ' 天</text>';
    bsvg += "</svg>";
    $("chart-sales").innerHTML = bsvg;
  }

  function renderLogs() {
    var list = $("log-list");
    var empty = $("log-empty");
    if (!state.logs.length) {
      list.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    var html = "";
    for (var i = 0; i < state.logs.length; i++) {
      var l = state.logs[i];
      html += '<li class="log-item">' +
        '<span class="log-day">第 ' + l.day + ' 天</span>' +
        '<span>' + esc(l.event) + '</span>' +
        '<span>客流 <strong>' + l.customers + '</strong></span>' +
        '<span>销量 <strong>' + l.sales + '</strong></span>' +
        '<span>营收 <strong>' + yuan(l.revenue) + '</strong></span>' +
        '<span class="' + (l.profit < 0 ? "neg" : "pos") + '">利润 <strong>' + yuan(l.profit) + '</strong></span>' +
        '<span>资金 <strong>' + yuan(l.cash) + '</strong></span>' +
      '</li>';
    }
    list.innerHTML = html;
  }

  function renderAll() {
    renderHud();
    if (state.phase === "purchase") renderPurchase();
    else if (state.phase === "pricing") renderPricing();
    else renderSettle();
    renderCharts();
    renderLogs();
  }

  /* ---------- Actions ---------- */
  function confirmPurchase() {
    updatePurchaseTotals();
    if ($("btn-to-price").disabled) return;
    var total = 0;
    var unlocked = unlockedProducts(state.rep);
    for (var i = 0; i < unlocked.length; i++) {
      var p = unlocked[i];
      var qty = state.tempBuy[p.id] || 0;
      state.stocks[p.id] = qty;
      total += qty * p.unitCost;
    }
    state.purchaseCost = total;
    state.cash -= total;
    state.phase = "pricing";
    renderAll();
    announce("已确认采购，花费 " + yuan(total) + "，进入定价上架阶段。");
    $("phase-pricing").scrollIntoView({ block: "nearest" });
  }

  function settleNow() {
    updatePricingSummary();
    if ($("btn-to-settle").disabled) return;
    var result = settleDay({
      day: state.day,
      seed: state.seed,
      rep: state.rep,
      cash: state.cash,
      stocks: state.stocks,
      prices: state.prices,
      onSale: state.onSale,
      purchaseCost: state.purchaseCost
    });
    state.lastSettle = result;
    state.cash = result.newCash;
    state.rep = result.newRep;
    state.phase = "settle";
    for (var i = 0; i < PRODUCTS.length; i++) {
      state.stocks[PRODUCTS[i].id] = 0;
      state.tempBuy[PRODUCTS[i].id] = 0;
    }
    state.history.push({
      day: state.day, event: result.event.name, customers: result.customers,
      revenue: result.revenue, profit: result.profit, sales: result.totalSold,
      cash: result.newCash, rep: result.newRep
    });
    state.logs.unshift({
      day: state.day, event: result.event.name, customers: result.customers,
      revenue: result.revenue, profit: result.profit, sales: result.totalSold,
      cash: result.newCash, rep: result.newRep
    });
    renderAll();
    announce("第 " + state.day + " 天结算完成：营收 " + yuan(result.revenue) + "，利润 " + yuan(result.profit) + "，资金 " + yuan(result.newCash) + "。");
    $("phase-settle").scrollIntoView({ block: "nearest" });
  }

  function nextDay() {
    if (state.cash < 0 || state.day >= RULES.dayCount) {
      showEnd();
      return;
    }
    state.day += 1;
    state.phase = "purchase";
    state.purchaseCost = 0;
    state.lastSettle = null;
    renderAll();
    announce("进入第 " + state.day + " 天：采购备货阶段。");
    $("screen-game").scrollIntoView({ block: "start" });
  }

  function showEnd() {
    var d = difficulty();
    var rating = ratingFor(state.cash, d.goal);
    $("end-grade").textContent = rating.bankrupt ? "破产" : rating.grade;
    $("end-title").textContent = rating.bankrupt ? "铺子没能撑下去" : rating.title;
    var reason;
    if (rating.bankrupt) {
      reason = "第 " + state.day + " 天结算后资金为负（" + yuan(state.cash) + "），经营提前结束。";
    } else {
      reason = "30 天结束：最终资金 " + yuan(state.cash) + "，目标 " + yuan(d.goal) + "，达成率 " + Math.round(rating.ratio * 100) + "%。" +
        (rating.win ? "评级 " + rating.grade + "（" + rating.title + "），挑战成功。" : "未达目标线，再试一次吧。");
    }
    $("end-reason").textContent = reason;
    var totalRevenue = 0, totalProfit = 0;
    for (var i = 0; i < state.history.length; i++) {
      totalRevenue += state.history[i].revenue;
      totalProfit += state.history[i].profit;
    }
    var stats = [
      ["最终资金", yuan(state.cash)],
      ["目标资金", yuan(d.goal)],
      ["达成率", Math.round(rating.ratio * 100) + "%"],
      ["经营天数", state.day + " / " + RULES.dayCount],
      ["累计营收", yuan(totalRevenue)],
      ["累计利润", yuan(totalProfit)],
      ["最终口碑", state.rep + " / 100"]
    ];
    var html = "";
    for (var s = 0; s < stats.length; s++) {
      html += "<div><dt>" + esc(stats[s][0]) + "</dt><dd>" + esc(stats[s][1]) + "</dd></div>";
    }
    $("end-stats").innerHTML = html;
    $("screen-game").hidden = true;
    $("screen-end").hidden = false;
    $("btn-restart").focus();
  }

  /* ---------- Help dialog ---------- */
  var helpTrigger = null;

  function openHelp(trigger) {
    helpTrigger = trigger || null;
    $("help-dialog").hidden = false;
    $("btn-help-close").focus();
  }

  function closeHelp() {
    $("help-dialog").hidden = true;
    if (helpTrigger && document.body.contains(helpTrigger)) helpTrigger.focus();
    else $("btn-help").focus();
  }

  /* ---------- Init ---------- */
  function updateDifficultyNote() {
    var id = $("sel-difficulty").value;
    var d = RULES.difficulties[id];
    $("title-difficulty-note").textContent = d.name + "：初始资金 " + yuan(d.startCash) + " · 初始口碑 " + d.startRep + " · 目标资金 " + yuan(d.goal) + "。";
  }

  function init() {
    var sel = $("sel-difficulty");
    var opts = "";
    var keys = Object.keys(RULES.difficulties);
    for (var i = 0; i < keys.length; i++) {
      var d = RULES.difficulties[keys[i]];
      opts += '<option value="' + keys[i] + '"' + (keys[i] === RULES.defaultDifficulty ? " selected" : "") + ">" + esc(d.name) + "</option>";
    }
    sel.innerHTML = opts;
    updateDifficultyNote();
    sel.addEventListener("change", updateDifficultyNote);
    $("btn-start").addEventListener("click", function () { startGame(sel.value); });
    $("btn-rules").addEventListener("click", function () { openHelp($("btn-rules")); });
    $("btn-end-rules").addEventListener("click", function () { openHelp($("btn-end-rules")); });
    $("btn-help").addEventListener("click", function () { openHelp($("btn-help")); });
    $("btn-help-close").addEventListener("click", closeHelp);
    $("help-dialog").addEventListener("click", function (ev) {
      if (ev.target === $("help-dialog")) closeHelp();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !$("help-dialog").hidden) closeHelp();
    });

    var themeBtn = $("btn-theme");
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var dark = root.getAttribute("data-theme") === "dark";
      root.setAttribute("data-theme", dark ? "light" : "dark");
      themeBtn.setAttribute("aria-pressed", dark ? "false" : "true");
      themeBtn.textContent = dark ? "深色" : "浅色";
      themeBtn.setAttribute("aria-label", dark ? "切换到深色主题" : "切换到浅色主题");
    });

    $("purchase-body").addEventListener("input", updatePurchaseTotals);
    $("btn-to-price").addEventListener("click", confirmPurchase);

    $("pricing-body").addEventListener("change", updatePricingSummary);
    $("pricing-body").addEventListener("input", updatePricingSummary);
    $("btn-to-settle").addEventListener("click", settleNow);

    $("btn-next-day").addEventListener("click", nextDay);

    $("btn-restart").addEventListener("click", function () {
      $("screen-end").hidden = true;
      $("screen-title").hidden = false;
      $("btn-start").focus();
    });
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {
      PRODUCTS: PRODUCTS,
      EVENTS: EVENTS,
      RULES: RULES,
      eventForDay: eventForDay,
      appealPct: appealPct,
      customersFor: customersFor,
      unlockedProducts: unlockedProducts,
      settleDay: settleDay,
      ratingFor: ratingFor
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
