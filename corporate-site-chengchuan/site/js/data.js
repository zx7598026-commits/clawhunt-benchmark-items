/*!
 * 澄川储能官网 · data.js — 由 assets/site-data.json 原样生成（请改 JSON 后重跑 qa/gen_data_8377.cjs，不要手改本文件）
 * 版本：1.0.0
 * UMD：浏览器挂到 window.CC_DATA；Node 下 require 得到同一对象。
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CC_DATA = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  return {
    "version": "1.0.0",
    "brand": {
      "name": "澄川储能",
      "latin": "CHENGCHUAN ENERGY",
      "tagline": "让每一度峰谷价差，都变成企业的利润",
      "intro": "澄川储能专注工商业储能系统：把夜间谷电存起来、白天峰段放出来，帮工厂、园区与商业综合体降低用电成本、管住需量电费、完成碳排考核。",
      "phone": "400-820-0716",
      "email": "hello@chengchuan.example",
      "address": "浙江省杭州市滨江区澄川路 88 号（虚构地址）",
      "hours": "周一至周六 8:30–18:00"
    },
    "heroStats": [
      {
        "value": "3",
        "unit": "款",
        "label": "标准化储能产品"
      },
      {
        "value": "10",
        "unit": "个",
        "label": "行业样板案例"
      },
      {
        "value": "8000",
        "unit": "次",
        "label": "电芯循环寿命"
      },
      {
        "value": "90",
        "unit": "分钟",
        "label": "并网调试时长（内）"
      }
    ],
    "models": [
      {
        "id": "c100",
        "name": "澄川 C100",
        "sub": "液冷一体柜",
        "powerKw": 100,
        "capacityKwh": 215,
        "efficiency": 0.88,
        "pricePerWh": 0.95,
        "cycleLife": 8000,
        "warrantyYears": 5,
        "badge": "主力款",
        "fit": "665 kVA 及以下配变",
        "features": [
          "占地 1.2 平方米，2 小时完成吊装",
          "液冷恒温，簇级温差不超过 3 摄氏度",
          "支持 2 台并联扩容至 200 kW / 430 kWh"
        ]
      },
      {
        "id": "c250",
        "name": "澄川 C250",
        "sub": "集装箱式",
        "powerKw": 250,
        "capacityKwh": 522,
        "efficiency": 0.89,
        "pricePerWh": 0.88,
        "cycleLife": 8000,
        "warrantyYears": 5,
        "badge": "热销",
        "fit": "670–1665 kVA 配变的工厂与园区",
        "features": [
          "20 尺标准集装箱，即吊即用",
          "PCS 与电池舱一体化预集成",
          "支持 4 台并联至 1 MW / 2.09 MWh"
        ]
      },
      {
        "id": "c500",
        "name": "澄川 C500",
        "sub": "储能舱",
        "powerKw": 500,
        "capacityKwh": 1044,
        "efficiency": 0.9,
        "pricePerWh": 0.82,
        "cycleLife": 8000,
        "warrantyYears": 5,
        "badge": "旗舰",
        "fit": "1670 kVA 及以上配变与增量配网",
        "features": [
          "40 尺储能舱，双舱独立消防",
          "支持 10 kV 并网与需量管理",
          "可扩展为 2.5 MW / 5.22 MWh 方阵"
        ]
      }
    ],
    "calc": {
      "defaults": {
        "model": "c100",
        "spread": 0.7,
        "cycles": 1,
        "days": 330,
        "sizerKva": 630
      },
      "spread": {
        "min": 0.3,
        "max": 1.2,
        "step": 0.05
      },
      "cyclesOptions": [
        1,
        2
      ],
      "days": {
        "min": 300,
        "max": 365,
        "step": 5
      },
      "sizerKva": {
        "min": 315,
        "max": 2500,
        "step": 5
      },
      "sizerPowerRatio": 0.15,
      "sizerHours": 2,
      "co2FactorKgPerKwh": 0.5703,
      "lifetimeYears": 10,
      "omRatePerYear": 0.015
    },
    "industries": [
      {
        "id": "all",
        "label": "全部行业"
      },
      {
        "id": "auto",
        "label": "汽车零部件"
      },
      {
        "id": "electronics",
        "label": "电子制造"
      },
      {
        "id": "textile",
        "label": "纺织印染"
      },
      {
        "id": "food",
        "label": "食品加工"
      },
      {
        "id": "logistics",
        "label": "物流园区"
      },
      {
        "id": "commercial",
        "label": "商业综合体"
      }
    ],
    "regions": [
      {
        "id": "all",
        "label": "全部地区"
      },
      {
        "id": "east",
        "label": "华东"
      },
      {
        "id": "south",
        "label": "华南"
      },
      {
        "id": "north",
        "label": "华北"
      },
      {
        "id": "central",
        "label": "华中"
      },
      {
        "id": "west",
        "label": "西部"
      }
    ],
    "cases": [
      {
        "id": "c01",
        "title": "杭州某汽车零部件工厂",
        "industry": "auto",
        "region": "east",
        "model": "c250",
        "year": 2024,
        "annualSavingWan": 11.5,
        "paybackYears": 4,
        "highlight": "两班制生产，峰段负荷占 62%，储能每日一充一放。"
      },
      {
        "id": "c02",
        "title": "宁波某汽车电子厂",
        "industry": "auto",
        "region": "east",
        "model": "c100",
        "year": 2025,
        "annualSavingWan": 5.1,
        "paybackYears": 4.3,
        "highlight": "单台一体柜，3 天完成并网，不影响产线排产。"
      },
      {
        "id": "c03",
        "title": "苏州某精密电子厂",
        "industry": "electronics",
        "region": "east",
        "model": "c500",
        "year": 2024,
        "annualSavingWan": 22.8,
        "paybackYears": 3.8,
        "highlight": "需量管理与峰谷套利双收益，最大需量下降 21%。"
      },
      {
        "id": "c04",
        "title": "深圳某消费电子园区",
        "industry": "electronics",
        "region": "south",
        "model": "c500",
        "year": 2025,
        "annualSavingWan": 24.6,
        "paybackYears": 3.6,
        "highlight": "园区 3 台并联，统一 EMS 调度，优先供给洁净车间。"
      },
      {
        "id": "c05",
        "title": "绍兴某印染集团",
        "industry": "textile",
        "region": "east",
        "model": "c250",
        "year": 2023,
        "annualSavingWan": 12.9,
        "paybackYears": 3.5,
        "highlight": "夏季尖峰负荷削峰 18%，蒸汽与电力负荷错峰运行。"
      },
      {
        "id": "c06",
        "title": "佛山某食品加工厂",
        "industry": "food",
        "region": "south",
        "model": "c100",
        "year": 2025,
        "annualSavingWan": 6.4,
        "paybackYears": 3.9,
        "highlight": "冷库负荷与储能错峰运行，夜间谷电预冷。"
      },
      {
        "id": "c07",
        "title": "郑州某冷链物流园",
        "industry": "logistics",
        "region": "central",
        "model": "c250",
        "year": 2024,
        "annualSavingWan": 11.2,
        "paybackYears": 4.1,
        "highlight": "冷藏车充电与储能协同，压低晚高峰需量。"
      },
      {
        "id": "c08",
        "title": "成都某商业综合体",
        "industry": "commercial",
        "region": "west",
        "model": "c500",
        "year": 2025,
        "annualSavingWan": 21.4,
        "paybackYears": 3.9,
        "highlight": "中央空调与照明负荷联合优化，谷段蓄冷蓄电。"
      },
      {
        "id": "c09",
        "title": "天津某物流枢纽",
        "industry": "logistics",
        "region": "north",
        "model": "c250",
        "year": 2024,
        "annualSavingWan": 10.8,
        "paybackYears": 4.2,
        "highlight": "夜间谷电充电，白天分时放电，分拣线不停机。"
      },
      {
        "id": "c10",
        "title": "武汉某电子制造基地",
        "industry": "electronics",
        "region": "central",
        "model": "c500",
        "year": 2023,
        "annualSavingWan": 23.5,
        "paybackYears": 3.7,
        "highlight": "二期扩容后组成 2.5 MW 方阵，需量电费下降 19%。"
      }
    ],
    "process": [
      {
        "step": "01",
        "title": "现场勘察",
        "text": "读取 12 个月电费单与负荷曲线，确认峰谷价差、变压器余量与并网条件。"
      },
      {
        "step": "02",
        "title": "方案与选型",
        "text": "按配变容量给出建议功率与容量，锁定 1–3 款机型并出具收益测算。"
      },
      {
        "step": "03",
        "title": "交付并网",
        "text": "预集成设备进场，2 小时内完成吊装，90 分钟内完成并网调试。"
      },
      {
        "step": "04",
        "title": "运维托管",
        "text": "云端 EMS 监测电池健康状态，每季度现场巡检，5 年质保。"
      }
    ],
    "faq": [
      {
        "q": "储能系统的回收期一般多久？",
        "a": "按本页默认参数（C100、峰谷价差 0.70 元/kWh、每日 1 次循环、年运行 330 天）测算，静态回收期约 5.03 年；价差越大、循环次数越多，回收期越短。"
      },
      {
        "q": "2 小时备电时长是怎么确定的？",
        "a": "选型向导按配变容量的 15% 取建议功率，按 2 小时取建议容量：例如 630 kVA 配变对应 94.5 kW / 189 kWh。"
      },
      {
        "q": "年运维成本怎么计算？",
        "a": "按初始投资的 1.5% 计取，用于巡检、备件与平台服务。"
      },
      {
        "q": "测算结果能当作合同报价吗？",
        "a": "不能。本页是教学与选型演示用的静态测算，不含现场条件、电价政策与税费差异，正式报价以商务人员出具的方案为准。"
      }
    ]
  };
});
