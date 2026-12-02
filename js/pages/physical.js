/* =============================================================================
   PhAIL - Physical Index tab
   -----------------------------------------------------------------------------
   Draws what js/engine/physical-sum.js returns: one score per model, a
   weighted sum of the components in data/physical-index.js, each component
   first divided by its own top score. No maths here. The filter lives in the
   URL (?show=all-components), so a view can be linked. Colour: each lab's
   colour for its badge; one fixed colour per component in the stacked bar.
   ========================================================================== */

(function () {
  const db = window.phailDatabase;
  const cfg = window.phailPhysicalIndex;
  const engine = window.phailPhysicalSum;
  if (!db || !cfg || !engine) return;

  const result = engine.build(db, cfg);
  if (!result) return;
  window.phailFacts.set("physical", engine.facts(result));

  const escape = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fixed = (value) => Number(value).toFixed(1);
  const models = new Map(db.models.map((model) => [model.id, model]));
  const orgOf = (id) => db.organisations[(models.get(id) || {}).org] || db.organisations.unconfirmed;
  const COLORS = ["var(--violet)", "#2a9d8f", "#c77d18", "#8a949b"];   /* one per component, in config order */
  const colorOf = (i) => COLORS[i % COLORS.length];
  const n = result.entries.length;
  const all = result.components.length;
  const ROW_LIMIT = 30;

  /* --- scope line, summary, legend ----------------------------------------------------------- */
  const link = (component) => `<a href="${escape(component.page)}"${/^https?:/.test(component.page) ? ' target="_blank" rel="noreferrer"' : ""}>${escape(component.label)}</a>`;
  document.querySelector("[data-physical-scope]").innerHTML = result.components
    .map((component) => `${link(component)} (${component.models} models, ${Math.round(100 * component.weight / result.totalWeight)}%)`).join(" + ");
  document.querySelector("[data-physical-summary]").innerHTML =
    `<span class="database-summary-count"><strong>${n}</strong> models</span>`
    + `<span><strong>${result.entries.filter((entry) => entry.coverage === all).length}</strong> on all ${all} components</span>`
    + `<span class="database-summary-note">${escape(cfg.version)} &middot; ledger read ${escape(db.meta.updated)}</span>`;
  document.querySelector("[data-physical-legend]").innerHTML = result.components
    .map((component, i) => `<span><i style="background:${colorOf(i)}"></i>${escape(component.short)}: ${escape(component.unit)}, ${fixed(component.top)} = <span data-fact>100</span></span>`).join("");

  /* --- filter -------------------------------------------------------------------------------- */
  const options = [["all", "All models"], ["full", `On all ${all} components`]]
    .concat(result.components.map((component) => [component.id, `${component.short} only`]));
  const params = new URLSearchParams(window.location.search);
  let show = options.some(([value]) => value === params.get("show")) ? params.get("show") : "all";
  let showAll = false;
  const controls = document.querySelector("[data-physical-controls]");
  const drawControls = () => {
    controls.innerHTML = `<div class="rank-control"><span class="rank-control-label">Show</span><div class="track-switch track-switch--small" role="radiogroup" aria-label="Show">`
      + options.map(([value, text]) => `<button type="button" role="radio" data-value="${value}" aria-checked="${show === value}" aria-selected="${show === value}">${escape(text)}</button>`).join("")
      + "</div></div>";
  };
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (!button) return;
    show = button.dataset.value;
    const query = new URLSearchParams();
    if (show !== "all") query.set("show", show);
    window.history.replaceState(null, "", query.toString() ? `?${query}` : window.location.pathname);
    drawControls();
    drawTable();
  });

  /* --- the ranking --------------------------------------------------------------------------- */
  const inView = (entry) => (show === "all" ? true
    : show === "full" ? entry.coverage === all
    : entry.coverage === 1 && entry.parts.some((part) => part.present && part.id === show));
  const stacked = (entry) => `<span class="phys-stack" title="${escape(entry.parts.map((part) => `${part.short} ${fixed(part.contribution)}`).join(" + "))}">`
    + entry.parts.map((part, i) => `<i style="width:${part.contribution.toFixed(2)}%;background:${colorOf(i)}"></i>`).join("") + "</span>";
  function drawTable() {
    const list = result.entries.filter(inView);
    const visible = showAll ? list : list.slice(0, ROW_LIMIT);
    const more = document.querySelector("[data-physical-more]");
    more.hidden = list.length <= ROW_LIMIT;
    more.textContent = showAll ? `Show the top ${ROW_LIMIT} only` : `Show all ${list.length} models`;
    const body = visible.map((entry) => {
      const model = models.get(entry.id) || {};
      const org = orgOf(entry.id);
      const badge = org.logo
        ? `<img class="rank-logo" src="${escape(org.logo)}" alt="" />`
        : `<span class="rank-logo rank-logo--mark" style="background:${escape(org.color || "#8a949b")}">${escape(org.mark || "?")}</span>`;
      return `<tr><td class="rank-cell">${entry.rank}</td>`
        + `<td><span class="rank-model">${badge}<a href="tasks.html?model=${escape(entry.id)}">${escape(model.name || entry.id)}</a></span><small>${escape(model.maker || "")}</small></td>`
        + `<td class="num">${stacked(entry)}<b>${fixed(entry.index)}</b></td>`
        + entry.parts.map((part) => `<td class="num">${part.present ? `${fixed(part.raw)}<small>${fixed(part.score)} of 100</small>` : '<span class="phys-none">-</span>'}</td>`).join("")
        + "</tr>";
    }).join("");
    document.querySelector("[data-physical-table]").innerHTML = `<table class="data-table rank-table phys-table">`
      + `<thead><tr><th>#</th><th>Model</th><th>Physical Index</th>${result.components.map((component) => `<th>${escape(component.short)}</th>`).join("")}</tr></thead>`
      + `<tbody>${body || `<tr><td colspan="${3 + all}">No model in this view.</td></tr>`}</tbody></table>`;
  }
  document.querySelector("[data-physical-more]").addEventListener("click", () => { showAll = !showAll; drawTable(); });

  drawControls();
  drawTable();
  window.phailFacts.applyTo(document, "physical");
})();
