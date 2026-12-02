/* =============================================================================
   PhAIL - Physical AI Index: the architecture (data only)
   -----------------------------------------------------------------------------
   Since 2026-11-25 (Ziqi). Three layers across eight disciplines, as in the
   overview tab of the team sheet; Fundamentals also holds two blocks that cut
   across disciplines (physical reasoning, spatial understanding). A block is
   one layer x one discipline.

   The numbers are not typed here: data/raw/pai-sheet.js holds the two sheet
   tabs as served, and js/engine/pai-pilot.js reads them. This file only says
   how the sheet's labels map onto the architecture:
     layers[].sheet        layer names used in row 1 of the Pilot Run tab
     disciplines[].sheet   discipline names used there; .zh starts the row of
                           the overview tab that plans it; .short heads narrow columns
     place                 benchmark columns the sheet leaves without a block
                           label, put in a block by hand, with the reason
     metrics[].sheet       how column D of the Pilot Run tab starts each row
     labs                  model name prefix -> organisation in data/ledger.js
                           (for the lab colour and logo)
   Pages: physical-ai-index.html (the architecture), pilot-run.html (results).
   ========================================================================== */

window.phailPai = {
  name: "Physical AI Index",
  pilot: { name: "Pilot run", dates: "18-24 Nov 2026" },

  layers: [
    { id: "fundamentals", label: "Fundamentals", sub: "Foundational laws", sheet: ["Fundamentals"], overview: "基础定律层" },
    { id: "applications", label: "Applications", sub: "Industry applications", sheet: ["Applications", "Industry"], overview: "行业层" },
    { id: "discovery", label: "Next Discovery", sub: "Scientific discovery", sheet: ["Next Discovery"], overview: "新发现层" }
  ],

  disciplines: [
    { id: "rigid", label: "Rigid-body mechanics & robotics", short: "Rigid body & robotics", zh: "刚体力学与机器人", sheet: ["刚体力学与机器人"] },
    { id: "solid", label: "Solid & structural mechanics", short: "Solids & structures", note: "CAD, manufacturing, civil", zh: "固体与结构力学", sheet: ["固体与结构力学"] },
    { id: "fluid", label: "Fluid mechanics", short: "Fluids", zh: "流体力学", sheet: ["流体力学"] },
    { id: "thermo", label: "Thermodynamics & heat transfer", short: "Thermo & heat", zh: "热力学与传热", sheet: ["热力学", "热力学与传热"] },
    { id: "em", label: "Electromagnetism & circuits", short: "EM & circuits", note: "chips, PCBs, power grids", zh: "电磁学与电路", sheet: ["电磁学与电路"] },
    { id: "optics", label: "Optics", short: "Optics", zh: "光学", sheet: ["光学"] },
    { id: "quantum", label: "Quantum physics & materials", short: "Quantum & materials", zh: "量子与材料", sheet: ["量子与材料"] },
    { id: "acoustics", label: "Acoustics & vibration", short: "Acoustics", zh: "声学与振动", sheet: ["声学与振动"] }
  ],

  /* Fundamentals only: they test capabilities every discipline relies on */
  crossCutting: [
    { id: "physical-reasoning", label: "Physical reasoning", short: "Physical reasoning", layer: "fundamentals", sheet: ["Physical reasoning"] },
    { id: "spatial", label: "Spatial understanding", short: "Spatial", layer: "fundamentals", sheet: ["Spatial understanding"] }
  ],

  /* what kind of question each block asks, as its title on the Physical AI Index tab
     (written from the benchmarks it runs; for Acoustics, from the overview tab's plan) */
  topics: {
    "fundamentals-rigid": "经典力学计算与推导",
    "fundamentals-solid": "材料与结构力学计算",
    "fundamentals-fluid": "流体力学概念、计算与数值求解",
    "fundamentals-thermo": "热力学定律与传热计算",
    "fundamentals-em": "电磁学计算与推导",
    "fundamentals-optics": "几何光学与波动光学计算",
    "fundamentals-quantum": "量子力学、凝聚态与材料计算",
    "fundamentals-acoustics": "振动与波动计算",
    "fundamentals-physical-reasoning": "看图像和视频判断物理过程",
    "fundamentals-spatial": "空间关系、视角与三维理解",
    "applications-rigid": "Robotics 与机械功能设计",
    "applications-solid": "CAD 建模、装配与结构分析",
    "applications-fluid": "CFD 仿真、PDE 求解器与供水管网",
    "applications-thermo": "建筑暖通控制、热管理与储热设计",
    "applications-em": "电网调度、模拟电路、芯片与电路板设计",
    "applications-optics": "光子集成电路与纳米光子逆向设计",
    "applications-quantum": "量子编程与第一性原理材料计算",
    "applications-acoustics": "房间声学设计",
    "discovery-rigid": "从数据和实验中发现力学规律",
    "discovery-solid": "从数据和实验中发现弹性与材料规律",
    "discovery-fluid": "开放流体问题与湍流闭合建模",
    "discovery-thermo": "通过实验辨识热物性与传热规律",
    "discovery-em": "通过实验发现电磁定律",
    "discovery-optics": "通过实验发现光学规律",
    "discovery-quantum": "发现统计规律、新晶体与量子多体基态",
    "discovery-acoustics": "发现声学与振动规律"
  },

  /* columns 4 and 5 of the overview tab, by their header; column 6 has no header and names the owner */
  overview: { gap: "缺口判断", ownerColumn: 5 },

  /* columns the sheet leaves outside every block label. `follow: "left"` = the block of the column
     just before it (since 2026-12-02 the two PHYSICS (Zheng) columns sit right after the
     Fundamentals / 量子与材料 and Fundamentals / 电磁学与电路 labels' merged cells). */
  place: [
    { names: ["PHYSICS（Zheng）"], follow: "left",
      why: "No block label above it in the sheet; it sits right after the merged label of the block it is counted in." }
  ],

  /* row 4 of the Pilot Run tab: the team's decision for each column (Core Set, first week of
     December 2026), a dropdown with seven options. Matched in this order by a phrase in the cell.
     label = the option as the sheet writes it, shown as is on both tabs; bg / fg = the option's
     chip colours. The Sheets API does not return dropdown chip colours: these are Google
     Sheets' standard chip pairs, to be matched to the sheet's own by eye. */
  status: {
    sheet: "Core Set",
    kinds: [
      { id: "unsure", match: "不确定", label: "不确定，要和子琪讨论", bg: "#e8eaed", fg: "#3d3d3d" },
      { id: "audit", match: "待审计", label: "不饱和 保留 待审计", bg: "#ffe5a0", fg: "#473821" },
      { id: "out-software", match: "软件依赖", label: "不放进Core set软件依赖", bg: "#ffc8aa", fg: "#753800" },
      { id: "out-cost", match: "太贵", label: "不放进Core set 太贵", bg: "#e6cff2", fg: "#5a3286" },
      { id: "out-changed", match: "题目更新", label: "不放进Core set 题目更新 或者 重新分配了", bg: "#bfe1f6", fg: "#0a53a8" },
      { id: "drop", match: "饱和删除", label: "饱和删除", bg: "#ffcfc9", fg: "#b10202" },
      { id: "keep", match: "保留", label: "不饱和 保留", bg: "#d4edbc", fg: "#11734b" }
    ],
    none: { id: "none", label: "未标", bg: "transparent", fg: "#8a949b" }
  },

  metrics: [
    { id: "score", label: "Score", sheet: "Score", unit: "0-100, as the sheet gives it" },
    { id: "progress", label: "Progress", sheet: "Progress", unit: "tasks finished / tasks planned" },
    { id: "cost", label: "API cost", sheet: "API Cost", unit: "USD for the whole run, not per task" },
    { id: "tokens", label: "Tokens", sheet: "Token", unit: "million per task, on average" },
    { id: "time", label: "Time", sheet: "Time Taken", unit: "the slowest task" }
  ],

  labs: [
    ["Claude", "anthropic"], ["GPT", "openai"], ["DeepSeek", "deepseek"], ["Gemini", "deepmind"],
    ["Kimi", "moonshot"], ["Qwen", "qwen"], ["Muse", "meta"], ["GLM", "unconfirmed"]
  ]
};
