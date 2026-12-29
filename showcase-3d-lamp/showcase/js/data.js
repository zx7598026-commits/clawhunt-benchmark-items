/* 由 assets/product-data.json 生成（唯一数据源）；请勿手改，改 JSON 后重跑 qa/gen_data_js.mjs */
window.SHIGUANG_DATA = {
  "schema": "shiguang-lamp/product-data@1",
  "brand": {
    "zh": "拾光照明",
    "en": "SHIGUANG Lighting"
  },
  "product": {
    "name": "「拾光」护眼台灯",
    "model": "SG-L1",
    "category": "桌面护眼台灯",
    "tagline": "三档色温 · 环形柔光 · 一触调光"
  },
  "units": {
    "length": "mm",
    "power": "W",
    "flux": "lm",
    "weight": "kg",
    "cct": "K",
    "dimming": "%"
  },
  "specs": [
    {
      "id": "power",
      "label": "额定功率",
      "value": 12,
      "unit": "W"
    },
    {
      "id": "flux",
      "label": "光通量",
      "value": 850,
      "unit": "lm"
    },
    {
      "id": "cri",
      "label": "显色指数",
      "value": "Ra 95",
      "unit": ""
    },
    {
      "id": "cct",
      "label": "色温范围",
      "value": "3000–5000",
      "unit": "K"
    },
    {
      "id": "dimming",
      "label": "调光范围",
      "value": "5–100",
      "unit": "%"
    },
    {
      "id": "weight",
      "label": "整灯重量",
      "value": 1.2,
      "unit": "kg"
    },
    {
      "id": "height",
      "label": "灯高",
      "value": 420,
      "unit": "mm"
    },
    {
      "id": "shadeDiameter",
      "label": "灯罩直径",
      "value": 180,
      "unit": "mm"
    },
    {
      "id": "baseDiameter",
      "label": "底座直径",
      "value": 160,
      "unit": "mm"
    },
    {
      "id": "arms",
      "label": "灯臂长度（下 + 上）",
      "value": "300 + 280",
      "unit": "mm"
    }
  ],
  "dimensions": {
    "height": 420,
    "shadeDiameter": 180,
    "baseDiameter": 160,
    "baseHeight": 26,
    "lowerArm": 300,
    "upperArm": 280,
    "armWidth": 22,
    "armThickness": 16,
    "jointRadius": 17,
    "shadeHeight": 46,
    "headLength": 150
  },
  "colors": [
    {
      "id": "moonwhite",
      "name": "月白",
      "en": "Moon White",
      "body": [
        0.9,
        0.88,
        0.82
      ],
      "accent": [
        0.72,
        0.7,
        0.64
      ]
    },
    {
      "id": "indigo",
      "name": "黛蓝",
      "en": "Indigo",
      "body": [
        0.16,
        0.24,
        0.36
      ],
      "accent": [
        0.66,
        0.52,
        0.34
      ]
    },
    {
      "id": "pine",
      "name": "松绿",
      "en": "Pine Green",
      "body": [
        0.2,
        0.36,
        0.29
      ],
      "accent": [
        0.66,
        0.52,
        0.34
      ]
    }
  ],
  "cctPresets": [
    {
      "id": "warm",
      "name": "暖光",
      "kelvin": 3000,
      "rgb": [
        1,
        0.78,
        0.52
      ]
    },
    {
      "id": "neutral",
      "name": "自然光",
      "kelvin": 4000,
      "rgb": [
        1,
        0.93,
        0.82
      ]
    },
    {
      "id": "cool",
      "name": "冷白",
      "kelvin": 5000,
      "rgb": [
        0.9,
        0.95,
        1
      ]
    }
  ],
  "dimming": {
    "min": 5,
    "max": 100,
    "default": 80,
    "step": 5
  },
  "components": [
    {
      "id": "base",
      "name": "配重底座 + 触控条",
      "explode": [
        0,
        0,
        0
      ],
      "axis": "y",
      "dist": 0
    },
    {
      "id": "lowerArm",
      "name": "下灯臂",
      "explode": [
        0,
        0.3,
        0
      ],
      "axis": "y",
      "dist": 70
    },
    {
      "id": "joint",
      "name": "转轴关节",
      "explode": [
        0,
        0.55,
        0
      ],
      "axis": "y",
      "dist": 110
    },
    {
      "id": "upperArm",
      "name": "上灯臂",
      "explode": [
        0,
        0.8,
        0
      ],
      "axis": "y",
      "dist": 150
    },
    {
      "id": "head",
      "name": "灯罩 + LED 模组",
      "explode": [
        0.35,
        1,
        0.55
      ],
      "axis": "y",
      "dist": 190
    }
  ],
  "hotspots": [
    {
      "id": "ring",
      "name": "环形 LED 光源",
      "target": "head",
      "anchor": [
        0,
        1,
        0
      ],
      "title": "环形 LED 光源",
      "text": "灯罩底部的环形 LED 模组，光通量 850 lm，显色指数 Ra 95，经柔光扩散罩输出均匀光线。"
    },
    {
      "id": "joint",
      "name": "转轴关节",
      "target": "joint",
      "anchor": [
        0,
        0,
        0
      ],
      "title": "转轴关节",
      "text": "连接上下灯臂的阻尼转轴，可调节灯头高度与俯仰角度。"
    },
    {
      "id": "touch",
      "name": "触控调光条",
      "target": "base",
      "anchor": [
        0,
        0.5,
        1
      ],
      "title": "触控调光条",
      "text": "底座前缘的触控条，轻触切换开关，滑动调节 5–100% 亮度，三档色温在 3000K / 4000K / 5000K 间切换。"
    },
    {
      "id": "base",
      "name": "配重底座",
      "target": "base",
      "anchor": [
        0,
        0.2,
        0
      ],
      "title": "配重底座",
      "text": "直径 160 mm 的配重底座，整灯重量 1.2 kg，重心靠下不易倾倒。"
    },
    {
      "id": "upperArm",
      "name": "上灯臂",
      "target": "upperArm",
      "anchor": [
        0,
        0.5,
        0
      ],
      "title": "上灯臂",
      "text": "280 mm 铝合金上灯臂，内部走线；与 300 mm 下灯臂配合，使灯高达到 420 mm。"
    }
  ],
  "custom": {
    "brandColor": "#B98A5A",
    "cloth": "磨砂铝合金机身，哑光阳极氧化"
  }
};
