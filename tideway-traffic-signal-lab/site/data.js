/* 潮汐大道 · 信号交叉口车流仿真台 · 内嵌数据（与 assets/scenarios.json、plans.json、vehicles.json 完全一致） */
globalThis.TRAFFIC_DATA = {
  "scenarios": [
    {
      "id": "morning",
      "name": "早高峰",
      "desc": "南北主路通勤流量大，东西为支路；南北绿信比不足时南进口排队最长。",
      "rates": {
        "N": 920,
        "S": 900,
        "E": 380,
        "W": 420
      },
      "seed": 20260101,
      "tEnd": 600
    },
    {
      "id": "noon",
      "name": "平峰",
      "desc": "四向流量均衡，各 580–620 辆/小时/进口道，接近对称配时的最佳工况。",
      "rates": {
        "N": 620,
        "S": 600,
        "E": 600,
        "W": 580
      },
      "seed": 20260102,
      "tEnd": 600
    },
    {
      "id": "evening",
      "name": "晚潮汐",
      "desc": "晚高峰潮汐流：东西主路流量大（880–900），南北支路回落（400–420）。",
      "rates": {
        "N": 400,
        "S": 420,
        "E": 880,
        "W": 900
      },
      "seed": 20260103,
      "tEnd": 600
    }
  ],
  "plans": [
    {
      "id": "balance",
      "name": "对称配时",
      "cycle": 80,
      "gNS": 36,
      "gEW": 36,
      "yellow": 3,
      "allRed": 1,
      "offset": 0,
      "note": "南北 / 东西各 36 s 绿，适合平峰与四向均衡流量。"
    },
    {
      "id": "mainNS",
      "name": "南北主路优先",
      "cycle": 96,
      "gNS": 56,
      "gEW": 32,
      "yellow": 3,
      "allRed": 1,
      "offset": 10,
      "note": "南北 56 s 绿、东西 32 s 绿，长周期更适合早高峰主路。"
    },
    {
      "id": "shortCycle",
      "name": "短周期",
      "cycle": 60,
      "gNS": 27,
      "gEW": 25,
      "yellow": 3,
      "allRed": 1,
      "offset": 5,
      "note": "60 s 周期、绿信比相近，黄灯与全红损失时间占比更高，延误对饱和度更敏感。"
    }
  ],
  "vehicles": {
    "meta": {
      "title": "潮汐大道 · 信号交叉口车流仿真台",
      "institute": "云栖市市政交通研究所（虚构）",
      "version": "1.0.0",
      "coordinate": "世界坐标单位米，路口中心为原点，x 轴向东、y 轴向南（屏幕坐标同向）；车辆位置用弧长坐标 p = 车头到所属进口道停止线的剩余距离（m），通过停止线时 p ≤ 0",
      "approaches": [
        "N",
        "S",
        "E",
        "W"
      ],
      "approachNames": {
        "N": "北进口",
        "S": "南进口",
        "E": "东进口",
        "W": "西进口"
      }
    },
    "lane": {
      "width": 3.5,
      "count": 2
    },
    "road": {
      "halfWidth": 7,
      "L_in": 220,
      "stopLineDist": 7,
      "exitDist": 25,
      "crosswalkWidth": 3
    },
    "vehicle": {
      "length": 4.6,
      "width": 1.9
    },
    "idm": {
      "v0": 13.9,
      "A": 1.5,
      "B": 2,
      "T": 1.2,
      "s0": 2,
      "delta": 4
    },
    "queue": {
      "vQ": 0.5,
      "Q_len": 60
    },
    "sim": {
      "dt": 0.2,
      "tEnd": 600,
      "sampleEvery": 5,
      "aMin": -6,
      "freeFlowTravel": 15.827,
      "note": "tEnd = 600 s 即 3000 步；追踪采样每 5 s（25 步）一次"
    },
    "arrival": {
      "method": "inverse-cdf",
      "formula": "gap = −ln(1 − u) / λ，λ = rate / 3600（辆/秒），u 由 mulberry32(seed + 101 × 进口道序号) 依次抽取；每条到达后再抽一个 u 决定车道（u < 0.5 取车道 0）",
      "approachOffset": 101
    },
    "colorByApproach": {
      "N": "#4C8DFF",
      "S": "#2FB6A8",
      "E": "#F0A93B",
      "W": "#D05C7A"
    }
  }
};
