(function (global) {
  'use strict';
  const VS_SOLID = [
    'attribute vec3 aPos;',
    'attribute vec3 aNormal;',
    'uniform mat4 uModel;',
    'uniform mat4 uViewProj;',
    'uniform mat3 uNormalMat;',
    'varying vec3 vWorld;',
    'varying vec3 vNormal;',
    'void main() {',
    '  vec4 w = uModel * vec4(aPos, 1.0);',
    '  vWorld = w.xyz;',
    '  vNormal = uNormalMat * aNormal;',
    '  gl_Position = uViewProj * w;',
    '}'
  ].join('\n');
  const FS_SOLID = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'varying vec3 vWorld;',
    'varying vec3 vNormal;',
    'uniform vec3 uColor;',
    'uniform vec3 uEmissive;',
    'uniform float uSpec;',
    'uniform vec3 uCamPos;',
    'uniform vec3 uLampPos;',
    'uniform vec3 uLampColor;',
    'uniform vec3 uKeyDir;',
    'void main() {',
    '  vec3 N = normalize(vNormal);',
    '  vec3 V = normalize(uCamPos - vWorld);',
    '  float key = max(dot(N, uKeyDir), 0.0);',
    '  vec3 fillDir = normalize(vec3(-0.55, 0.35, -0.6));',
    '  float fill = max(dot(N, fillDir), 0.0);',
    '  vec3 H = normalize(uKeyDir + V);',
    '  float spec = pow(max(dot(N, H), 0.0), 42.0) * uSpec;',
    '  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;',
    '  vec3 Ld = uLampPos - vWorld;',
    '  float ld = length(Ld);',
    '  Ld = Ld / max(ld, 0.0001);',
    '  float att = 1.0 / (1.0 + 14.0 * ld * ld);',
    '  float lampDiff = max(dot(N, Ld), 0.0) * att;',
    '  float back = max(dot(N, -Ld), 0.0) * att;',
    '  vec3 col = uColor * (0.26 + key * 0.80 + fill * 0.24);',
    '  col += vec3(1.0, 0.96, 0.9) * spec;',
    '  col += vec3(rim) * (0.45 + 0.55 * length(uColor));',
    '  col += uColor * uLampColor * (lampDiff * 3.6 + back * 1.4);',
    '  col += uLampColor * lampDiff * 0.45;',
    '  col += uEmissive;',
    '  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(0.92)), 1.0);',
    '}'
  ].join('\n');
  const VS_FLOOR = [
    'attribute vec3 aPos;',
    'uniform mat4 uModel;',
    'uniform mat4 uViewProj;',
    'varying vec2 vXZ;',
    'void main() {',
    '  vec4 w = uModel * vec4(aPos, 1.0);',
    '  vXZ = w.xz;',
    '  gl_Position = uViewProj * w;',
    '}'
  ].join('\n');
  const FS_FLOOR = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'varying vec2 vXZ;',
    'uniform vec2 uPool;',
    'uniform vec3 uLampColor;',
    'uniform float uLampOn;',
    'void main() {',
    '  vec2 dp = vXZ - uPool;',
    '  vec2 ds = (vXZ - vec2(0.0, -0.03)) / vec2(1.0, 1.25);',
    '  float pool = exp(-dot(dp, dp) / (2.0 * 0.085 * 0.085)) * uLampOn;',
    '  float pool2 = exp(-dot(dp, dp) / (2.0 * 0.30 * 0.30)) * uLampOn;',
    '  float rs = length(ds);',
    '  float shadow = 1.0 - smoothstep(0.10, 0.42, rs);',
    '  float alpha = clamp(shadow * 0.62 + pool * 0.72 + pool2 * 0.18, 0.0, 0.96);',
    '  vec3 col = vec3(0.030, 0.045, 0.070) * shadow + uLampColor * (pool * 0.92 + pool2 * 0.26);',
    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');
  const FS_GLOW = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'varying vec3 vWorld;',
    'varying vec3 vNormal;',
    'uniform vec3 uColor;',
    'uniform float uStrength;',
    'uniform vec3 uCamPos;',
    'void main() {',
    '  vec3 N = normalize(vNormal);',
    '  vec3 V = normalize(uCamPos - vWorld);',
    '  float edge = pow(abs(dot(N, V)), 1.8);',
    '  float fade = smoothstep(0.02, 0.16, vWorld.y) * (1.0 - smoothstep(0.25, 0.365, vWorld.y));',
    '  float a = edge * fade * uStrength;',
    '  gl_FragColor = vec4(uColor, a);',
    '}'
  ].join('\n');
  function createRenderer(gl) {
    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(sh));
      return sh;
    }
    function link(vs, fs, attribs, uniforms) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
      const a = {}, u = {};
      attribs.forEach(function (n) { a[n] = gl.getAttribLocation(p, n); });
      uniforms.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      return { p: p, a: a, u: u };
    }
    const solid = link(VS_SOLID, FS_SOLID, ['aPos', 'aNormal'], ['uModel', 'uViewProj', 'uNormalMat', 'uColor', 'uEmissive', 'uSpec', 'uCamPos', 'uLampPos', 'uLampColor', 'uKeyDir']);
    const floor = link(VS_FLOOR, FS_FLOOR, ['aPos'], ['uModel', 'uViewProj', 'uPool', 'uLampColor', 'uLampOn']);
    const glow = link(VS_SOLID, FS_GLOW, ['aPos', 'aNormal'], ['uModel', 'uViewProj', 'uNormalMat', 'uColor', 'uStrength', 'uCamPos']);
    const buffers = new WeakMap();
    function upload(mesh) {
      if (buffers.has(mesh)) return buffers.get(mesh);
      const b = { pos: gl.createBuffer(), nrm: gl.createBuffer(), idx: gl.createBuffer() };
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.nrm); gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      b.count = mesh.indices.length;
      buffers.set(mesh, b);
      return b;
    }
    function bindAttribs(prog, b, hasNormal) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(prog.a.aPos); gl.vertexAttribPointer(prog.a.aPos, 3, gl.FLOAT, false, 0, 0);
      if (hasNormal) { gl.bindBuffer(gl.ARRAY_BUFFER, b.nrm); gl.enableVertexAttribArray(prog.a.aNormal); gl.vertexAttribPointer(prog.a.aNormal, 3, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
    }
    function disableAttribs(prog, hasNormal) {
      gl.disableVertexAttribArray(prog.a.aPos);
      if (hasNormal) gl.disableVertexAttribArray(prog.a.aNormal);
    }
    const KEY = (function () { const l = Math.hypot(0.42, 0.78, 0.46); return [0.42 / l, 0.78 / l, 0.46 / l]; })();
    const api = {
      gl: gl,
      ok: true,
      begin: function (w, h, dpr) {
        const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
        if (gl.canvas.width !== cw || gl.canvas.height !== ch) { gl.canvas.width = cw; gl.canvas.height = ch; }
        gl.viewport(0, 0, cw, ch);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
        gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      },
      drawFloor: function (mesh, viewProj, pool, lampColor, lampOn) {
        const b = upload(mesh);
        gl.useProgram(floor.p);
        bindAttribs(floor, b, false);
        gl.uniformMatrix4fv(floor.u.uModel, false, global.SGM.M4.identity());
        gl.uniformMatrix4fv(floor.u.uViewProj, false, viewProj);
        gl.uniform2f(floor.u.uPool, pool[0], pool[1]);
        gl.uniform3f(floor.u.uLampColor, lampColor[0], lampColor[1], lampColor[2]);
        gl.uniform1f(floor.u.uLampOn, typeof lampOn === 'number' ? Math.max(0, Math.min(1, lampOn)) : (lampOn ? 1 : 0));
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
        gl.depthMask(true); gl.disable(gl.BLEND);
        disableAttribs(floor, false);
      },
      drawSolid: function (mesh, model, viewProj, camPos, mat, lampPos, lampColor) {
        const b = upload(mesh);
        gl.useProgram(solid.p);
        bindAttribs(solid, b, true);
        gl.uniformMatrix4fv(solid.u.uModel, false, model);
        gl.uniformMatrix4fv(solid.u.uViewProj, false, viewProj);
        gl.uniformMatrix3fv(solid.u.uNormalMat, false, global.SGM.M4.normalMat3(model));
        gl.uniform3f(solid.u.uColor, mat.color[0], mat.color[1], mat.color[2]);
        const em = mat.emissive || [0, 0, 0];
        gl.uniform3f(solid.u.uEmissive, em[0], em[1], em[2]);
        gl.uniform1f(solid.u.uSpec, mat.spec == null ? 0.25 : mat.spec);
        gl.uniform3f(solid.u.uCamPos, camPos[0], camPos[1], camPos[2]);
        gl.uniform3f(solid.u.uLampPos, lampPos[0], lampPos[1], lampPos[2]);
        gl.uniform3f(solid.u.uLampColor, lampColor[0], lampColor[1], lampColor[2]);
        gl.uniform3f(solid.u.uKeyDir, KEY[0], KEY[1], KEY[2]);
        gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
        disableAttribs(solid, true);
      },
      drawGlow: function (mesh, model, viewProj, camPos, color, strength) {
        const b = upload(mesh);
        gl.useProgram(glow.p);
        bindAttribs(glow, b, true);
        gl.uniformMatrix4fv(glow.u.uModel, false, model);
        gl.uniformMatrix4fv(glow.u.uViewProj, false, viewProj);
        gl.uniformMatrix3fv(glow.u.uNormalMat, false, global.SGM.M4.normalMat3(model));
        gl.uniform3f(glow.u.uColor, color[0], color[1], color[2]);
        gl.uniform1f(glow.u.uStrength, strength);
        gl.uniform3f(glow.u.uCamPos, camPos[0], camPos[1], camPos[2]);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
        gl.depthMask(true); gl.disable(gl.BLEND);
        disableAttribs(glow, true);
      }
    };
    return api;
  }
  global.SGR = { createRenderer: createRenderer };
})(window);
