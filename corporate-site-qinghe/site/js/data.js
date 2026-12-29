/* 青禾庭院设计工作室 · 站点数据（原创示例内容，虚构客户与项目） */
window.QH_DATA = {
  studio: {
    name: "青禾庭院设计工作室",
    short: "青禾",
    tagline: "把一方小院，交给四季打理。",
    phone: "400-018-2026",
    email: "hello@qinghe-garden.example",
    address: "杭州市西湖区青禾路 18 号（虚构地址）",
    hours: "周一至周六 9:00–18:00"
  },
  categories: [
    { id: "all", label: "全部" },
    { id: "courtyard", label: "私家庭院" },
    { id: "terrace", label: "露台与屋顶" },
    { id: "commercial", label: "商业景观" },
    { id: "wellness", label: "康养花园" }
  ],
  cases: [
    { id: "c01", title: "松间小院", category: "courtyard", city: "苏州", area: 180, duration: 45, budget: "46 万", summary: "以一棵老黑松为圆心，重新安排入户动线、茶席与雨水花园。", tags: ["雨水花园", "枯山水", "夜间照明"], art: "courtyard", palette: ["#dcebe0", "#5d8f6f", "#2f5d45", "#e9c886"] },
    { id: "c02", title: "听雨天井", category: "courtyard", city: "上海", area: 90, duration: 35, budget: "26 万", summary: "老洋房天井的采光改造：白砂、青石与一株南天竹，雨天可听檐水。", tags: ["天井", "青石", "低维护"], art: "courtyard", palette: ["#e6e2d6", "#7c9a86", "#3e5a4c", "#c9a25e"] },
    { id: "c03", title: "栖云露台", category: "terrace", city: "杭州", area: 60, duration: 28, budget: "18 万", summary: "22 层公寓露台：轻质种植箱、防风廊架与可移动的户外座椅。", tags: ["屋顶荷载", "防风", "轻质种植"], art: "terrace", palette: ["#dbe7ee", "#6f9aa8", "#2e5561", "#e8c58b"] },
    { id: "c04", title: "半坡天台", category: "terrace", city: "南京", area: 130, duration: 40, budget: "33 万", summary: "把闲置天台改成可聚会、可独处的两层花园，夜晚有灯带与星图。", tags: ["廊架", "灯带", "聚会"], art: "terrace", palette: ["#dfe4ef", "#7a86b0", "#3b4468", "#f0c987"] },
    { id: "c05", title: "禾集茶室", category: "commercial", city: "莫干山", area: 240, duration: 60, budget: "72 万", summary: "茶室入口的序列水景与竹林夹道，让客人在三十步内慢下来。", tags: ["水景", "竹林", "入口序列"], art: "commercial", palette: ["#e3ead9", "#6e9360", "#33492f", "#dcb46a"] },
    { id: "c06", title: "白鹭民宿", category: "commercial", city: "大理", area: 420, duration: 75, budget: "96 万", summary: "民宿六间客房的独享小院与共享泳池花园，统一材料、各自成景。", tags: ["民宿", "泳池", "统一材料"], art: "commercial", palette: ["#dff0ee", "#5fa8a0", "#245c5a", "#f2d49b"] },
    { id: "c07", title: "颐园康养角", category: "wellness", city: "杭州", area: 300, duration: 55, budget: "58 万", summary: "适老化花园：无高差步道、扶手座椅、可触摸的香草与药草种植床。", tags: ["无障碍", "香草药草", "休憩节点"], art: "wellness", palette: ["#e9efdc", "#8aa86a", "#4a6437", "#f0d08e"] },
    { id: "c08", title: "晚晴花园", category: "wellness", city: "成都", area: 150, duration: 38, budget: "29 万", summary: "为认知症长者设计的环形散步道，以气味与色彩标记回家的方向。", tags: ["环形步道", "五感", "低敏植物"], art: "wellness", palette: ["#f1e7dd", "#b08a7a", "#6a4a44", "#f3cf8a"] }
  ],
  packages: [
    { id: "p1", name: "基础设计", price: "¥3,800 起", unit: "按宅院计", best: false, summary: "适合 60㎡ 以内的小院或露台，解决“从无到有”的布局问题。", items: ["现场勘测 1 次（2 小时内）", "平面布局方案 1 套", "植物配置清单（约 30 种）", "电子版施工图（PDF）", "1 次线上方案讲解"] },
    { id: "p2", name: "全案设计", price: "¥120–180 /㎡", unit: "按设计面积计", best: true, summary: "从方案到施工图、材料清单与现场交底，适合 60㎡ 以上的庭院与露台。", items: ["深度勘测 + 排水/日照分析", "方案效果图 3 张 + 鸟瞰图 1 张", "全套施工图（水电、铺装、植物、照明）", "材料与苗木清单（含预算表）", "4 次现场交底 + 完工验收", "完工后 1 次养护指导"] },
    { id: "p3", name: "监理与养护", price: "¥1,200 /月起", unit: "按次计", best: false, summary: "已有设计方案，或已经完工的院子——我们负责让它按图落地、四季常青。", items: ["施工关键节点到场监理", "苗木进场验收", "季度养护（修剪、施肥、病虫害）", "线上养护问答不限次", "年度焕新建议 1 份"] }
  ],
  process: [
    { no: "01", title: "聊聊", text: "线上 30 分钟，听你说想要的院子、预算与生活场景。" },
    { no: "02", title: "上门勘测", text: "记录日照、风向、排水、土壤与既有管线，现场确定设计边界。" },
    { no: "03", title: "方案与图纸", text: "两轮方案修改，定稿后出全套施工图与苗木清单。" },
    { no: "04", title: "落地与养护", text: "现场交底、苗木验收与完工验收，交付养护手册。" }
  ],
  testimonials: [
    { quote: "设计师把我们的预算花在了最该花的地方：排水和土壤。入住一年，院子比刚完工时更好看。", who: "陈女士", role: "私家庭院业主 · 苏州" },
    { quote: "茶室入口改完之后，客人愿意多坐半小时。施工期间每周都有进度照片。", who: "周先生", role: "茶室主理人 · 莫干山" },
    { quote: "无障碍坡道和香草台真的做进了方案里，而不是口号。", who: "刘园长", role: "社区康养中心 · 杭州" }
  ],
  faq: [
    { q: "估算器的价格准吗？", a: "估算器按“类型基准单价 × 风格系数 × 面积 + 选配项”给出 ±10% 的参考区间，用来判断预算量级；最终报价以现场勘测后的清单为准。" },
    { q: "设计费包含施工吗？", a: "不包含。我们是纯设计工作室，可以推荐合作施工方并代为交底与验收，也可以只出图由你自行安排施工。" },
    { q: "多久能出方案？", a: "60㎡ 以内约 10–14 个工作日，60–240㎡ 约 15–25 个工作日，包含两轮方案修改。" },
    { q: "异地项目接吗？", a: "江浙沪皖优先；其他城市可在视频勘测后承接全案设计，差旅费按实结算。" }
  ]
};
