/* 齿轮小邮差 — 关卡与数值数据（原创，CC-BY-4.0）
 * 坐标单位：格（TILE = 32px）。x 向右、y 向下；row 15 的地面顶 = 15 * 32。
 * solids/spikes: [x, y, w, h]；gears: [x, y]（中心在格中心）；
 * 玩家/敌人/机关/终点/存档点坐标 y 均为“脚底所在的格线”。
 */
(function () {
  const TILE = 32;
  const WORLDS = [
    {
      id: "bell-street",
      name: "第一关 · 晨钟街",
      subtitle: "学会奔跑、二段跳与冲刺，把第一封信送到钟楼脚下。",
      theme: {
        skyTop: "#1b2340", skyBottom: "#3c4a78", far: "#2c3760", mid: "#3a2f57",
        solid: "#c98a4b", solidTop: "#f2c078", solidSide: "#8a5a33", accent: "#ffd166",
        hazard: "#ff6b6b", bgGlyph: "clock"
      },
      cols: 52, rows: 17, parTime: 60,
      start: { x: 2, y: 15 },
      goal: { x: 48, y: 15 },
      solids: [
        [0, 15, 12, 2], [15, 15, 10, 2], [29, 15, 13, 2], [44, 15, 8, 2],
        [5, 12, 3, 1], [9, 10, 3, 1], [16, 12, 3, 1], [21, 10, 4, 1],
        [30, 12, 3, 1], [34, 9, 4, 1], [38, 12, 3, 1], [44, 11, 3, 1], [47, 9, 3, 1]
      ],
      spikes: [[12, 16, 3, 1], [25, 16, 4, 1], [42, 16, 2, 1]],
      gears: [[6, 11], [7, 11], [10, 9], [11, 9], [17, 11], [18, 11], [22, 9], [23, 9], [26.2, 11.5], [31, 11], [32, 11], [35, 8], [36, 8], [39, 11], [45, 10], [48, 8]],
      checkpoints: [[30, 15]],
      enemies: [
        { x: 19, y: 15, range: 4, speed: 60 },
        { x: 35, y: 15, range: 5, speed: 70 },
        { x: 35, y: 9, range: 2, speed: 45 }
      ],
      movers: [
        { x: 25, y: 13, w: 3, axis: "x", range: 2, speed: 65, phase: 0 }
      ],
      signs: [
        { x: 2, y: 13, text: "← → 移动　空格 跳跃（可二段跳）" },
        { x: 23, y: 10, text: "Shift 冲刺：短暂无敌，可穿过敌人" }
      ],
      boss: null,
      tips: ["三段缺口都有尖刺，掉下去会在最近存档点重生", "踩敌人头顶可击败它；冲刺时不会受伤"]
    },
    {
      id: "clockwork-factory",
      name: "第二关 · 发条工厂",
      subtitle: "移动平台、巡逻发条兵与成排尖刺，稳住节奏。",
      theme: {
        skyTop: "#151b2b", skyBottom: "#2b3550", far: "#1e2a44", mid: "#322945",
        solid: "#6f7f9a", solidTop: "#a9bdd8", solidSide: "#46536b", accent: "#ffb703",
        hazard: "#ff5d5d", bgGlyph: "gear"
      },
      cols: 64, rows: 17, parTime: 95,
      start: { x: 2, y: 15 },
      goal: { x: 60, y: 15 },
      solids: [
        [0, 15, 9, 2], [14, 15, 7, 2], [26, 15, 10, 2], [41, 15, 8, 2], [52, 15, 12, 2],
        [5, 11, 3, 1], [15, 11, 3, 1], [29, 11, 4, 1], [33, 8, 3, 1], [41, 11, 3, 1],
        [55, 12, 3, 1], [57, 9, 3, 1]
      ],
      spikes: [[9, 16, 5, 1], [21, 16, 5, 1], [36, 16, 5, 1], [49, 16, 3, 1], [19, 14, 1, 1], [31, 14, 2, 1], [45, 14, 2, 1]],
      gears: [[6, 10], [7, 10], [10, 12], [16, 10], [17, 10], [22, 11], [23, 11], [28, 13], [30, 10], [31, 10], [34, 7], [35, 7], [37, 11], [38, 11], [42, 10], [43, 10], [46, 13], [50, 9], [51, 9], [55, 11], [56, 11], [58, 8]],
      checkpoints: [[27, 15], [53, 15]],
      enemies: [
        { x: 15, y: 15, range: 3, speed: 75 },
        { x: 30, y: 11, range: 2, speed: 50 },
        { x: 27, y: 15, range: 3, speed: 80 },
        { x: 42, y: 15, range: 2, speed: 90 },
        { x: 56, y: 15, range: 2, speed: 85 }
      ],
      movers: [
        { x: 10, y: 13, w: 3, axis: "x", range: 2, speed: 75, phase: 0 },
        { x: 22, y: 12, w: 3, axis: "x", range: 1.5, speed: 95, phase: 0.4 },
        { x: 37, y: 12, w: 3, axis: "x", range: 1.8, speed: 105, phase: 1.0 },
        { x: 50, y: 12, w: 2, axis: "y", range: 2, speed: 65, phase: 0 }
      ],
      signs: [
        { x: 2, y: 13, text: "移动平台会带着你走：看准节奏再起跳" }
      ],
      boss: null,
      tips: ["第二处缺口先上横向平台，再跳到对岸", "垂直升降台会上下往返，等它降到低点再上"]
    },
    {
      id: "clocktower-heart",
      name: "第三关 · 钟楼之心",
      subtitle: "击败发条巨鸦，夺回最后一枚主发条",
      theme: {
        skyTop: "#1a1026", skyBottom: "#4a2140", far: "#2b1838", mid: "#3d1f3f",
        solid: "#9c6b8f", solidTop: "#e3b8d6", solidSide: "#5f3d5b", accent: "#ffd166",
        hazard: "#ff5d5d", bgGlyph: "tower"
      },
      cols: 44, rows: 17, parTime: 90,
      start: { x: 4, y: 15 },
      goal: { x: 39, y: 15 },
      solids: [
        [0, 15, 44, 2],
        [7, 11, 4, 1], [33, 11, 4, 1], [19, 8, 6, 1]
      ],
      spikes: [],
      gears: [[9, 10], [10, 10], [12, 13], [14, 10], [16, 13], [21, 7], [22, 7], [23, 7], [28, 13], [32, 10], [35, 10], [36, 13]],
      checkpoints: [],
      enemies: [],
      movers: [
        { x: 17, y: 13, w: 3, axis: "x", range: 3, speed: 80, phase: 0 }
      ],
      signs: [
        { x: 2, y: 13, text: "冲刺穿过发条巨鸦，或踩它头顶！" }
      ],
      boss: { x: 30, y: 6, hp: 6, triggerX: 21, name: "发条巨鸦" },
      tips: ["Boss 第一阶段冲刺或踩头都能造成伤害", "Boss 第二阶段会吐发条弹，用冲刺无敌帧穿过去"]
    }
  ];
  window.GP_DATA = { TILE, WORLDS };
})();
