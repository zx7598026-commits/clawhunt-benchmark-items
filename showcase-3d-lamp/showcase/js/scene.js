(function (global) {
  'use strict';
  const M4 = global.SGM.M4;
  const G = global.SGG;
  const DEG = Math.PI / 180;
  // 尺寸全部来自 product-data.json（单位 m）：高 0.42、灯罩 Ø0.18、底座 Ø0.16、臂 0.30 + 0.28
  const A1 = -22 * DEG;   // 下灯臂绕 X 后倾 22°
  const A2 = 68 * DEG;    // 上灯臂绕 X 前倾 68°
  const ARM_LEN_LOWER = 0.30;
  const ARM_LEN_UPPER = 0.28;
  const BASE_R = 0.08;
  const BASE_H = 0.026;
  const PIVOT = [0, BASE_H, -0.015];
  const DIR1 = [0, Math.cos(A1), Math.sin(A1)];
  const DIR2 = [0, Math.cos(A2), Math.sin(A2)];
  const JOINT = [PIVOT[0], PIVOT[1] + DIR1[1] * ARM_LEN_LOWER, PIVOT[2] + DIR1[2] * ARM_LEN_LOWER];
  const HEAD = [0, 0.36, JOINT[2] + DIR2[2] * ARM_LEN_UPPER]; // 灯罩局部 y=0 在世界 0.36，顶 0.36+0.06=0.42
  const HEAD_Z = HEAD[2];
  const LED_Y = 0.004;
  function sc(v, k) { return [v[0] * k, v[1] * k, v[2] * k]; }
  const EXPLODE = {
    base: [0, 0, 0],
    lowerArm: sc(DIR1, 0.07),
    joint: sc(DIR1, 0.11),
    upperArm: sc(DIR2, 0.15),
    head: [0, 0.19, 0.06]
  };
  function buildGeometry() {
    return {
      base: G.lathe([[BASE_R, 0], [BASE_R, 0.015], [0.077, 0.022], [0.068, BASE_H], [0, BASE_H]], 48),
      touch: G.box(-0.022, 0.022, 0.0245, 0.0295, 0.056, 0.066),
      lowerArm: G.box(-0.011, 0.011, 0.0, ARM_LEN_LOWER, -0.008, 0.008),
      joint: G.cylinder(0.017, 0.017, -0.013, 0.013, 32, true, true),
      upperArm: G.box(-0.011, 0.011, 0.0, ARM_LEN_UPPER, -0.008, 0.008),
      shade: G.lathe([[0.090, 0], [0.092, 0.006], [0.090, 0.020], [0.078, 0.040], [0.050, 0.054], [0.020, 0.060], [0, 0.060]], 56),
      ring: G.torus(0.066, 0.006, 64, 10),
      cone: G.frustum(0.070, 0.25, 0.365, 0.0, 48),
      floor: G.plane(-0.9, 0.9, -0.9, 0.9)
    };
  }
  function partModel(id, t) {
    const e = sc(EXPLODE[id], t);
    if (id === 'base') return M4.translate(e[0], e[1], e[2]);
    if (id === 'lowerArm') return M4.multiply(M4.translate(PIVOT[0] + e[0], PIVOT[1] + e[1], PIVOT[2] + e[2]), M4.rotateX(A1));
    if (id === 'joint') return M4.multiply(M4.translate(JOINT[0] + e[0], JOINT[1] + e[1], JOINT[2] + e[2]), M4.rotateZ(-Math.PI / 2));
    if (id === 'upperArm') return M4.multiply(M4.translate(JOINT[0] + e[0], JOINT[1] + e[1], JOINT[2] + e[2]), M4.rotateX(A2));
    return M4.translate(HEAD[0] + e[0], HEAD[1] + e[1], HEAD[2] + e[2]);
  }
  function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function scale3(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  // 各部件热点锚点（爆炸 t=0 时的世界坐标）；爆炸时随所属部件偏移
  function hotspotWorld(id, t) {
    if (id === 'ring') return add3([HEAD[0], HEAD[1] + LED_Y, HEAD[2]], sc(EXPLODE.head, t));
    if (id === 'joint') return add3([JOINT[0] + 0.02, JOINT[1], JOINT[2]], sc(EXPLODE.joint, t));
    if (id === 'touch') return [0, 0.030, 0.072];
    if (id === 'base') return [-0.058, 0.018, -0.04];
    if (id === 'upperArm') return add3([0, 0.3417, -0.0347], sc(EXPLODE.upperArm, t));
    return [0, 0, 0];
  }
  function createScene(data) {
    const geo = buildGeometry();
    const colorById = {};
    (data.colors || []).forEach(function (c) { colorById[c.id] = c; });
    const cctById = {};
    (data.cctPresets || []).forEach(function (c) { cctById[c.id] = c; });
  
    function mats(colorId, cctId, lampOn, dimK, ringOn) {
      const c = colorById[colorId] || (data.colors || [])[0];
      const cct = cctById[cctId] || (data.cctPresets || [])[0];
      const lc = cct ? cct.rgb : [1, 0.9, 0.8];
      const body = { color: c ? c.body : [0.8, 0.8, 0.8], spec: 0.35 };
      const accent = { color: c ? c.accent : [0.7, 0.6, 0.5], spec: 0.45 };
      const lamp = lampOn ? Math.max(0.05, Math.min(1, dimK == null ? 0.8 : dimK)) : 0;
      const rim = { color: ringOn ? [0.5, 0.5, 0.55] : [0.62, 0.62, 0.66], spec: 0.5,
        emissive: [lc[0] * 1.0 * lamp, lc[1] * 1.0 * lamp, lc[2] * 1.0 * lamp] };
      const strip = { color: [0.30, 0.32, 0.36], spec: 0.6,
        emissive: [lc[0] * 0.55 * lamp, lc[1] * 0.55 * lamp, lc[2] * 0.55 * lamp] };
      return { body: body, accent: accent, ring: rim, strip: strip, lampColor: lc, lampOn: lampOn ? 1 : 0, lampK: lamp };
    }
  
    function draw(r, st, viewProj, camPos) {
      const t = Math.max(0, Math.min(1, st.explode || 0));
      const m = mats(st.colorId, st.cctId, st.lampOn, st.dim, st.ringOn);
      const headModel = partModel('head', t);
      const headOff = sc(EXPLODE.head, t);
      const lampPos = [HEAD[0] + headOff[0], HEAD[1] + LED_Y - 0.01 + headOff[1], HEAD[2] + headOff[2]];
      const lc = m.lampColor;
      const lampColor = [lc[0] * m.lampK * 0.9, lc[1] * m.lampK * 0.9, lc[2] * m.lampK * 0.9];
  
      // 地面光斑 / 接触阴影（半透明，置于最底层）
      r.drawFloor(geo.floor, viewProj, [HEAD[0] + headOff[0], HEAD[2] + headOff[2]], lc, m.lampK);
      // 光锥（仅开灯时）
      if (m.lampOn) {
        const coneModel = M4.translate(HEAD[0] + headOff[0], 0, HEAD[2] + headOff[2]);
        r.drawGlow(geo.cone, coneModel, viewProj, camPos, lc, 0.07 * (0.3 + 0.7 * m.lampK) * (1 - 0.6 * t));
      }
      // 底座 + 触控条
      r.drawSolid(geo.base, partModel('base', t), viewProj, camPos, m.body, lampPos, lampColor);
      r.drawSolid(geo.touch, partModel('base', t), viewProj, camPos, m.strip, lampPos, lampColor);
      // 下灯臂 / 转轴 / 上灯臂
      r.drawSolid(geo.lowerArm, partModel('lowerArm', t), viewProj, camPos, m.body, lampPos, lampColor);
      r.drawSolid(geo.joint, partModel('joint', t), viewProj, camPos, m.accent, lampPos, lampColor);
      r.drawSolid(geo.upperArm, partModel('upperArm', t), viewProj, camPos, m.body, lampPos, lampColor);
      // 灯罩 + 环形 LED
      r.drawSolid(geo.shade, headModel, viewProj, camPos, m.body, lampPos, lampColor);
      r.drawSolid(geo.ring, M4.multiply(headModel, M4.translate(0, LED_Y, 0)), viewProj, camPos, m.ring, lampPos, lampColor);
      return { lampPos: lampPos };
    }
  
    return { draw: draw, geo: geo, hotspotWorld: hotspotWorld, HEAD: HEAD, JOINT: JOINT, PIVOT: PIVOT, EXPLODE: EXPLODE };
  }
  global.SGScene = { createScene: createScene, hotspotWorld: hotspotWorld, partModel: partModel, HEAD: HEAD, JOINT: JOINT, PIVOT: PIVOT, EXPLODE: EXPLODE, A1: A1, A2: A2 };
})(window);
