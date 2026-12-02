/* =============================================================================
   PhAIL - Pilot Run Results tab
   -----------------------------------------------------------------------------
   Draws what js/engine/pai-pilot.js reads from the Pilot Run tab of the team
   sheet: one row per model setup (model, harness, reasoning level), one
   column per benchmark, grouped by block (layer x discipline). The switch
   picks which of the sheet's five rows fills the cells. ?block=<id> shows one
   block with its totals; ?show=<metric> keeps the switch. No maths here.
   Colour: each lab's colour for its badge; the score heat map in --violet,
   on the Robotics Index scale.
   ========================================================================== */

(function () {
  const cfg = window.phailPai;
  const engine = window.phailPaiPilot;
  if (!cfg || !engine || !window.phailPaiSheet) return;
  const result = engine.build(window.phailPaiSheet, cfg);
  if (!result) return;
  const orgs = (window.phailDatabase && window.phailDatabase.organisations) || {};

  const escape = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const count = (n) => Number(n).toLocaleString("en-US");
  const money = (t) => `${t.costAtLeast ? "&ge; " : ""}$${t.cost >= 100 ? count(Math.round(t.cost)) : t.cost.toFixed(2)}`;
  const metricOf = (id) => cfg.metrics.filter((metric) => metric.id === id)[0];
  /* the sheet gives Time in minutes; shown as "5 h 54 min", or "54 min" under an hour; spaces kept from breaking */
  const hours = (minutes) => {
    const total = Math.round(minutes);
    const h = Math.floor(total / 60);
    return h ? `${h} h ${String(total % 60).padStart(2, "0")} min` : `${total} min`;
  };
  const shown = (cell, id) => (id === "time" && cell.time
    ? `${cell.time.atLeast ? "≥ " : ""}${hours(cell.time.value)}`
    : cell.raw[id]);
  const t = result.totals;
  /* pointing at a column head opens that benchmark's figures (js/pages/bench-peek.js) */
  const peek = window.phailBenchPeek ? window.phailBenchPeek(result, window.phailPilotFigures) : { attr: () => "" };

  /* --- state, kept in the URL so a view can be linked ----------------------------------------- */
  const params = new URLSearchParams(window.location.search);
  let blockId = result.blockById[params.get("block")] && result.blockById[params.get("block")].benchmarks.length ? params.get("block") : "all";
  let show = metricOf(params.get("show")) ? params.get("show") : cfg.metrics[0].id;
  /* Core Set filter: the status ids whose columns are shown (none picked = every column) */
  const statusKinds = cfg.status ? cfg.status.kinds.concat([cfg.status.none]) : [];
  const picked = new Set((params.get("status") || "").split(",").filter((id) => statusKinds.some((kind) => kind.id === id)));
  const inFilter = (benchmark) => !picked.size || picked.has(benchmark.status.id);
  const query = (block, metric) => {
    const q = new URLSearchParams();
    if (block !== "all") q.set("block", block);
    if (metric !== cfg.metrics[0].id) q.set("show", metric);
    if (picked.size) q.set("status", Array.from(picked).join(","));
    return q.toString() ? `?${q}` : window.location.pathname.split("/").pop();
  };

  document.querySelector("[data-pilot-summary]").innerHTML =
    `<span class="database-summary-count"><strong>${t.benchmarks}</strong> benchmarks</span>`
    + `<span><strong>${t.blocksRun}</strong> of ${t.blocks} blocks</span>`
    + `<span><strong>${t.setupsRun}</strong> model setups</span>`
    + `<span><strong>${count(t.scored)}</strong> scores</span>`
    + `<span><strong>${count(t.tasks)}</strong> task runs</span>`
    + `<span><strong>${money(t)}</strong> API cost</span>`
    + `<span class="database-summary-note">sheet read ${escape(result.sheet.fetched)}</span>`;

  /* --- controls ------------------------------------------------------------------------------- */
  const controls = document.querySelector("[data-pilot-controls]");
  const groups = result.layers.map((layer) => [layer.label, result.blocks.filter((block) => block.layer === layer && block.benchmarks.length)])
    .concat(result.blockById.unplaced ? [["No block", [result.blockById.unplaced]]] : []);
  function drawControls() {
    controls.innerHTML = `<label class="rank-control"><span class="rank-control-label">Block</span><select data-pilot-select>`
      + `<option value="all"${blockId === "all" ? " selected" : ""}>All blocks (${t.benchmarks} benchmarks)</option>`
      + groups.map(([label, blocks]) => `<optgroup label="${escape(label)}">` + blocks.map((block) =>
        `<option value="${escape(block.id)}"${block.id === blockId ? " selected" : ""}>${escape(block.discipline.label)} (${block.benchmarks.length})</option>`).join("") + "</optgroup>").join("")
      + `</select></label>`
      + `<div class="rank-control"><span class="rank-control-label">Show</span><div class="track-switch track-switch--small" role="radiogroup" aria-label="Show">`
      + cfg.metrics.map((metric) => `<button type="button" role="radio" data-value="${metric.id}" aria-checked="${show === metric.id}" aria-selected="${show === metric.id}">${escape(metric.label)}</button>`).join("")
      + `</div></div>`
      + statusFilter();
  }
  /* one button per Core Set label in view, in the sheet's colours, with how many columns carry it */
  function statusFilter() {
    const counts = blockId === "all" ? result.statusCounts : result.blockById[blockId].statusCounts;
    const kinds = statusKinds.filter((kind) => counts[kind.id] || picked.has(kind.id));
    if (!kinds.length) return "";
    return `<div class="rank-control"><span class="rank-control-label">Core Set</span><div class="pilot-status-filter${picked.size ? " is-filtered" : ""}" role="group" aria-label="Show only columns with these Core Set labels">`
      + `<button type="button" class="pilot-filter-all" data-status="all" aria-pressed="${!picked.size}">All</button>`
      + kinds.map((kind) => `<button type="button" data-status="${escape(kind.id)}" aria-pressed="${picked.has(kind.id)}">${statusChip(kind)}<b>${counts[kind.id] || 0}</b></button>`).join("")
      + `</div></div>`;
  }
  const update = () => {
    window.history.replaceState(null, "", query(blockId, show));
    drawControls();
    draw();
  };
  controls.addEventListener("change", (event) => { if (event.target.matches("[data-pilot-select]")) { blockId = event.target.value; update(); } });
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (button) { show = button.dataset.value; update(); return; }
    const filter = event.target.closest("button[data-status]");
    if (!filter) return;
    const id = filter.dataset.status;
    if (id === "all") picked.clear();
    else if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    update();
  });

  /* --- one block: its totals ------------------------------------------------------------------ */
  function drawBlock() {
    const card = document.querySelector("[data-pilot-block]");
    const block = result.blockById[blockId];
    card.hidden = !block;
    if (!block) return;
    const bt = block.totals;
    card.innerHTML = `<p class="section-kicker">${escape(block.layer.label)}</p>`
      + `<h2>${escape(block.discipline.label)}${block.discipline.zh ? ` <span class="table-note">${escape(block.discipline.zh)}</span>` : ""}</h2>`
      + `<div class="pilot-block-stats"><span><b>${block.benchmarks.length}</b>${block.benchmarks.length === 1 ? "benchmark" : "benchmarks"}</span>`
      + `<span><b>${bt.setups}</b>model setups</span><span><b>${count(bt.scored)}</b>scores</span>`
      + `<span><b>${count(bt.tasks)}</b>task runs</span><span><b>${money(bt)}</b>API cost</span></div>`;
  }

  /* --- the table: setups down, benchmarks across ------------------------------------------------ */
  const badge = (setup) => {
    const org = orgs[setup.org] || orgs.unconfirmed || {};
    return org.logo
      ? `<img class="rank-logo" src="${escape(org.logo)}" alt="" />`
      : `<span class="rank-logo rank-logo--mark" style="background:${escape(org.color || "#8a949b")}">${escape(org.mark || "?")}</span>`;
  };
  /* every metric of the cell, so a hover tells the whole story whatever the switch shows */
  const tip = (cell) => escape(`${cell.setup.model} (${cell.setup.harness}, ${cell.setup.level}) on ${cell.benchmark.name}\n`
    + cfg.metrics.map((metric) => `${metric.label}: ${shown(cell, metric.id) || "-"}`).join("\n"));
  /* the Robotics Index heat map's scale, so the same shade means the same score on both tabs */
  const heat = (value) => `background:rgba(91,63,196,${(value / 100 * 0.62).toFixed(3)})`;
  function td(cell, first) {
    const edge = first ? " pilot-edge" : "";
    if (!cell) return `<td class="pilot-cell pilot-cell--empty${edge}">&middot;</td>`;
    const raw = cell.raw[show];
    const title = ` title="${tip(cell)}"`;
    if (show === "score" && cell.score) {
      return `<td class="pilot-cell${cell.score.value > 72 ? " pilot-cell--dark" : ""}${edge}" style="${heat(cell.score.value)}"${title}>${escape(raw)}</td>`;
    }
    if (show === "score" && !raw) {
      /* no score yet: how far the run got, or what the sheet says instead */
      return cell.progress
        ? `<td class="pilot-cell pilot-cell--partial${edge}"${title}>${escape(compact(cell.raw.progress))}</td>`
        : note(edge, title, cell.raw.progress || "-");
    }
    if (show === "score") return note(edge, title, raw);
    if (!raw) return `<td class="pilot-cell pilot-cell--empty${edge}"${title}>&middot;</td>`;
    if (show === "progress" && cell.progress) return `<td class="pilot-cell${cell.partial ? " pilot-cell--partial" : ""}${edge}"${title}>${escape(compact(raw))}</td>`;
    const parsed = show === "progress" ? null : cell[show];
    return parsed ? `<td class="pilot-cell${edge}"${title}>${escape(shown(cell, show))}</td>` : note(edge, title, raw);
  }
  /* narrow columns: "10 / 10" -> "10/10"; a note or dash stays whole only in the hover */
  const compact = (raw) => String(raw).replace(/\s*\/\s*/, "/");
  const note = (edge, title, raw) => (/^[-–—]+$/.test(String(raw).trim())
    ? `<td class="pilot-cell pilot-cell--empty${edge}"${title}>-</td>`
    : `<td class="pilot-cell pilot-cell--text${edge}"${title}>&hellip;</td>`);
  const link = (benchmark) => benchmark.url
    ? `<a href="${escape(benchmark.url)}" target="_blank" rel="noreferrer">${escape(benchmark.name)}</a>`
    : escape(benchmark.name);

  /* a Core Set decision as the sheet's dropdown chip: its words, its colours (data/physical-ai-index.js) */
  const statusChip = (status) => `<span class="pilot-chip" style="background:${escape(status.bg || "transparent")};color:${escape(status.fg || "#8a949b")}"`
    + `${!status.bg || status.bg === "transparent" ? ' data-empty=""' : ""}>${escape(status.raw || status.label)}</span>`;

  /* column heads: hyphens never break (U+2011); a long name with spaces breaks only there */
  const benchHead = (benchmark) => {
    const shown = escape(benchmark.name.trim()).replace(/-/g, "‑");
    const wrap = /\s/.test(benchmark.name.trim()) && benchmark.name.trim().length > 10;
    const inner = `<span class="${wrap ? "pilot-wrap" : "pilot-nowrap"}">${shown}</span>`;
    return benchmark.url ? `<a href="${escape(benchmark.url)}" target="_blank" rel="noreferrer">${inner}</a>` : inner;
  };

  function drawTable() {
    const all = blockId === "all";
    /* only the columns whose Core Set label is picked; a block with none left drops out */
    const blocks = (all ? groups.reduce((list, group) => list.concat(group[1]), []) : [result.blockById[blockId]])
      .map((block) => ({ block: block, benchmarks: block.benchmarks.filter(inFilter) })).filter((item) => item.benchmarks.length);
    const columns = [];
    blocks.forEach((item) => item.benchmarks.forEach((benchmark, i) => columns.push({ benchmark: benchmark, first: i === 0 })));
    const setups = result.setups.filter((setup) => columns.some((column) => result.cell(column.benchmark, setup)));
    if (!columns.length) {
      document.querySelector("[data-pilot-table]").innerHTML = `<p class="pilot-empty">No benchmark in view has the Core Set labels picked.</p>`;
      return;
    }
    const modelHead = (rows) => `<th class="pilot-name" rowspan="${rows}" scope="col">Model<small>harness &middot; reasoning</small></th>`;
    const blockRow = all ? `<tr>${modelHead(3)}`
      + blocks.map(({ block, benchmarks }) => `<th class="pilot-block-head pilot-edge" colspan="${benchmarks.length}" scope="colgroup" title="${escape(`${block.layer.label} / ${block.discipline.label}`)}">`
        + `<a href="${escape(query(block.id, show))}"><small>${escape(block.layer.label)}</small>${escape(block.discipline.short || block.discipline.label)}</a></th>`).join("") + "</tr>" : "";
    const benchRow = `<tr>${all ? "" : modelHead(2)}`
      + columns.map((column) => `<th class="pilot-bench-head pilot-status--${escape(column.benchmark.status.id)}${column.first ? " pilot-edge" : ""}" scope="col"${peek.attr(column.benchmark)}>${benchHead(column.benchmark)}</th>`).join("") + "</tr>";
    /* row 4 of the sheet: the Core Set decision for the column, in the sheet's words and colours */
    const statusRow = `<tr class="pilot-status-row">` + columns.map((column) =>
      `<th class="pilot-status-cell${column.first ? " pilot-edge" : ""}" scope="col">${statusChip(column.benchmark.status)}</th>`).join("") + "</tr>";
    const body = setups.map((setup) => `<tr><th class="pilot-name" scope="row"><span class="pilot-model">${badge(setup)}${escape(setup.model)}</span>`
      + `<small>${escape(setup.harness)} &middot; ${escape(setup.level)}${setup.note ? ` <abbr class="pilot-note" title="${escape(setup.note)}">*</abbr>` : ""}</small></th>`
      + columns.map((column) => td(result.cell(column.benchmark, setup), column.first)).join("") + "</tr>").join("");
    document.querySelector("[data-pilot-table]").innerHTML = `<table class="pilot-table"><thead>${blockRow}${benchRow}${statusRow}</thead><tbody>${body}</tbody></table>`;
  }

  function drawLegend() {
    const metric = metricOf(show);
    /* the Core Set labels and their counts are the filter buttons above */
    document.querySelector("[data-pilot-legend]").innerHTML = show === "score"
      ? `<span><i style="${heat(20)}"></i><i style="${heat(60)}"></i><i style="${heat(100)}"></i>${escape(metric.label)}: ${escape(metric.unit)}</span>`
        + `<span><em>Grey italics</em>: no score yet, tasks finished / planned</span>`
      : `<span>${escape(metric.label)}: ${escape(metric.unit)}${show === "progress" ? "; grey italics: not finished" : ""}</span>`;
  }

  /* --- API cost by layer and discipline (all blocks only) --------------------------------------- */
  function drawCost() {
    const mount = document.querySelector("[data-pilot-cost]");
    mount.hidden = blockId !== "all";
    if (mount.hidden) return;
    const cellOf = (t) => (t && t.cells ? money(t) : '<span class="phys-none">-</span>');
    /* teal, not the score violet: a different quantity; the shade is the engine's log-scale share */
    const shade = (cost) => {
      const alpha = 0.06 + 0.74 * result.costShade(cost);
      return ` style="background:rgba(14,124,134,${alpha.toFixed(3)})"${alpha > 0.5 ? ' data-dark=""' : ""}`;
    };
    const rows = cfg.disciplines.concat(cfg.crossCutting).map((discipline) => `<tr><th scope="row">${escape(discipline.label)}</th>`
      + result.layers.map((layer) => {
        const block = result.blockById[`${layer.id}-${discipline.id}`];
        return block && block.benchmarks.length && block.totals.cells
          ? `<td class="num pilot-cost-cell"${shade(block.totals.cost)}><a href="${escape(query(block.id, show))}">${cellOf(block.totals)}</a></td>`
          : `<td class="num">${cellOf(null)}</td>`;
      }).join("")
      + `<td class="num"><b>${cellOf(result.disciplineTotals[discipline.id])}</b></td></tr>`).join("");
    mount.innerHTML = `<h2>API cost</h2><div class="data-table-wrap"><table class="pilot-cost"><thead><tr><th></th>`
      + result.layers.map((layer) => `<th class="num">${escape(layer.label)}</th>`).join("") + `<th class="num">Total</th></tr></thead><tbody>${rows}</tbody>`
      + `<tfoot><tr><th scope="row">Total</th>` + result.layers.map((layer) => `<td class="num"><b>${cellOf(result.layerTotals[layer.id])}</b></td>`).join("")
      + `<td class="num"><b>${money(t)}</b></td></tr></tfoot></table></div>`
      + `<p class="pilot-legend"><span><i style="background:rgba(14,124,134,0.06)"></i><i style="background:rgba(14,124,134,0.43)"></i><i style="background:rgba(14,124,134,0.8)"></i>`
      + `Shade: a block's API cost on a log scale, ${money({ cost: result.costRange[0] })} to ${money({ cost: result.costRange[1] })}</span></p>`;
  }

  /* --- one block: its figures from the team's docs, grouped by benchmark in column order ------------ */
  const credit = { ours: "", team: "", dataset: "From the benchmark" };
  function drawFigures() {
    const mount = document.querySelector("[data-pilot-figures]");
    const block = result.blockById[blockId];
    /* figures follow the Core Set filter: kept when any of their columns is shown */
    const figures = (window.phailPilotFigures || []).filter((figure) => block && figure.block === block.id
      && figure.benchmarks.some((name) => { const column = result.columnFor(block, name); return !column || inFilter(column); }));
    mount.hidden = !figures.length;
    if (!figures.length) { mount.innerHTML = ""; return; }
    /* a figure names its column the short way ("NewtonBench"); the engine finds the column */
    const position = (figure) => {
      const i = block.benchmarks.indexOf(result.columnFor(block, figure.benchmarks[0]));
      return i < 0 ? block.benchmarks.length : i;
    };
    const groups = [];
    figures.slice().sort((a, b) => position(a) - position(b)).forEach((figure) => {
      const label = figure.benchmarks.join(" · ");
      const group = groups.filter((item) => item.label === label)[0];
      if (group) group.figures.push(figure); else groups.push({ label: label, benchmark: figure.benchmarks.length === 1 ? block.benchmarks[position(figure)] : null, figures: [figure] });
    });
    mount.innerHTML = `<h2>Figures</h2>` + groups.map((group) => `<div class="pilot-fig-group"><h3>${group.benchmark ? link(group.benchmark) : escape(group.label)}</h3><div class="pilot-fig-grid">`
      + group.figures.map((figure) => {
        const from = figure.source in credit ? credit[figure.source] : `Source: ${figure.source}`;
        return `<figure class="pilot-fig"><a href="${escape(figure.file)}" target="_blank" rel="noreferrer"><img src="${escape(figure.file)}" width="${figure.width}" height="${figure.height}" loading="lazy" alt="${escape(figure.caption)}" /></a>`
          + `<figcaption>${escape(figure.caption)}${from ? ` <span>${escape(from)}</span>` : ""}</figcaption></figure>`;
      }).join("") + `</div></div>`).join("");
  }

  function draw() {
    drawBlock();
    drawLegend();
    drawTable();
    drawFigures();
    drawCost();
  }
  drawControls();
  draw();
})();
