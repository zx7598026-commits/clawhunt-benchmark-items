(function (global) {
  'use strict';
  function pack(pos, nrm, idx) {
    return { positions: new Float32Array(pos), normals: new Float32Array(nrm), indices: new Uint16Array(idx) };
  }
  // 轴对齐盒体：显式给六面范围，每面独立法线（硬边）
  function box(x0, x1, y0, y1, z0, z1) {
    const pos = [], nrm = [], idx = [];
    function face(corners, n) {
      const base = pos.length / 3;
      for (let i = 0; i < 4; i++) { pos.push(corners[i][0], corners[i][1], corners[i][2]); nrm.push(n[0], n[1], n[2]); }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]);
    face([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], [-1, 0, 0]);
    face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
    face([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], [0, -1, 0]);
    face([[x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]], [0, 0, 1]);
    face([[x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]], [0, 0, -1]);
    return pack(pos, nrm, idx);
  }
  // 绕 Y 轴车削：profile 为 [[r, y], ...]，自下而上；法线由轮廓切线推出 (dy, -dr)
  function lathe(profile, segments) {
    const pos = [], nrm = [], idx = [], seg = segments || 40, n = profile.length;
    const pn = [];
    for (let i = 0; i < n; i++) {
      const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      pn.push([dy / l, -dr / l]);
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= seg; j++) {
        const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = profile[i][0];
        pos.push(r * c, profile[i][1], r * s);
        nrm.push(pn[i][0] * c, pn[i][1], pn[i][0] * s);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = i * (seg + 1) + j, b = a + seg + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return pack(pos, nrm, idx);
  }
  // 圆柱 / 圆台（沿 Y 轴），可选上下盖
  function cylinder(rBottom, rTop, y0, y1, seg, capBottom, capTop) {
    const m = lathe([[rBottom, y0], [rTop, y1]], seg || 36);
    const pos = Array.from(m.positions), nrm = Array.from(m.normals), idx = Array.from(m.indices);
    function cap(r, y, ny) {
      if (r <= 1e-9) return;
      const base = pos.length / 3;
      pos.push(0, y, 0); nrm.push(0, ny, 0);
      const s = seg || 36;
      for (let j = 0; j <= s; j++) {
        const t = (j / s) * Math.PI * 2;
        pos.push(r * Math.cos(t), y, r * Math.sin(t)); nrm.push(0, ny, 0);
      }
      for (let j = 0; j < s; j++) {
        if (ny > 0) idx.push(base, base + 2 + j, base + 1 + j); else idx.push(base, base + 1 + j, base + 2 + j);
      }
    }
    if (capBottom) cap(rBottom, y0, -1);
    if (capTop) cap(rTop, y1, 1);
    return pack(pos, nrm, idx);
  }
  // 圆环（环面），轴线为 Y，平放在 XZ 平面
  function torus(R, r, segR, segr) {
    const pos = [], nrm = [], idx = [], S = segR || 48, T = segr || 12;
    for (let i = 0; i <= S; i++) {
      const u = (i / S) * Math.PI * 2, cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= T; j++) {
        const v = (j / T) * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v);
        const rr = R + r * cv;
        pos.push(rr * cu, r * sv, rr * su);
        nrm.push(cv * cu, sv, cv * su);
      }
    }
    for (let i = 0; i < S; i++) {
      for (let j = 0; j < T; j++) {
        const a = i * (T + 1) + j, b = a + T + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return pack(pos, nrm, idx);
  }
  // 水平面（XZ 平面，y=0），用于地面光斑 / 阴影
  function plane(minX, maxX, minZ, maxZ) {
    return pack([minX, 0, minZ, maxX, 0, minZ, maxX, 0, maxZ, minX, 0, maxZ], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2]);
  }
  // 光锥：上小下大的截锥侧面（无盖），法线水平朝外偏上
  function frustum(rTop, rBottom, yTop, yBottom, seg) {
    const S = seg || 40, pos = [], nrm = [], idx = [], h = yTop - yBottom;
    const slope = (rBottom - rTop) / h, l = Math.hypot(1, slope);
    for (let i = 0; i <= S; i++) {
      const t = (i / S) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      pos.push(rTop * c, yTop, rTop * s); nrm.push(c / l, slope / l, s / l);
      pos.push(rBottom * c, yBottom, rBottom * s); nrm.push(c / l, slope / l, s / l);
    }
    for (let i = 0; i < S; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    return pack(pos, nrm, idx);
  }
  global.SGG = { box: box, lathe: lathe, cylinder: cylinder, torus: torus, plane: plane, frustum: frustum };
})(window);
