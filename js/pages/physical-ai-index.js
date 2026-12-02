/* =============================================================================
   PhAIL - Physical AI Index tab: the architecture
   -----------------------------------------------------------------------------
   Draws what js/engine/pai-pilot.js reads from the team sheet: one column per
   layer, one row per discipline, then the Fundamentals-only blocks (physical
   reasoning, spatial understanding). Each block lists its pilot-run
   benchmarks and opens its results (pilot-run.html?block=<id>). No maths here.
   ========================================================================== */

(function () {
  const cfg = window.phailPai;
  const engine = window.phailPaiPilot;
  if (!cfg || !engine || !window.phailPaiSheet) return;
  const result = engine.build(window.phailPaiSheet, cfg);
  if (!result) return;

  const escape = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const plural = (n, one) => `${Number(n).toLocaleString("en-US")} ${n === 1 ? one : one + "s"}`;
  const totals = result.totals;
  /* pointing at a benchmark name opens its figures (js/pages/bench-peek.js); its status then shows in that panel */
  const peek = window.phailBenchPeek ? window.phailBenchPeek(result, window.phailPilotFigures) : { has: () => false, attr: () => "" };

  document.querySelector("[data-pai-summary]").innerHTML =
    `<span class="database-summary-count"><strong>${totals.blocksRun}</strong> of ${totals.blocks} blocks run</span>`
    + `<span><strong>${totals.benchmarks}</strong> benchmarks</span>`
    + `<span><strong>${totals.questions.toLocaleString("en-US")}</strong> questions</span>`
    + `<span><strong>${totals.setupsRun}</strong> model setups</span>`
    + `<span class="database-summary-note">sheet read ${escape(result.sheet.fetched)}</span>`;

  /* each benchmark in its Core Set colour (row 4 of the sheet), as the sheet's dropdown chip */
  const chipStyle = (status) => `background:${escape(status.bg || "transparent")};color:${escape(status.fg || "#8a949b")}`;
  const statusKinds = cfg.status ? cfg.status.kinds.concat([cfg.status.none]) : [];
  document.querySelector("[data-pai-status]").innerHTML = statusKinds.filter((kind) => result.statusCounts[kind.id]).map((kind) =>
    `<span><span class="pai-chip" style="${chipStyle(kind)}"${kind.bg === "transparent" ? ' data-empty=""' : ""}>${escape(kind.label)}</span> <b>${result.statusCounts[kind.id]}</b></span>`).join("");

  const topic = (block) => ((cfg.topics || {})[block.id] ? `<span class="pai-tile-title">${escape(cfg.topics[block.id])}</span>` : "");
  const tile = (block) => {
    if (!block) return `<div class="pai-tile pai-tile--none" aria-hidden="true"></div>`;
    if (!block.benchmarks.length) return `<div class="pai-tile pai-tile--empty">${topic(block)}<span class="pai-tile-meta">-</span></div>`;
    const t = block.totals;
    return `<a class="pai-tile" href="pilot-run.html?block=${escape(block.id)}">${topic(block)}`
      + `<span class="pai-tile-count"><b>${block.benchmarks.length}</b>${block.benchmarks.length === 1 ? "benchmark" : "benchmarks"}</span>`
      + `<span class="pai-tile-meta">${plural(t.setups, "model setup")} &middot; ${plural(t.scored, "score")}</span>`
      + `<span class="pai-tile-names">${block.benchmarks.map((benchmark) => `<span class="pai-chip" style="${chipStyle(benchmark.status)}"`
        + `${!benchmark.status.bg || benchmark.status.bg === "transparent" ? ' data-empty=""' : ""}`
        + `${peek.has(benchmark) ? peek.attr(benchmark) : ` title="${escape(benchmark.status.raw || benchmark.status.label)}"`}>${escape(benchmark.name)}</span>`).join("")}</span></a>`;
  };
  const row = (discipline, sub, key) => `<div class="pai-row-head${key ? " pai-row-head--key" : ""}">${escape(discipline.label)}${sub ? `<small>${sub}</small>` : ""}</div>`
    + cfg.layers.map((layer) => tile(result.blockById[`${layer.id}-${discipline.id}`]).replace('class="pai-tile"', key ? 'class="pai-tile pai-tile--key"' : 'class="pai-tile"')).join("");

  /* physical reasoning and spatial understanding first: every discipline below relies on them */
  document.querySelector("[data-pai-arch]").innerHTML =
    `<div class="pai-corner"></div>`
    + cfg.layers.map((layer) => `<div class="pai-head">${escape(layer.label)}<small>${escape(layer.sub)}</small></div>`).join("")
    + cfg.crossCutting.map((item) => row(item, "", true)).join("")
    + `<div class="pai-divider"></div>`
    + cfg.disciplines.map((discipline) => row(discipline, `${escape(discipline.zh)}${discipline.note ? ` &middot; ${escape(discipline.note)}` : ""}`, false)).join("");
})();
