/*!
 * data.js — 弹道实验室 · 实验与关卡数据（原创，MIT）
 * 与 assets/experiments.json 逐字段一致；Node 下 require，浏览器下挂到 window.DATA。
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DATA = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return   {
    "version": "1.0.0",
    "title": "弹道实验室 · 抛体运动仿真台",
    "environments": [
      {
        "id": "earth",
        "name": "地球",
        "g": 9.81,
        "note": "标准重力，入门首选"
      },
      {
        "id": "moon",
        "name": "月球",
        "g": 1.62,
        "note": "重力约为地球的 1/6，飞得久也飞得远"
      },
      {
        "id": "mars",
        "name": "火星",
        "g": 3.71,
        "note": "重力约为地球的 38%"
      },
      {
        "id": "jupiter",
        "name": "木星",
        "g": 24.79,
        "note": "气态巨行星，重力最强"
      }
    ],
    "dragPresets": [
      {
        "id": "vacuum",
        "name": "真空",
        "k": 0,
        "note": "无空气阻力，与解析解完全一致"
      },
      {
        "id": "light",
        "name": "轻阻力",
        "k": 0.002,
        "note": "稀薄空气或轻质小球"
      },
      {
        "id": "medium",
        "name": "中阻力",
        "k": 0.008,
        "note": "棒球大小的球体"
      },
      {
        "id": "heavy",
        "name": "强阻力",
        "k": 0.02,
        "note": "乒乓球般的强阻力"
      }
    ],
    "limits": {
      "v0": {
        "min": 10,
        "max": 80,
        "step": 1,
        "default": 30
      },
      "angleDeg": {
        "min": 5,
        "max": 85,
        "step": 1,
        "default": 45
      },
      "h0": {
        "min": 0,
        "max": 50,
        "step": 1,
        "default": 0
      },
      "wind": {
        "min": -10,
        "max": 10,
        "step": 0.5,
        "default": 0
      }
    },
    "defaults": {
      "v0": 30,
      "angleDeg": 45,
      "h0": 0,
      "environment": "earth",
      "drag": "vacuum",
      "wind": 0
    },
    "maxSaved": 3,
    "seriesColors": [
      "#e4572e",
      "#1f8a8a",
      "#7a5cc7"
    ],
    "scoreRules": {
      "bull": 100,
      "inner": 60,
      "outer": 30,
      "miss": 0,
      "rings": [
        0.34,
        0.67,
        1
      ],
      "attemptsPerLevel": 3
    },
    "levels": [
      {
        "id": 1,
        "name": "标准抛物线",
        "environment": "earth",
        "drag": "vacuum",
        "wind": 0,
        "target": {
          "x": 63.6,
          "y": 19.5,
          "r": 6
        },
        "attempts": 3,
        "hint": "真空、无风的地球表面。30 m/s、45° 是最经典的等距抛射，靶心在下降段。"
      },
      {
        "id": 2,
        "name": "高台抛射",
        "environment": "earth",
        "drag": "vacuum",
        "wind": 0,
        "target": {
          "x": 61.1,
          "y": 9.1,
          "r": 6
        },
        "attempts": 3,
        "hint": "别忘了解放发射高度 h₀；小角度、低弹道也能命中远处的低空靶。"
      },
      {
        "id": 3,
        "name": "月球任务",
        "environment": "moon",
        "drag": "vacuum",
        "wind": 0,
        "target": {
          "x": 183.9,
          "y": 37.6,
          "r": 10
        },
        "attempts": 3,
        "hint": "重力只有 1.62 m/s²，同样初速会飞得更久、更远。"
      },
      {
        "id": 4,
        "name": "逆风投送",
        "environment": "earth",
        "drag": "medium",
        "wind": 6,
        "target": {
          "x": 55,
          "y": 14.2,
          "r": 5
        },
        "attempts": 3,
        "hint": "空气阻力（k = 0.008）会吃掉射程，顺风 +6 m/s 能帮你一把。"
      },
      {
        "id": 5,
        "name": "火星远征",
        "environment": "mars",
        "drag": "light",
        "wind": -3,
        "target": {
          "x": 229.9,
          "y": 66.4,
          "r": 8
        },
        "attempts": 3,
        "hint": "火星重力 3.71 m/s²，轻阻力再加逆风 −3 m/s，需要又高又远。"
      }
    ],
    "notes": {
      "gravity": "g 为星球表面重力加速度（m/s²）",
      "drag": "阻力加速度 a = −k·|v相对|·v相对，v相对 = v − (风, 0)；k 量纲 1/m",
      "wind": "风速沿 +x 方向为正，单位 m/s；仅在有空气阻力（k > 0）时起作用",
      "coordinates": "x 为水平位移（m，向右为正），y 为离地高度（m，向上为正），发射点位于 (0, h₀)"
    }
  };
});
