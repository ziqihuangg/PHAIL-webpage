/* =============================================================================
   PhAIL - Physical Index, rank-based (DEPRECATED 2026-10-21; data only)
   -----------------------------------------------------------------------------
   Which domain indices the Physical Index combines. The combination itself is
   fixed in js/engine/physical-engine.js and uses only each index's ranking at
   its default settings; a domain's weight is the number of boards its index
   uses, recomputed on every load. Adding a domain = one line here, once its
   index config exists (window[config]) and is loaded on the page.
   ========================================================================== */

window.phailPhysicalRanks = {
  version: "v0 draft",
  updated: "2026-10-07",
  indexName: "PhAIL Physical Index, rank-based (deprecated)",
  domains: [
    { id: "robotics", label: "Robotics", short: "R", config: "phailRanking", page: "robotics-index.html" },
    { id: "cad", label: "CAD", short: "C", config: "phailCadRanking", page: "cad-index.html" }
  ]
};
