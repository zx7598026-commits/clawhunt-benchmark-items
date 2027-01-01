/* 墨岭 · 粒子山水台 · 内嵌数据（与 assets/scenes.json 完全一致） */
globalThis.INK_SCENES = {
  "meta": {
    "title": "墨岭 · 粒子山水台",
    "studio": "砚溪数字艺术社（虚构）",
    "venue": "云溪市美术馆开馆展《墨岭》（虚构）",
    "version": "1.0.0",
    "coordinate": "右手系：+X 向右、+Y 向上、+Z 朝向观众（相机默认在 +Z 侧看向 −Z）",
    "toneOrder": [
      "jiao",
      "nong",
      "zhong",
      "dan",
      "qing",
      "zhu"
    ]
  },
  "shapes": [
    {
      "id": "ridge",
      "name": "远山叠嶂",
      "desc": "四层山脊由近及远抬高，焦墨压山顶、淡墨托山脚，山脊线由峰位高斯叠加而成。",
      "toneMix": {
        "jiao": 0.22,
        "nong": 0.26,
        "zhong": 0.2,
        "dan": 0.18,
        "qing": 0.1,
        "zhu": 0.04
      },
      "bounds": {
        "x": [
          -13,
          13
        ],
        "y": [
          -3.4,
          9.6
        ],
        "z": [
          -4.4,
          5.8
        ]
      },
      "params": {
        "layers": 4,
        "baseY": -2.6,
        "layerZ": [
          -3.4,
          -0.6,
          2.2,
          4.8
        ],
        "layerLift": [
          0,
          0.6,
          1.2,
          1.8
        ],
        "peaks": [
          [
            [
              -9,
              3.2,
              2.6
            ],
            [
              -2.5,
              4.4,
              2.2
            ],
            [
              4.5,
              3.6,
              2.8
            ],
            [
              10,
              2.4,
              2.4
            ]
          ],
          [
            [
              -6.5,
              5,
              2.4
            ],
            [
              1.5,
              6.2,
              2.6
            ],
            [
              7.5,
              4.4,
              2.2
            ]
          ],
          [
            [
              -8.5,
              6.6,
              2.8
            ],
            [
              -1.5,
              7.8,
              2.4
            ],
            [
              6,
              6.2,
              2.6
            ]
          ],
          [
            [
              -4,
              8.2,
              2.6
            ],
            [
              3.5,
              9,
              2.4
            ],
            [
              10.5,
              6.8,
              2.6
            ]
          ]
        ]
      }
    },
    {
      "id": "fall",
      "name": "飞瀑流泉",
      "desc": "一条自高处垂落的水线，在中段收细、在潭口炸成环形水雾，淡墨写水、焦墨点潭。",
      "toneMix": {
        "jiao": 0.14,
        "nong": 0.22,
        "zhong": 0.22,
        "dan": 0.2,
        "qing": 0.18,
        "zhu": 0.04
      },
      "bounds": {
        "x": [
          -5,
          5
        ],
        "y": [
          -6.6,
          9.6
        ],
        "z": [
          -2.2,
          2.2
        ]
      },
      "params": {
        "top": 8.5,
        "bottom": -5.5,
        "width": 1.4,
        "sprayRatio": 0.24,
        "sprayR": 2.6,
        "sprayY": -4.8
      }
    },
    {
      "id": "plum",
      "name": "墨梅疏影",
      "desc": "一根自左下斜出的老枝，枝梢缀五瓣梅花；枝干用浓墨，花瓣用淡墨，花心一点朱砂。",
      "toneMix": {
        "jiao": 0.26,
        "nong": 0.28,
        "zhong": 0.18,
        "dan": 0.14,
        "qing": 0.08,
        "zhu": 0.06
      },
      "bounds": {
        "x": [
          -9,
          9
        ],
        "y": [
          -5.6,
          8.6
        ],
        "z": [
          -2.4,
          2.4
        ]
      },
      "params": {
        "branch": [
          [
            -7,
            -4.2,
            0
          ],
          [
            -3.5,
            -1.4,
            0.4
          ],
          [
            1,
            0.8,
            -0.3
          ],
          [
            4.2,
            3.8,
            0.2
          ],
          [
            6.4,
            7,
            0
          ]
        ],
        "thickness": 0.42,
        "blossomRatio": 0.36,
        "blossomRadius": 0.85,
        "blossoms": [
          [
            -2.6,
            0.1,
            0.6
          ],
          [
            1.6,
            2.2,
            -0.5
          ],
          [
            4.6,
            5.1,
            0.4
          ],
          [
            0.4,
            -0.8,
            0.9
          ],
          [
            -5.2,
            -2.5,
            0.3
          ]
        ]
      }
    },
    {
      "id": "drift",
      "name": "云气散锋",
      "desc": "三层横向云带错落漂浮，散锋用清墨铺开，只在云头留几笔焦墨提神。",
      "toneMix": {
        "jiao": 0.08,
        "nong": 0.14,
        "zhong": 0.18,
        "dan": 0.24,
        "qing": 0.34,
        "zhu": 0.02
      },
      "bounds": {
        "x": [
          -12.5,
          12.5
        ],
        "y": [
          -4.2,
          6.8
        ],
        "z": [
          -4.8,
          4.8
        ]
      },
      "params": {
        "bands": 3,
        "bandY": [
          -1.5,
          1.2,
          3.6
        ],
        "xSpread": 11,
        "zSpread": 2.6,
        "waveAmp": 0.9,
        "waveFreq": 0.35
      }
    }
  ],
  "palettes": [
    {
      "id": "mo",
      "name": "墨色",
      "paper": "#F3EFE6",
      "colors": {
        "jiao": "#14110F",
        "nong": "#2A2521",
        "zhong": "#4A443E",
        "dan": "#8A857C",
        "qing": "#C4BEB2",
        "zhu": "#B23A2E"
      }
    },
    {
      "id": "dai",
      "name": "黛青",
      "paper": "#EDF1EC",
      "colors": {
        "jiao": "#0F1E24",
        "nong": "#1F3A44",
        "zhong": "#3A5C68",
        "dan": "#7C9AA0",
        "qing": "#B9CDCD",
        "zhu": "#A8402F"
      }
    },
    {
      "id": "zhe",
      "name": "赭石",
      "paper": "#F5EDE0",
      "colors": {
        "jiao": "#2A1A12",
        "nong": "#4A2E1E",
        "zhong": "#7A4E32",
        "dan": "#B0865E",
        "qing": "#D8C2A4",
        "zhu": "#A63B2C"
      }
    }
  ],
  "sequence": {
    "duration": 72,
    "easing": "smoothstep",
    "beats": [
      {
        "t": 0,
        "shape": "ridge",
        "palette": "mo",
        "camera": {
          "yaw": 18,
          "pitch": 14,
          "dist": 26
        },
        "flow": 0.6,
        "title": "起势 · 远山"
      },
      {
        "t": 8,
        "shape": "ridge",
        "palette": "mo",
        "camera": {
          "yaw": 42,
          "pitch": 18,
          "dist": 26
        },
        "flow": 0.8,
        "title": "远山 · 侧看"
      },
      {
        "t": 16,
        "shape": "fall",
        "palette": "dai",
        "camera": {
          "yaw": -20,
          "pitch": 10,
          "dist": 27
        },
        "flow": 1,
        "title": "飞瀑 · 黛青"
      },
      {
        "t": 24,
        "shape": "fall",
        "palette": "mo",
        "camera": {
          "yaw": -38,
          "pitch": 14,
          "dist": 25
        },
        "flow": 1.2,
        "title": "飞瀑 · 墨色"
      },
      {
        "t": 32,
        "shape": "plum",
        "palette": "zhe",
        "camera": {
          "yaw": 24,
          "pitch": 8,
          "dist": 23
        },
        "flow": 0.7,
        "title": "墨梅 · 赭石"
      },
      {
        "t": 40,
        "shape": "plum",
        "palette": "mo",
        "camera": {
          "yaw": -28,
          "pitch": 10,
          "dist": 22
        },
        "flow": 0.9,
        "title": "墨梅 · 墨色"
      },
      {
        "t": 48,
        "shape": "drift",
        "palette": "dai",
        "camera": {
          "yaw": 34,
          "pitch": 16,
          "dist": 25
        },
        "flow": 1.4,
        "title": "云气 · 黛青"
      },
      {
        "t": 56,
        "shape": "drift",
        "palette": "zhe",
        "camera": {
          "yaw": -14,
          "pitch": 12,
          "dist": 24
        },
        "flow": 1.1,
        "title": "云气 · 赭石"
      },
      {
        "t": 64,
        "shape": "ridge",
        "palette": "mo",
        "camera": {
          "yaw": 20,
          "pitch": 16,
          "dist": 27
        },
        "flow": 0.6,
        "title": "收势 · 远山"
      }
    ]
  },
  "sim": {
    "stiffness": 6.5,
    "damping": 2.6,
    "flowAmp": 0.6,
    "pointerRadius": 4,
    "pointerStrength": 1.8,
    "dt": 0.016666666666666666,
    "maxSubSteps": 2,
    "tiers": [
      6000,
      12000,
      20000
    ],
    "defaultTier": 12000,
    "seed": 20260101,
    "initJitter": 0.35,
    "toneStride": 7919
  },
  "toneStyle": {
    "jiao": {
      "size": 0.24,
      "alpha": 0.95
    },
    "nong": {
      "size": 0.185,
      "alpha": 0.88
    },
    "zhong": {
      "size": 0.145,
      "alpha": 0.8
    },
    "dan": {
      "size": 0.11,
      "alpha": 0.68
    },
    "qing": {
      "size": 0.08,
      "alpha": 0.55
    },
    "zhu": {
      "size": 0.15,
      "alpha": 0.85
    }
  }
};
