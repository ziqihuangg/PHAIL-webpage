/* =============================================================================
   PhAIL - Physical Index configuration (data only)
   -----------------------------------------------------------------------------
   Since 2026-10-21 (Ziqi): a weighted sum of components.
     1. Each component gives every model on it one score: a Ledger table's
        column (each model's best row), or another index at its own defaults.
     2. Each component is divided by its own top score x 100, so its best
        model has 100 on it.
     3. Physical Index = sum over components of weight x that score. A model
        missing from a component gets 0 for it, so a model on one component
        can reach at most that component's weight.
   The maths is in js/engine/physical-sum.js; the page is physical-index.html.
   The earlier rank-based combination of the Robotics and CAD Index rankings
   is kept, deprecated, at physical-index-ranks.html.
   ========================================================================== */

window.phailPhysicalIndex = {
  version: "v1 draft",
  updated: "2026-10-21",
  indexName: "PhAIL Physical Index (draft)",
  components: [
    { id: "efe", label: "Embodied First Exam", short: "EFE", weight: 0.5, table: "efe-core", field: "success",
      page: "https://www.embodied-first-exam.ai", unit: "% of core tests solved" },
    { id: "cad", label: "CAD Index", short: "CAD", weight: 0.5, index: "phailCadRanking",
      page: "cad-index.html", unit: "normalized average, all models (100 = the CAD anchor models)" }
  ]
};
