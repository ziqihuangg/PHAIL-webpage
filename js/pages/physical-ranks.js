/* =============================================================================
   PhAIL - Physical Index tab
   -----------------------------------------------------------------------------
   Draws what js/engine/physical-engine.js returns: one ranking combined from
   the domain indices' rankings (data/physical-index.js). No maths here.
   The filter lives in the URL (?show=both), so a view can be linked.
   Colour: each lab's colour for its badge, as everywhere; violet for the
   possible-rank bar, which is ours alone.
   ========================================================================== */

(function () {
  const db = window.phailDatabase;
  const cfg = window.phailPhysicalRanks;
  const engine = window.phailPhysicalEngine;
  if (!db || !cfg || !engine) return;

  const result = engine.build(db, cfg);
  if (!result) return;
  window.phailFacts.set("physicalRanks", engine.facts(result));

  const escape = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const models = new Map(db.models.map((model) => [model.id, model]));
  const nameOf = (id) => (models.get(id) || { name: id }).name;
  const orgOf = (id) => db.organisations[(models.get(id) || {}).org] || db.organisations.unconfirmed;
  const n = result.entries.length;
  const ROW_LIMIT = 30;

  /* --- scope line and summary -------------------------------------------------------------- */
  const scope = document.querySelector("[data-physical-scope]");
  if (scope) {
    scope.innerHTML = `Combines the rankings of ${result.domains.map((domain) => `the <a href="${escape(domain.page)}">${escape(domain.label)} Index</a> (${domain.order.length} models, ${domain.boards} boards)`).join(" and ")}. `
      + (result.shared.length
        ? `Ranked in both: ${result.shared.map((id) => escape(nameOf(id))).join(", ")}; every other model has evidence in one domain only, and its place across domains rests on those few shared models.`
        : "No model is ranked in more than one domain yet.");
  }
  document.querySelector("[data-physical-summary]").innerHTML =
    `<span class="database-summary-count"><strong>${n}</strong> models from ${result.domains.length} domain indices</span>`
    + `<span><strong>${result.shared.length}</strong> in more than one domain</span>`
    + `<span>order fixed by the domain rankings for <strong>${Math.round(100 * result.decided / result.pairs)}%</strong> of pairs</span>`
    + `<span class="database-summary-note">${escape(cfg.version)} &middot; ledger read ${escape(db.meta.updated)}</span>`;

  /* --- filter -------------------------------------------------------------------------------- */
  const options = [["all", "All models"], ["both", "In more than one domain"]]
    .concat(result.domains.map((domain) => [domain.id, `${domain.label} only`]));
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

  /* --- the ranking ------------------------------------------------------------------------- */
  const track = (entry) => {
    const at = (rank) => (n > 1 ? (100 * (rank - 1)) / (n - 1) : 0);
    const [lo, hi] = entry.possible;
    return `<span class="phys-track" title="possible ranks ${lo}-${hi}"><i style="left:${at(lo).toFixed(2)}%;width:${Math.max(at(hi) - at(lo), 0).toFixed(2)}%"></i>`
      + `<b style="left:${at(entry.rank).toFixed(2)}%"></b></span>${lo === hi ? lo : `${lo}-${hi}`}`;
  };
  const shown = () => result.entries.filter((entry) => (show === "all" ? true
    : show === "both" ? entry.coverage > 1
    : entry.coverage === 1 && entry.domains[0].id === show));
  function drawTable() {
    const list = shown();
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
      const on = new Map(entry.domains.map((item) => [item.id, item]));
      return `<tr><td class="rank-cell">${entry.rank}</td>`
        + `<td><span class="rank-model">${badge}<a href="tasks.html?model=${escape(entry.id)}">${escape(model.name || entry.id)}</a></span><small>${escape(model.maker || "")}</small></td>`
        + `<td class="num">${track(entry)}</td>`
        + result.domains.map((domain) => {
          const item = on.get(domain.id);
          return `<td class="num">${item ? `<a href="${escape(domain.page)}">${item.rank}</a><small>of ${item.of}</small>` : '<span class="phys-none">-</span>'}</td>`;
        }).join("")
        + "</tr>";
    }).join("");
    document.querySelector("[data-physical-table]").innerHTML = `<table class="data-table rank-table phys-table">`
      + `<thead><tr><th>#</th><th>Model</th><th>Possible ranks</th>${result.domains.map((domain) => `<th>${escape(domain.label)} rank</th>`).join("")}</tr></thead>`
      + `<tbody>${body || `<tr><td colspan="${3 + result.domains.length}">No model in this view.</td></tr>`}</tbody></table>`;
  }
  document.querySelector("[data-physical-more]").addEventListener("click", () => { showAll = !showAll; drawTable(); });

  /* --- domains and weights ----------------------------------------------------------------- */
  const domainMount = document.querySelector("[data-physical-domains]");
  if (domainMount) {
    domainMount.innerHTML = `<table class="data-table phys-domains"><thead><tr><th>Domain index</th><th>Boards it uses</th><th>Weight</th><th>Models ranked</th><th>Only in this domain</th></tr></thead><tbody>`
      + result.domains.map((domain) => `<tr><td><a href="${escape(domain.page)}">${escape(domain.label)} Index</a></td>`
        + `<td class="num">${domain.boards}</td><td class="num">${Math.round(100 * domain.weight)}%</td><td class="num">${domain.order.length}</td>`
        + `<td class="num">${result.entries.filter((entry) => entry.coverage === 1 && entry.domains[0].id === domain.id).length}</td></tr>`).join("")
      + "</tbody></table>";
  }

  drawControls();
  drawTable();
  window.phailFacts.applyTo(document, "physicalRanks");
})();
