/* 汐岸人才港 · app.js — 纯静态交互（无外链、无网络请求、无浏览器存储） */
(function () {
  "use strict";

  // 与 assets/jobs.json 逐字段一致（由 verify.mjs 比对）
  var DATA = {
  "brand": {
    "name": "汐岸人才港",
    "en": "TIDESHORE TALENT PORT",
    "park": "澜港滨海文旅产业园区",
    "tagline": "在海岸线上，找一份和风景一起上班的工作",
    "subtitle": "汐岸人才港是澜港滨海文旅产业园区官方招聘平台（虚构品牌演示），汇集园区内文旅运营、酒店民宿、品牌营销、研学教育与数字技术五类岗位。",
    "contactEmail": "hr-demo@tideshore.example",
    "contactPhone": "400-000-8315",
    "address": "澜港市潮音大道 1 号滨海文旅产业园区（虚构地址）"
  },
  "categories": [
    { "id": "operations", "name": "文旅运营" },
    { "id": "hospitality", "name": "酒店民宿" },
    { "id": "marketing", "name": "品牌营销" },
    { "id": "education", "name": "研学教育" },
    { "id": "tech", "name": "数字技术" }
  ],
  "cities": [
    { "id": "langang", "name": "澜港市" },
    { "id": "wuyu", "name": "雾屿市" },
    { "id": "qinglan", "name": "青岚市" },
    { "id": "beijia", "name": "北岬市" },
    { "id": "qiwang", "name": "栖湾市" }
  ],
  "types": [
    { "id": "full", "name": "全职" },
    { "id": "part", "name": "兼职" },
    { "id": "intern", "name": "实习" }
  ],
  "experiences": [
    { "id": "fresh", "name": "应届 / 1 年内" },
    { "id": "junior", "name": "1–3 年" },
    { "id": "mid", "name": "3–5 年" },
    { "id": "senior", "name": "5 年以上" }
  ],
  "salaryThresholds": [8, 12, 18, 25],
  "pageSize": 6,
  "jobs": [
    {
      "id": "j01", "title": "文旅项目运营专员", "employer": "拾潮文旅集团", "category": "operations", "city": "langang",
      "type": "full", "experience": "junior", "salaryMin": 9, "salaryMax": 13, "postedAt": "2026-12-28", "match": 92,
      "summary": "负责滨海景区亲子活动与市集项目的日常运营、排期协调与现场执行。",
      "duties": ["跟进活动排期、物料与供应商对接", "整理活动复盘数据并输出改进清单", "维护商户与演艺团队的日常沟通"],
      "requirements": ["1–3 年活动运营或文旅项目经验", "能适应节假日轮班与户外现场工作", "熟练使用表格与在线协作文档"],
      "benefits": ["五险一金", "项目奖金", "员工餐补", "年度体检"],
      "employerInfo": "拾潮文旅集团专注滨海休闲度假街区运营，运营澜港潮音湾与北岬帆影半岛两处文旅项目。"
    },
    {
      "id": "j02", "title": "滨海民宿店长", "employer": "雾屿海盐民宿", "category": "hospitality", "city": "wuyu",
      "type": "full", "experience": "mid", "salaryMin": 12, "salaryMax": 18, "postedAt": "2026-12-26", "match": 88,
      "summary": "全面负责雾屿海盐民宿的入住体验、房态管理与小团队排班。",
      "duties": ["管理 18 间客房的房态、清洁与设施维护", "处理住客投诉与差评回访", "带教管家团队并控制运营成本"],
      "requirements": ["3–5 年精品民宿或酒店运营经验", "普通话标准，具备基础英语接待能力", "有排班与成本核算经验"],
      "benefits": ["五险一金", "包住宿", "季度绩效", "年底双薪"],
      "employerInfo": "雾屿海盐民宿位于雾屿市南湾渔村，由旧渔港仓库改造而成，主打海景院落与手作早餐。"
    },
    {
      "id": "j03", "title": "新媒体内容策划", "employer": "潮汐线文化传媒", "category": "marketing", "city": "langang",
      "type": "full", "experience": "junior", "salaryMin": 8, "salaryMax": 12, "postedAt": "2026-12-30", "match": 95,
      "summary": "为园区官方账号与文旅品牌策划短视频选题、图文专题与线上互动。",
      "duties": ["产出周度选题与脚本", "对接摄影师与达人完成内容拍摄", "跟踪数据并复盘内容表现"],
      "requirements": ["1–3 年新媒体运营经验", "文字功底好，熟悉短视频平台玩法", "能提供个人作品链接或作品集"],
      "benefits": ["五险一金", "弹性打卡", "内容爆款奖金"],
      "employerInfo": "潮汐线文化传媒服务澜港本地文旅品牌，团队 20 人，专注海岸生活方式内容。"
    },
    {
      "id": "j04", "title": "研学课程设计师", "employer": "青岚海洋研学中心", "category": "education", "city": "qinglan",
      "type": "full", "experience": "mid", "salaryMin": 11, "salaryMax": 16, "postedAt": "2026-12-24", "match": 90,
      "summary": "面向中小学生设计海洋生态与潮间带主题的研学课程与任务手册。",
      "duties": ["研发 1–3 日海洋研学课程包", "配合导师完成课程试讲与迭代", "整理课程安全预案与评估表"],
      "requirements": ["3–5 年课程设计或教育产品经验", "有自然教育、地理或生物背景优先", "能接受周末营地驻场"],
      "benefits": ["五险一金", "寒暑假调休", "课程研发奖金"],
      "employerInfo": "青岚海洋研学中心运营青岚湾自然学校，与本地中小学合作开展海洋主题营地课程。"
    },
    {
      "id": "j05", "title": "前端开发工程师", "employer": "汐岸数字科技", "category": "tech", "city": "langang",
      "type": "full", "experience": "senior", "salaryMin": 20, "salaryMax": 30, "postedAt": "2026-12-29", "match": 98,
      "summary": "负责园区招聘平台与智慧景区小程序的前端架构与性能优化。",
      "duties": ["搭建组件库与前端工程规范", "优化首屏加载与无障碍体验", "参与需求评审与代码评审"],
      "requirements": ["5 年以上前端开发经验", "精通原生 JavaScript 与可访问性规范", "有大型单页应用性能优化案例"],
      "benefits": ["五险一金", "弹性工作", "技术分享日", "年度体检"],
      "employerInfo": "汐岸数字科技为滨海文旅园区提供数字化产品，负责票务、导览与人才平台研发。"
    },
    {
      "id": "j06", "title": "园区客户服务专员", "employer": "汐岸园区运营", "category": "operations", "city": "beijia",
      "type": "full", "experience": "fresh", "salaryMin": 6, "salaryMax": 8, "postedAt": "2026-12-22", "match": 82,
      "summary": "在园区游客中心负责咨询引导、失物登记与商户联络。",
      "duties": ["接待游客咨询并指引路线", "登记并回访失物与投诉", "协助园区活动秩序维护"],
      "requirements": ["应届生或 1 年内工作经验", "亲和力强，普通话流利", "会基础英语口语者优先"],
      "benefits": ["五险一金", "轮班补贴", "免费园区通行"],
      "employerInfo": "汐岸园区运营负责北岬帆影半岛园区的游客服务、安保与商户协调。"
    },
    {
      "id": "j07", "title": "民宿管家", "employer": "栖湾木屋民宿", "category": "hospitality", "city": "qiwang",
      "type": "full", "experience": "junior", "salaryMin": 7, "salaryMax": 10, "postedAt": "2026-12-25", "match": 86,
      "summary": "负责住客全流程接待、院落早餐服务与房态整理。",
      "duties": ["完成入住、退房与行李接送", "制作院落手作早餐", "维护客房与公区秩序"],
      "requirements": ["1–3 年民宿或酒店服务经验", "细致有耐心，能住店", "会基础咖啡制作优先"],
      "benefits": ["包吃住", "季度奖金", "五险一金"],
      "employerInfo": "栖湾木屋民宿由 12 栋独立木屋组成，主打海岸森林徒步与晨间瑜伽。"
    },
    {
      "id": "j08", "title": "品牌活动策划", "employer": "潮汐线文化传媒", "category": "marketing", "city": "wuyu",
      "type": "full", "experience": "mid", "salaryMin": 13, "salaryMax": 19, "postedAt": "2026-12-27", "match": 91,
      "summary": "策划滨海音乐节、海岸市集等品牌活动并负责落地执行。",
      "duties": ["撰写活动方案与预算", "统筹舞台、市集与志愿者资源", "撰写结案报告与商务复盘"],
      "requirements": ["3–5 年活动策划经验", "具备大型活动现场统筹能力", "能接受户外与夜间布场"],
      "benefits": ["五险一金", "项目提成", "调休制度"],
      "employerInfo": "潮汐线文化传媒每年策划多场海岸主题市集与音乐活动。"
    },
    {
      "id": "j09", "title": "研学带队导师", "employer": "青岚海洋研学中心", "category": "education", "city": "langang",
      "type": "part", "experience": "fresh", "salaryMin": 5, "salaryMax": 7, "postedAt": "2026-12-21", "match": 80,
      "summary": "周末与假期带领亲子家庭完成潮间带观察与净滩研学任务。",
      "duties": ["带队讲解海洋生态知识", "维持营员安全与秩序", "回收并整理课程反馈表"],
      "requirements": ["应届生或在校生均可", "喜爱户外与自然教育", "具备基础急救知识优先"],
      "benefits": ["课时补贴", "交通补贴", "免费培训"],
      "employerInfo": "青岚海洋研学中心在澜港与青岚运营多个自然教育营地。"
    },
    {
      "id": "j10", "title": "数据分析师", "employer": "汐岸数字科技", "category": "tech", "city": "qinglan",
      "type": "full", "experience": "mid", "salaryMin": 15, "salaryMax": 22, "postedAt": "2026-12-29", "match": 94,
      "summary": "分析园区客流、票务与招聘平台数据，输出可视化经营报表。",
      "duties": ["建立客流与收入指标看板", "完成活动复盘与预测", "协同产品与运营提出数据建议"],
      "requirements": ["3–5 年数据分析经验", "熟练使用 SQL 与可视化工具", "统计或数学相关专业优先"],
      "benefits": ["五险一金", "弹性工作", "年度学习基金"],
      "employerInfo": "汐岸数字科技是园区数字化服务商，负责智慧文旅数据平台建设。"
    },
    {
      "id": "j11", "title": "景区直播主播", "employer": "拾潮文旅集团", "category": "marketing", "city": "beijia",
      "type": "part", "experience": "junior", "salaryMin": 6, "salaryMax": 12, "postedAt": "2026-12-23", "match": 78,
      "summary": "在帆影半岛景区进行户外直播，介绍门票套餐与节庆活动。",
      "duties": ["策划并执行每日直播场次", "与观众互动并介绍产品", "整理直播数据与话术"],
      "requirements": ["1–3 年直播或主持经验", "镜头感好，抗压能力强", "可接受户外与节假日排班"],
      "benefits": ["按场结算", "销售提成", "景区交通补贴"],
      "employerInfo": "拾潮文旅集团运营北岬帆影半岛景区，节庆活动丰富。"
    },
    {
      "id": "j12", "title": "酒店前厅主管", "employer": "澜港潮音国际酒店", "category": "hospitality", "city": "langang",
      "type": "full", "experience": "mid", "salaryMin": 10, "salaryMax": 14, "postedAt": "2026-12-20", "match": 84,
      "summary": "负责酒店前厅接待、入住流程与前台团队管理。",
      "duties": ["统筹前台排班与培训", "处理会员与 OTA 订单异常", "提升入住满意度与差评处理效率"],
      "requirements": ["3–5 年前厅或客服主管经验", "熟悉酒店管理系统", "英语口语可日常沟通"],
      "benefits": ["五险一金", "员工食堂", "季度奖金"],
      "employerInfo": "澜港潮音国际酒店拥有 160 间海景客房，是澜港滨海文旅园区的标志性酒店。"
    },
    {
      "id": "j13", "title": "文旅产品经理", "employer": "拾潮文旅集团", "category": "operations", "city": "qinglan",
      "type": "full", "experience": "senior", "salaryMin": 18, "salaryMax": 26, "postedAt": "2026-12-28", "match": 96,
      "summary": "负责滨海度假产品线的规划、定价与迭代，连接资源方与渠道。",
      "duties": ["设计 2–3 日滨海度假套餐", "制定定价与渠道合作策略", "跟踪产品数据并优化体验"],
      "requirements": ["5 年以上旅游产品经验", "具备完整产品从 0 到 1 的经历", "较强商业谈判能力"],
      "benefits": ["五险一金", "年度旅游基金", "项目分红"],
      "employerInfo": "拾潮文旅集团是澜港本地文旅产品运营商，覆盖街区、景区与度假套餐。"
    },
    {
      "id": "j14", "title": "UI/UX 设计师", "employer": "汐岸数字科技", "category": "tech", "city": "langang",
      "type": "full", "experience": "junior", "salaryMin": 12, "salaryMax": 17, "postedAt": "2026-12-26", "match": 93,
      "summary": "负责招聘平台与景区导览产品的界面、交互与设计系统维护。",
      "duties": ["输出高保真界面与交互原型", "维护设计规范与组件库", "参与用户访谈与可用性测试"],
      "requirements": ["1–3 年 UI/UX 设计经验", "熟悉响应式与无障碍设计", "能提供作品集"],
      "benefits": ["五险一金", "弹性打卡", "设计工具报销"],
      "employerInfo": "汐岸数字科技设计团队负责园区所有线上产品的体验设计。"
    },
    {
      "id": "j15", "title": "海洋研学讲师", "employer": "雾屿海洋课堂", "category": "education", "city": "wuyu",
      "type": "full", "experience": "junior", "salaryMin": 8, "salaryMax": 11, "postedAt": "2026-12-24", "match": 87,
      "summary": "面向亲子家庭讲授海洋生物与海岸地质课程。",
      "duties": ["准备课程教具与讲解稿", "完成室内与潮间带现场教学", "维护营员安全与出勤记录"],
      "requirements": ["1–3 年教学或科普讲解经验", "普通话标准，表达生动", "可接受周末排班"],
      "benefits": ["五险一金", "课时津贴", "免费培训"],
      "employerInfo": "雾屿海洋课堂在雾屿市开设亲子海洋科普课程与夏令营。"
    },
    {
      "id": "j16", "title": "园艺景观维护员", "employer": "汐岸园区运营", "category": "operations", "city": "qiwang",
      "type": "part", "experience": "fresh", "salaryMin": 4, "salaryMax": 6, "postedAt": "2026-12-19", "match": 72,
      "summary": "负责园区花境、草坪与滨海步道的日常养护。",
      "duties": ["完成浇水、修剪与施肥", "记录植物病虫害情况", "协助节庆花卉布置"],
      "requirements": ["应届生或 1 年内经验", "能适应户外体力工作", "有园艺基础优先"],
      "benefits": ["交通补贴", "高温补贴", "意外保险"],
      "employerInfo": "汐岸园区运营负责栖湾滨海公园的绿化与景观维护。"
    },
    {
      "id": "j17", "title": "品牌视觉设计师", "employer": "潮汐线文化传媒", "category": "marketing", "city": "qinglan",
      "type": "full", "experience": "junior", "salaryMin": 9, "salaryMax": 14, "postedAt": "2026-12-23", "match": 85,
      "summary": "为文旅品牌设计视觉物料、活动主视觉与周边产品。",
      "duties": ["产出活动主视觉与延展物料", "协助品牌手册与导视设计", "对接印刷与制作供应商"],
      "requirements": ["1–3 年平面或视觉设计经验", "熟悉印刷工艺与规范", "能提供完整作品集"],
      "benefits": ["五险一金", "项目奖金", "调休制度"],
      "employerInfo": "潮汐线文化传媒为多个滨海品牌提供视觉与内容服务。"
    },
    {
      "id": "j18", "title": "后端开发工程师", "employer": "汐岸数字科技", "category": "tech", "city": "langang",
      "type": "full", "experience": "mid", "salaryMin": 18, "salaryMax": 25, "postedAt": "2026-12-27", "match": 97,
      "summary": "负责票务、预约与招聘平台的后端服务设计与维护。",
      "duties": ["设计与开发业务接口", "优化数据库与系统稳定性", "参与线上值班与故障排查"],
      "requirements": ["3–5 年后端开发经验", "熟悉关系型数据库与缓存", "有高并发接口优化经验优先"],
      "benefits": ["五险一金", "弹性工作", "年度体检", "技术分享"],
      "employerInfo": "汐岸数字科技为园区多个文旅产品提供后端技术支持。"
    },
    {
      "id": "j19", "title": "民宿运营实习生", "employer": "雾屿海盐民宿", "category": "hospitality", "city": "wuyu",
      "type": "intern", "experience": "fresh", "salaryMin": 3, "salaryMax": 4, "postedAt": "2026-12-18", "match": 70,
      "summary": "协助民宿日常接待、线上内容维护与住客体验整理。",
      "duties": ["协助入住接待与客房检查", "整理住客问卷与点评回复", "拍摄院落与早餐日常素材"],
      "requirements": ["在校生或应届生", "可实习 3 个月以上", "细心，愿意学习民宿运营"],
      "benefits": ["实习补贴", "包住宿", "实习证明"],
      "employerInfo": "雾屿海盐民宿是雾屿市南湾的精品海景民宿。"
    },
    {
      "id": "j20", "title": "文旅活动执行", "employer": "拾潮文旅集团", "category": "operations", "city": "beijia",
      "type": "full", "experience": "fresh", "salaryMin": 6, "salaryMax": 8, "postedAt": "2026-12-22", "match": 79,
      "summary": "配合活动策划完成现场布置、物料清点与秩序维护。",
      "duties": ["执行活动布场与撤场", "负责签到与游客引导", "记录现场问题并反馈"],
      "requirements": ["应届生或 1 年内经验", "体力好，可接受节假日工作", "有活动志愿经验优先"],
      "benefits": ["五险一金", "活动补贴", "员工餐补"],
      "employerInfo": "拾潮文旅集团在北岬帆影半岛常年举办海岸市集与节庆活动。"
    },
    {
      "id": "j21", "title": "大客户销售经理", "employer": "澜港潮音国际酒店", "category": "marketing", "city": "langang",
      "type": "full", "experience": "senior", "salaryMin": 16, "salaryMax": 28, "postedAt": "2026-12-25", "match": 89,
      "summary": "负责企业会议、团建与婚宴大客户的开发与维护。",
      "duties": ["开发并维护企业客户", "制定会议与宴会销售方案", "完成季度销售指标"],
      "requirements": ["5 年以上酒店或会展销售经验", "拥有本地企业客户资源", "优秀的商务谈判能力"],
      "benefits": ["五险一金", "销售提成", "年度奖金"],
      "employerInfo": "澜港潮音国际酒店拥有 600 平方米海景宴会厅，承接会议与婚宴。"
    },
    {
      "id": "j22", "title": "研学项目实习生", "employer": "青岚海洋研学中心", "category": "education", "city": "qinglan",
      "type": "intern", "experience": "fresh", "salaryMin": 3, "salaryMax": 4, "postedAt": "2026-12-17", "match": 73,
      "summary": "协助研学营地的签到、物资准备与活动记录。",
      "duties": ["整理营员名单与安全告知书", "协助布置课程场地与教具", "拍摄活动照片并归档"],
      "requirements": ["在校生或应届生", "可实习 2 个月以上", "喜欢与孩子相处"],
      "benefits": ["实习补贴", "营地餐食", "实习证明"],
      "employerInfo": "青岚海洋研学中心在青岚湾自然学校开展海洋主题营地课程。"
    },
    {
      "id": "j23", "title": "客服质检专员", "employer": "汐岸园区运营", "category": "operations", "city": "qiwang",
      "type": "full", "experience": "junior", "salaryMin": 7, "salaryMax": 9, "postedAt": "2026-12-21", "match": 76,
      "summary": "抽检游客服务与民宿客服录音，整理服务质量周报。",
      "duties": ["按标准抽检服务记录", "统计常见问题与改进建议", "配合培训团队完成案例复盘"],
      "requirements": ["1–3 年客服或质检经验", "耐心细致，文字表达清晰", "熟练使用表格工具"],
      "benefits": ["五险一金", "轮班补贴", "节日福利"],
      "employerInfo": "汐岸园区运营负责栖湾片区游客服务与客服质量管理。"
    },
    {
      "id": "j24", "title": "短视频剪辑师", "employer": "雾屿海洋课堂", "category": "marketing", "city": "wuyu",
      "type": "full", "experience": "junior", "salaryMin": 8, "salaryMax": 12, "postedAt": "2026-12-26", "match": 83,
      "summary": "剪辑海洋研学与亲子活动短视频，负责节奏与字幕包装。",
      "duties": ["完成短视频剪辑与调色", "输出字幕、封面与多平台版本", "配合策划优化选题"],
      "requirements": ["1–3 年视频剪辑经验", "熟悉主流剪辑软件", "能提供个人作品链接"],
      "benefits": ["五险一金", "弹性打卡", "爆款奖金"],
      "employerInfo": "雾屿海洋课堂通过短视频分享海洋科普与营地日常。"
    },
    {
      "id": "j25", "title": "智慧景区运维工程师", "employer": "汐岸数字科技", "category": "tech", "city": "beijia",
      "type": "full", "experience": "mid", "salaryMin": 13, "salaryMax": 19, "postedAt": "2026-12-24", "match": 88,
      "summary": "维护景区闸机、监控与网络设备的稳定运行。",
      "duties": ["巡检服务器与现场终端", "处理票务与导览系统故障", "编写运维文档与应急预案"],
      "requirements": ["3–5 年运维或网络工程经验", "能接受景区现场故障响应", "熟悉 Linux 基础操作"],
      "benefits": ["五险一金", "值班补贴", "年度体检"],
      "employerInfo": "汐岸数字科技负责北岬帆影半岛智慧景区系统运维。"
    },
    {
      "id": "j26", "title": "前厅接待", "employer": "澜港潮音国际酒店", "category": "hospitality", "city": "langang",
      "type": "part", "experience": "junior", "salaryMin": 5, "salaryMax": 7, "postedAt": "2026-12-20", "match": 74,
      "summary": "负责前台入住退房办理与宾客问询。",
      "duties": ["办理入住与退房手续", "回应宾客咨询与叫车需求", "交接班记录与房卡管理"],
      "requirements": ["1–3 年前台或服务经验", "可接受晚班轮值", "英语基础沟通优先"],
      "benefits": ["夜班补贴", "员工餐", "转正机会"],
      "employerInfo": "澜港潮音国际酒店是园区内规模最大的海景酒店。"
    },
    {
      "id": "j27", "title": "文旅招商专员", "employer": "汐岸园区运营", "category": "operations", "city": "langang",
      "type": "full", "experience": "mid", "salaryMin": 11, "salaryMax": 16, "postedAt": "2026-12-29", "match": 86,
      "summary": "负责园区商铺与文创工坊的招商洽谈与入驻服务。",
      "duties": ["拓展并筛选意向品牌", "起草招商合作方案与合同要点", "协助商户落地开业"],
      "requirements": ["3–5 年商业招商或地产运营经验", "熟悉文旅商业业态", "较强的沟通与谈判能力"],
      "benefits": ["五险一金", "招商提成", "年度体检"],
      "employerInfo": "汐岸园区运营负责澜港滨海文旅园区的商业招商与运营。"
    },
    {
      "id": "j28", "title": "自然教育导师", "employer": "北岬帆影营地", "category": "education", "city": "beijia",
      "type": "full", "experience": "junior", "salaryMin": 7, "salaryMax": 10, "postedAt": "2026-12-23", "match": 81,
      "summary": "带领亲子家庭完成海岸徒步、观鸟与自然笔记课程。",
      "duties": ["准备徒步路线与安全装备", "带领自然观察并讲解", "收集家长反馈并优化路线"],
      "requirements": ["1–3 年营地或自然教育经验", "能适应户外徒步", "有户外急救证书优先"],
      "benefits": ["五险一金", "营地餐食", "课时津贴"],
      "employerInfo": "北岬帆影营地位于北岬半岛海岸线，提供徒步与观鸟课程。"
    },
    {
      "id": "j29", "title": "海外市场专员", "employer": "栖湾木屋民宿", "category": "marketing", "city": "qiwang",
      "type": "full", "experience": "senior", "salaryMin": 15, "salaryMax": 24, "postedAt": "2026-12-27", "match": 92,
      "summary": "拓展海外预订渠道与英文内容运营，提升境外客源占比。",
      "duties": ["维护海外 OTA 与直订渠道", "撰写英文社媒与邮件营销内容", "分析客源结构与投放效果"],
      "requirements": ["5 年以上海外市场或跨境运营经验", "英语可作为工作语言", "熟悉国际 OTA 平台"],
      "benefits": ["五险一金", "海外出差补贴", "年度奖金"],
      "employerInfo": "栖湾木屋民宿正在拓展海外海岸度假客源。"
    },
    {
      "id": "j30", "title": "测试工程师", "employer": "汐岸数字科技", "category": "tech", "city": "qinglan",
      "type": "full", "experience": "junior", "salaryMin": 11, "salaryMax": 15, "postedAt": "2026-12-28", "match": 91,
      "summary": "负责招聘平台与票务系统的功能测试与回归用例维护。",
      "duties": ["编写并执行测试用例", "跟踪缺陷闭环并输出报告", "维护自动化回归脚本"],
      "requirements": ["1–3 年软件测试经验", "熟悉 Web 测试与基础自动化", "细致，有良好沟通习惯"],
      "benefits": ["五险一金", "弹性打卡", "年度体检"],
      "employerInfo": "汐岸数字科技测试团队负责园区线上系统的质量保障。"
    }
  ]
};

  var CAT_MAP = {};
  var CITY_MAP = {};
  var TYPE_MAP = {};
  var EXP_MAP = {};
  var JOB_MAP = {};
  (function buildMaps() {
    var i;
    for (i = 0; i < DATA.categories.length; i++) CAT_MAP[DATA.categories[i].id] = DATA.categories[i].name;
    for (i = 0; i < DATA.cities.length; i++) CITY_MAP[DATA.cities[i].id] = DATA.cities[i].name;
    for (i = 0; i < DATA.types.length; i++) TYPE_MAP[DATA.types[i].id] = DATA.types[i].name;
    for (i = 0; i < DATA.experiences.length; i++) EXP_MAP[DATA.experiences[i].id] = DATA.experiences[i].name;
    for (i = 0; i < DATA.jobs.length; i++) JOB_MAP[DATA.jobs[i].id] = DATA.jobs[i];
  })();

  var state = {
    q: "",
    category: "all",
    city: "all",
    type: "all",
    exp: "all",
    salary: 0,
    sort: "latest",
    onlyFav: false,
    page: 1,
    selectedId: null
  };
  var favorites = {};
  var receiptSerial = 0;
  var lastDetailTrigger = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formatSalary(job) {
    return job.salaryMin + "–" + job.salaryMax + " 千/月";
  }
  function hasFav(favList, id) {
    if (!favList) return false;
    if (Array.isArray(favList)) return favList.indexOf(id) >= 0;
    return favList[id] === true;
  }

  /* ---------- Pure logic ---------- */
  function filterJobs(s, favList) {
    var q = String(s.q || "").trim().toLowerCase();
    var out = [];
    for (var i = 0; i < DATA.jobs.length; i++) {
      var j = DATA.jobs[i];
      if (s.category && s.category !== "all" && j.category !== s.category) continue;
      if (s.city && s.city !== "all" && j.city !== s.city) continue;
      if (s.type && s.type !== "all" && j.type !== s.type) continue;
      if (s.exp && s.exp !== "all" && j.experience !== s.exp) continue;
      if (s.salary && Number(s.salary) > 0 && j.salaryMin < Number(s.salary)) continue;
      if (s.onlyFav && !hasFav(favList, j.id)) continue;
      if (q) {
        var hay = (j.title + " " + j.employer + " " + j.summary + " " + CAT_MAP[j.category] + " " + CITY_MAP[j.city]).toLowerCase();
        if (hay.indexOf(q) < 0) continue;
      }
      out.push(j);
    }
    return out;
  }

  function sortJobs(list, sortKey) {
    var copy = list.slice();
    copy.sort(function (a, b) {
      if (sortKey === "salary") {
        if (b.salaryMax !== a.salaryMax) return b.salaryMax - a.salaryMax;
        if (b.salaryMin !== a.salaryMin) return b.salaryMin - a.salaryMin;
      } else if (sortKey === "match") {
        if (b.match !== a.match) return b.match - a.match;
      } else {
        if (b.postedAt !== a.postedAt) return b.postedAt < a.postedAt ? -1 : 1;
      }
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    return copy;
  }

  function paginate(list, page, pageSize) {
    var size = pageSize || DATA.pageSize;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    var p = Math.min(Math.max(1, Number(page) || 1), totalPages);
    var start = (p - 1) * size;
    return { page: p, totalPages: totalPages, items: list.slice(start, start + size), total: list.length };
  }

  function countByCity(jobs) {
    var list = jobs || DATA.jobs;
    var counts = {};
    for (var i = 0; i < list.length; i++) counts[list[i].city] = (counts[list[i].city] || 0) + 1;
    var out = [];
    for (var c = 0; c < DATA.cities.length; c++) {
      out.push({ id: DATA.cities[c].id, name: DATA.cities[c].name, count: counts[DATA.cities[c].id] || 0 });
    }
    return out;
  }

  function averageStartByCategory(jobs) {
    var list = jobs || DATA.jobs;
    var out = [];
    for (var c = 0; c < DATA.categories.length; c++) {
      var id = DATA.categories[c].id;
      var sum = 0;
      var n = 0;
      for (var i = 0; i < list.length; i++) {
        if (list[i].category === id) {
          sum += list[i].salaryMin;
          n += 1;
        }
      }
      out.push({ id: id, name: DATA.categories[c].name, avg: n ? Math.round((sum / n) * 10) / 10 : 0, count: n });
    }
    return out;
  }

  function overallAvgStart(jobs) {
    var list = jobs || DATA.jobs;
    var sum = 0;
    for (var i = 0; i < list.length; i++) sum += list[i].salaryMin;
    return list.length ? Math.round((sum / list.length) * 10) / 10 : 0;
  }

  function validateApplication(values) {
    var errors = {};
    var name = String(values.name || "").trim();
    var email = String(values.email || "").trim();
    var phone = String(values.phone || "").trim();
    var resume = String(values.resume || "").trim();
    if (!values.job) errors.job = "请选择申请职位。";
    if (name.length < 2) errors.name = "请填写姓名（至少 2 个字）。";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "请填写有效的邮箱地址。";
    if (!/^1[3-9]\d{9}$/.test(phone)) errors.phone = "请填写 11 位手机号。";
    if (resume.length < 10) errors.resume = "简历摘要至少 10 个字。";
    else if (resume.length > 300) errors.resume = "简历摘要不超过 300 个字。";
    if (!values.avail) errors.avail = "请选择可到岗时间。";
    if (!values.terms) errors.terms = "请先勾选同意投递条款。";
    return { errors: errors, order: ["job", "name", "email", "phone", "resume", "avail", "terms"] };
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function nextReceiptId(now) {
    receiptSerial += 1;
    var d = now || new Date();
    var datePart = String(d.getFullYear()) + pad2(d.getMonth() + 1) + pad2(d.getDate());
    var seq = receiptSerial < 10000 ? ("0000" + receiptSerial).slice(-4) : String(receiptSerial);
    return "AP-" + datePart + "-" + seq;
  }

  /* ---------- DOM rendering ---------- */
  function renderCards(items) {
    var list = $("job-list");
    var html = "";
    for (var i = 0; i < items.length; i++) {
      var j = items[i];
      var fav = hasFav(favorites, j.id);
      html += '<li class="job-card">' +
        '<div class="job-main">' +
          '<button class="job-title-btn" type="button" data-open="' + j.id + '">' + esc(j.title) + '</button>' +
          '<p class="job-employer">' + esc(j.employer) + ' · ' + esc(CITY_MAP[j.city]) + ' · ' + esc(CAT_MAP[j.category]) + '</p>' +
          '<div class="job-tags">' +
            '<span class="tag tag-accent">' + esc(TYPE_MAP[j.type]) + '</span>' +
            '<span class="tag">' + esc(EXP_MAP[j.experience]) + '</span>' +
            '<span class="tag">匹配度 ' + j.match + '</span>' +
            '<span class="tag">' + esc(CITY_MAP[j.city]) + '</span>' +
          '</div>' +
          '<p class="job-summary">' + esc(j.summary) + '</p>' +
        '</div>' +
        '<div class="job-side">' +
          '<span class="job-salary">' + esc(formatSalary(j)) + '</span>' +
          '<span class="job-date">' + esc(j.postedAt) + '</span>' +
          '<button class="fav-btn" type="button" data-fav="' + j.id + '" aria-pressed="' + (fav ? "true" : "false") + '" aria-label="' + (fav ? "取消收藏 " : "收藏 ") + esc(j.title) + '">' + (fav ? "已收藏" : "收藏") + '</button>' +
        '</div>' +
      '</li>';
    }
    list.innerHTML = html;
  }

  function renderPager(totalPages, page) {
    var pager = $("pager");
    var html = '<button class="page-btn" type="button" data-page="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + ' aria-label="上一页">上一页</button>';
    for (var p = 1; p <= totalPages; p++) {
      html += '<button class="page-btn" type="button" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : "") + ' aria-label="第 ' + p + ' 页">' + p + '</button>';
    }
    html += '<button class="page-btn" type="button" data-page="' + (page + 1) + '"' + (page >= totalPages ? " disabled" : "") + ' aria-label="下一页">下一页</button>';
    pager.innerHTML = html;
  }

  function renderJobs() {
    var filtered = filterJobs(state, favorites);
    var sorted = sortJobs(filtered, state.sort);
    var paged = paginate(sorted, state.page);
    state.page = paged.page;
    $("result-count").textContent = "共 " + sorted.length + " 个职位 · 第 " + paged.page + " / " + paged.totalPages + " 页";
    renderCards(paged.items);
    renderPager(paged.totalPages, paged.page);
    $("empty-state").hidden = sorted.length !== 0;
    $("job-list").hidden = sorted.length === 0;
    $("fav-count").textContent = String(Object.keys(favorites).length);
  }

  function renderDetail(job) {
    var panel = $("job-detail");
    var body = $("detail-body");
    var fav = hasFav(favorites, job.id);
    var dutyHtml = "";
    for (var i = 0; i < job.duties.length; i++) dutyHtml += "<li>" + esc(job.duties[i]) + "</li>";
    var reqHtml = "";
    for (var r = 0; r < job.requirements.length; r++) reqHtml += "<li>" + esc(job.requirements[r]) + "</li>";
    var benHtml = "";
    for (var b = 0; b < job.benefits.length; b++) benHtml += '<span class="tag">' + esc(job.benefits[b]) + "</span>";
    body.innerHTML =
      '<div class="detail-head">' +
        '<h3 id="detail-title" tabindex="-1">' + esc(job.title) + '</h3>' +
        '<p class="detail-employer">' + esc(job.employer) + ' · ' + esc(CITY_MAP[job.city]) + ' · ' + esc(CAT_MAP[job.category]) + '</p>' +
        '<p class="detail-salary">' + esc(formatSalary(job)) + ' · 匹配度 ' + job.match + '</p>' +
      '</div>' +
      '<div class="job-tags"><span class="tag tag-accent">' + esc(TYPE_MAP[job.type]) + '</span><span class="tag">' + esc(EXP_MAP[job.experience]) + '</span><span class="tag">' + esc(job.postedAt) + ' 发布</span></div>' +
      '<div class="detail-section"><h4>职位简介</h4><p class="muted">' + esc(job.summary) + '</p></div>' +
      '<div class="detail-section"><h4>岗位职责</h4><ul>' + dutyHtml + '</ul></div>' +
      '<div class="detail-section"><h4>任职要求</h4><ul>' + reqHtml + '</ul></div>' +
      '<div class="detail-section"><h4>福利待遇</h4><div class="job-tags">' + benHtml + '</div></div>' +
      '<div class="detail-section"><h4>雇主介绍</h4><p class="muted">' + esc(job.employerInfo) + '</p></div>' +
      '<div class="detail-actions">' +
        '<button class="fav-btn" type="button" data-detail-fav="' + job.id + '" aria-pressed="' + (fav ? "true" : "false") + '">' + (fav ? "已收藏" : "收藏职位") + '</button>' +
        '<button class="btn btn-primary" type="button" data-detail-apply="' + job.id + '">立即申请</button>' +
        '<button class="btn btn-ghost detail-close" type="button" data-detail-close="1" aria-label="关闭职位详情">关闭</button>' +
      '</div>';
  }

  function openDetail(id, trigger) {
    var job = JOB_MAP[id];
    if (!job) return;
    state.selectedId = id;
    lastDetailTrigger = trigger || null;
    renderDetail(job);
    var panel = $("job-detail");
    panel.hidden = false;
    var title = $("detail-title");
    if (title) title.focus();
  }

  function closeDetail() {
    $("job-detail").hidden = true;
    state.selectedId = null;
    if (lastDetailTrigger && document.body.contains(lastDetailTrigger)) lastDetailTrigger.focus();
  }

  function toggleFav(id) {
    if (favorites[id]) delete favorites[id];
    else favorites[id] = true;
    renderJobs();
    if (state.selectedId === id) renderDetail(JOB_MAP[id]);
    updateFavButtons();
  }

  function updateFavButtons() {
    var btns = document.querySelectorAll("#job-list [data-fav]");
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute("data-fav");
      var on = hasFav(favorites, id);
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
      btns[i].textContent = on ? "已收藏" : "收藏";
      var job = JOB_MAP[id];
      btns[i].setAttribute("aria-label", (on ? "取消收藏 " : "收藏 ") + (job ? job.title : ""));
    }
  }

  function renderStats() {
    $("stat-jobs").textContent = String(DATA.jobs.length);
    $("stat-cities").textContent = String(DATA.cities.length);
    $("stat-cats").textContent = String(DATA.categories.length);
    $("stat-salary").innerHTML = overallAvgStart().toFixed(1) + "<em>千</em>";
  }

  function barChartSvg(rows, valueKey, formatter, barClass) {
    var W = 360, H = 220, left = 26, right = 12, top = 24, bottom = 34;
    var plotW = W - left - right;
    var plotH = H - top - bottom;
    var maxVal = 1;
    for (var i = 0; i < rows.length; i++) maxVal = Math.max(maxVal, rows[i][valueKey]);
    var band = plotW / rows.length;
    var barW = Math.min(42, band * 0.56);
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">';
    svg += '<line class="chart-axis" x1="' + left + '" y1="' + (H - bottom) + '" x2="' + (W - right) + '" y2="' + (H - bottom) + '"></line>';
    for (var k = 0; k < rows.length; k++) {
      var v = rows[k][valueKey];
      var h = Math.max(2, Math.round((v / maxVal) * plotH));
      var x = Math.round(left + band * k + (band - barW) / 2);
      var y = H - bottom - h;
      svg += '<rect class="' + barClass + '" x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="4"></rect>';
      svg += '<text class="chart-value" x="' + Math.round(x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + formatter(v) + "</text>";
      svg += '<text class="chart-label" x="' + Math.round(x + barW / 2) + '" y="' + (H - bottom + 18) + '" text-anchor="middle">' + esc(rows[k].name) + "</text>";
    }
    svg += "</svg>";
    return svg;
  }

  function renderCharts() {
    $("chart-city").innerHTML = barChartSvg(countByCity(), "count", function (v) { return String(v); }, "chart-bar");
    $("chart-salary").innerHTML = barChartSvg(averageStartByCategory(), "avg", function (v) { return v.toFixed(1); }, "chart-bar-alt");
  }

  function renderEmployers() {
    var map = {};
    var order = [];
    for (var i = 0; i < DATA.jobs.length; i++) {
      var j = DATA.jobs[i];
      if (!map[j.employer]) {
        map[j.employer] = { name: j.employer, info: j.employerInfo, cities: {}, count: 0 };
        order.push(j.employer);
      }
      map[j.employer].cities[CITY_MAP[j.city]] = true;
      map[j.employer].count += 1;
    }
    order.sort(function (a, b) { return map[b].count - map[a].count || (a < b ? -1 : 1); });
    var html = "";
    for (var k = 0; k < order.length; k++) {
      var e = map[order[k]];
      var cityNames = Object.keys(e.cities).join(" / ");
      html += '<li class="employer-card"><h3>' + esc(e.name) + '</h3>' +
        '<p class="employer-meta">' + esc(cityNames) + '</p>' +
        '<p class="muted">' + esc(e.info) + '</p>' +
        '<span class="employer-count">在招 ' + e.count + ' 个职位</span></li>';
    }
    $("employer-list").innerHTML = html;
  }

  /* ---------- Init ---------- */
  function fillSelect(sel, list, allLabel) {
    var html = allLabel !== undefined ? '<option value="all">' + allLabel + "</option>" : "";
    for (var i = 0; i < list.length; i++) html += '<option value="' + list[i].id + '">' + esc(list[i].name) + "</option>";
    sel.innerHTML = html;
  }

  function initHeader() {
    var btn = $("btn-menu");
    var nav = $("site-nav");
    function closeNav() {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "打开导航菜单");
    }
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      if (open) closeNav();
      else {
        nav.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        btn.setAttribute("aria-label", "收起导航菜单");
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (btn.getAttribute("aria-expanded") === "true") {
          closeNav();
          btn.focus();
        } else if (!$("job-detail").hidden) {
          closeDetail();
        }
      }
    });
    var links = nav.querySelectorAll("a");
    for (var i = 0; i < links.length; i++) links[i].addEventListener("click", closeNav);

    var themeBtn = $("btn-theme");
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var dark = root.getAttribute("data-theme") === "dark";
      root.setAttribute("data-theme", dark ? "light" : "dark");
      themeBtn.setAttribute("aria-pressed", dark ? "false" : "true");
      themeBtn.textContent = dark ? "深色" : "浅色";
      themeBtn.setAttribute("aria-label", dark ? "切换到深色主题" : "切换到浅色主题");
    });

    $("hero-search").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = $("hero-q").value;
      $("q").value = v;
      state.q = v;
      state.page = 1;
      renderJobs();
      $("jobs").scrollIntoView({ behavior: "smooth", block: "start" });
      $("q").focus({ preventScroll: true });
    });
  }

  function initFilters() {
    fillSelect($("f-category"), DATA.categories, "全部类别");
    fillSelect($("f-city"), DATA.cities, "全部城市");
    fillSelect($("f-type"), DATA.types, "全部性质");
    fillSelect($("f-exp"), DATA.experiences, "全部经验");

    $("q").addEventListener("input", function () { state.q = this.value; state.page = 1; renderJobs(); });
    $("f-category").addEventListener("change", function () { state.category = this.value; state.page = 1; renderJobs(); });
    $("f-city").addEventListener("change", function () { state.city = this.value; state.page = 1; renderJobs(); });
    $("f-type").addEventListener("change", function () { state.type = this.value; state.page = 1; renderJobs(); });
    $("f-exp").addEventListener("change", function () { state.exp = this.value; state.page = 1; renderJobs(); });
    $("f-salary").addEventListener("change", function () { state.salary = Number(this.value) || 0; state.page = 1; renderJobs(); });
    $("sort").addEventListener("change", function () { state.sort = this.value; state.page = 1; renderJobs(); });
    $("only-fav").addEventListener("change", function () { state.onlyFav = this.checked; state.page = 1; renderJobs(); });

    function resetFilters() {
      state.q = ""; state.category = "all"; state.city = "all"; state.type = "all";
      state.exp = "all"; state.salary = 0; state.sort = "latest"; state.onlyFav = false; state.page = 1;
      $("q").value = ""; $("f-category").value = "all"; $("f-city").value = "all";
      $("f-type").value = "all"; $("f-exp").value = "all"; $("f-salary").value = "0";
      $("sort").value = "latest"; $("only-fav").checked = false;
      renderJobs();
    }
    $("btn-reset").addEventListener("click", resetFilters);
    $("btn-clear-empty").addEventListener("click", resetFilters);

    $("job-list").addEventListener("click", function (ev) {
      var openBtn = ev.target.closest ? ev.target.closest("[data-open]") : null;
      if (openBtn) {
        openDetail(openBtn.getAttribute("data-open"), openBtn);
        return;
      }
      var favBtn = ev.target.closest ? ev.target.closest("[data-fav]") : null;
      if (favBtn) toggleFav(favBtn.getAttribute("data-fav"));
    });

    $("job-detail").addEventListener("click", function (ev) {
      var target = ev.target;
      var favBtn = target.closest ? target.closest("[data-detail-fav]") : null;
      if (favBtn) {
        toggleFav(favBtn.getAttribute("data-detail-fav"));
        return;
      }
      var applyBtn = target.closest ? target.closest("[data-detail-apply]") : null;
      if (applyBtn) {
        applyForJob(applyBtn.getAttribute("data-detail-apply"));
        return;
      }
      var closeBtn = target.closest ? target.closest("[data-detail-close]") : null;
      if (closeBtn) closeDetail();
    });

    $("pager").addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-page]") : null;
      if (!btn || btn.disabled) return;
      state.page = Number(btn.getAttribute("data-page")) || 1;
      renderJobs();
      $("jobs").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function applyForJob(id) {
    var job = JOB_MAP[id];
    if (!job) return;
    $("ap-job").value = id;
    $("apply-receipt").hidden = true;
    $("apply-status").textContent = "已选择职位：" + job.title + " · " + job.employer + "，请填写申请信息。";
    $("apply").scrollIntoView({ behavior: "smooth", block: "start" });
    $("ap-name").focus({ preventScroll: true });
  }

  function initApply() {
    fillSelect($("ap-job"), DATA.jobs.map(function (j) { return { id: j.id, name: j.title + " · " + j.employer }; }), "请选择申请职位");
    var form = $("apply-form");
    var fields = {
      job: $("ap-job"), name: $("ap-name"), email: $("ap-email"), phone: $("ap-phone"),
      resume: $("ap-resume"), avail: $("ap-avail"), terms: $("ap-terms")
    };
    var errEls = {
      job: $("ap-job-err"), name: $("ap-name-err"), email: $("ap-email-err"), phone: $("ap-phone-err"),
      resume: $("ap-resume-err"), avail: $("ap-avail-err"), terms: $("ap-terms-err")
    };
    var counter = $("ap-count");
    var status = $("apply-status");
    var receipt = $("apply-receipt");

    function setCounter() {
      var len = fields.resume.value.length;
      counter.textContent = len + " / 300";
      counter.classList.toggle("over", len > 300);
    }
    function clearErrors() {
      var keys = Object.keys(fields);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        errEls[k].textContent = "";
        errEls[k].hidden = true;
        fields[k].removeAttribute("aria-invalid");
      }
    }
    fields.resume.addEventListener("input", setCounter);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      receipt.hidden = true;
      clearErrors();
      var values = {
        job: fields.job.value, name: fields.name.value, email: fields.email.value,
        phone: fields.phone.value, resume: fields.resume.value,
        avail: fields.avail.value, terms: fields.terms.checked
      };
      var result = validateApplication(values);
      var count = 0;
      for (var i = 0; i < result.order.length; i++) {
        var k = result.order[i];
        if (result.errors[k]) {
          count += 1;
          errEls[k].textContent = result.errors[k];
          errEls[k].hidden = false;
          fields[k].setAttribute("aria-invalid", "true");
        }
      }
      if (count > 0) {
        status.textContent = "还有 " + count + " 项需要修正，请检查标红的字段。";
        for (var f = 0; f < result.order.length; f++) {
          if (result.errors[result.order[f]]) {
            fields[result.order[f]].focus();
            break;
          }
        }
        return;
      }
      var job = JOB_MAP[values.job];
      var code = nextReceiptId(new Date());
      var availLabel = fields.avail.options[fields.avail.selectedIndex].textContent;
      $("rc-code").textContent = code;
      $("rc-job").textContent = job ? job.title + " · " + job.employer : values.job;
      $("rc-name").textContent = values.name.trim();
      $("rc-email").textContent = values.email.trim();
      $("rc-avail").textContent = availLabel;
      status.textContent = "提交成功，回执编号 " + code + "。";
      form.reset();
      clearErrors();
      setCounter();
      receipt.hidden = false;
      receipt.focus();
    });

    $("btn-again").addEventListener("click", function () {
      receipt.hidden = true;
      status.textContent = "";
      $("ap-job").focus();
    });

    setCounter();
  }

  function initReveal() {
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) return;
    var sections = document.querySelectorAll(".section, .hero");
    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("is-in");
          observer.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.06 });
    for (var j = 0; j < sections.length; j++) {
      sections[j].classList.add("reveal");
      observer.observe(sections[j]);
    }
  }

  function init() {
    renderStats();
    initHeader();
    initFilters();
    renderJobs();
    renderCharts();
    renderEmployers();
    initApply();
    initReveal();
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {
      DATA: DATA,
      formatSalary: formatSalary,
      filterJobs: filterJobs,
      sortJobs: sortJobs,
      paginate: paginate,
      countByCity: countByCity,
      averageStartByCategory: averageStartByCategory,
      overallAvgStart: overallAvgStart,
      validateApplication: validateApplication,
      nextReceiptId: nextReceiptId
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
