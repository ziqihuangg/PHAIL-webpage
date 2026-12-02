/* =============================================================================
   PhAIL - Physical AI Index pilot run: reads the team sheet (no markup)
   -----------------------------------------------------------------------------
   build(sheet, cfg) turns data/raw/pai-sheet.js, mapped by data/physical-ai-index.js, into
     blocks      every layer x discipline of the architecture, empty or not,
                 with the pilot benchmarks placed in it and its totals
     benchmarks  one per named column of the Pilot Run tab, in sheet order
     setups      one per model x harness x reasoning level (columns A-C)
     cell(b, s)  the five metric cells of one benchmark x setup: raw text as
                 served, and parsed (score, progress, cost, tokens, time)
     plans       the overview tab's text per discipline: each layer, gap, owner
     problems    whatever the sheet does not say cleanly (the Checks tab lists it)
   Totals only add what adds up: tasks run and API cost. Scores from different
   benchmarks are never averaged or summed.
   ========================================================================== */

(function (root) {
  const NUMBER = /^-?\d+(?:\.\d+)?$/;
  const DASH = /^[-–—]+$/;
  const text = (value) => String(value === undefined || value === null ? "" : value).trim();

  /* "≥ $63.77", ">=360.33" -> { value, atLeast: true }; "26.67%" -> 26.67; text that is not a number -> null */
  function number(raw) {
    const s = text(raw);
    const bare = s.replace(/>=|[≥$,%\s]/g, "");
    return NUMBER.test(bare) ? { value: Number(bare), atLeast: /≥|>=/.test(s) } : null;
  }
  /* "29/36", "10 / 10" -> { done: 29, planned: 36 }; a bare count ("481": the whole set was run) -> done = planned */
  function progress(raw) {
    const s = text(raw);
    const m = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (m) return { done: Number(m[1]), planned: Number(m[2]) };
    return /^\d+$/.test(s) ? { done: Number(s), planned: Number(s) } : null;
  }
  /* a name over several lines in its cell ("FrontierScience\n热学14题") reads as one line */
  const oneLine = (value) => text(value).replace(/\s*\n\s*/g, " ");
  /* 0 -> "A", 26 -> "AA": the sheet's own column names, for problem lists */
  function letter(c) {
    let s = "";
    for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  }

  function build(sheet, cfg) {
    if (!sheet || !cfg) return null;
    const tab = sheet.tabs.pilot;
    const grid = tab.values;
    const at = (r, c) => text((grid[r] || [])[c]);
    const problems = { labels: [], placed: [], unplaced: [], metrics: [], scores: [], progress: [], links: [], overview: [], status: [] };

    /* --- the architecture: every block, in layer order ------------------------------------ */
    const blocks = [];
    const blockById = {};
    const addBlock = (layer, discipline, crossCutting) => {
      const block = { id: `${layer.id}-${discipline.id}`, layer: layer, discipline: discipline, crossCutting: crossCutting, benchmarks: [] };
      blocks.push(block);
      blockById[block.id] = block;
      return block;
    };
    cfg.layers.forEach((layer) => {
      cfg.disciplines.forEach((discipline) => addBlock(layer, discipline, false));
      cfg.crossCutting.filter((item) => item.layer === layer.id).forEach((item) => addBlock(layer, item, true));
    });
    const blockName = (block) => `${block.layer.label} / ${block.discipline.label}`;
    const layerOf = (name) => cfg.layers.filter((layer) => layer.sheet.indexOf(name) !== -1)[0];
    const disciplineOf = (name) => cfg.disciplines.concat(cfg.crossCutting).filter((item) => item.sheet.indexOf(name) !== -1)[0];

    /* --- row 1: each merged label "Layer / Discipline" covers its columns ------------------ */
    const columnBlock = {};
    const spans = tab.merges.map((m) => m.slice());
    /* a label with no merged cells covers its columns up to the next label or merged range */
    const width = Math.max.apply(null, grid.map((row) => row.length));
    const starts = (grid[0] || []).map((label, c) => (text(label) ? c : -1)).filter((c) => c >= 0).concat(tab.merges.map((m) => m[0]));
    (grid[0] || []).forEach((label, c) => {
      if (!text(label) || spans.some((m) => m[0] === c)) return;
      const next = starts.filter((s) => s > c);
      spans.push([c, next.length ? Math.min.apply(null, next) : width]);
    });
    spans.forEach(([first, end]) => {
      const label = at(0, first);
      const parts = label.split("/").map(text);
      const layer = layerOf(parts[0]);
      const discipline = disciplineOf(parts[1] || "");
      const block = layer && discipline ? blockById[`${layer.id}-${discipline.id}`] : null;
      if (!block) { problems.labels.push(`${letter(first)}1 "${label}"`); return; }
      for (let c = first; c < end; c += 1) columnBlock[c] = block;
    });

    /* --- rows 2 and 3: benchmark names with their links, and who runs each ---------------- */
    const nameRow = grid.findIndex((row) => text(row[3]).indexOf("Benchmark") === 0);
    const ownerRow = grid.findIndex((row) => text(row[3]).indexOf("Info") === 0);
    const linkOf = (c, name) => {
      const raw = text(tab.links[String(c)]);
      const fail = (why) => { problems.links.push(`${letter(c)} ${name}: ${why}`); return ""; };
      if (!raw) return fail("no link");
      let url;
      try { url = new URL(raw); } catch (error) { return fail(`"${raw}" is not an address`); }
      if (url.hostname.indexOf(".") === -1) return fail(`"${raw}" does not open`);
      if (url.hostname === "docs.google.com" && url.pathname.indexOf(sheet.id) !== -1) { fail("links to the team sheet, not to the benchmark"); return raw; }
      if (/(^|\.)feishu\.cn$|(^|\.)larksuite\.com$/.test(url.hostname)) { fail("links to the team's Feishu docs, not to the benchmark"); return raw; }
      Array.from(url.searchParams.keys()).filter((key) => /^utm_/.test(key)).forEach((key) => url.searchParams.delete(key));
      return url.toString();
    };
    /* row 4: the Core Set decision for each column, read by the phrases in data/physical-ai-index.js */
    const statusCfg = cfg.status || { kinds: [], none: { id: "none", short: "-", label: "" } };
    const statusRow = statusCfg.sheet ? grid.findIndex((row) => text(row[3]).indexOf(statusCfg.sheet) !== -1) : -1;
    const statusOf = (c) => {
      const raw = statusRow < 0 ? "" : text((grid[statusRow] || [])[c]);
      if (!raw) return Object.assign({ raw: "" }, statusCfg.none);
      const kind = statusCfg.kinds.filter((item) => raw.indexOf(item.match) !== -1)[0];
      if (!kind) problems.status.push(`${letter(c)}${statusRow + 1} "${raw}"`);
      return Object.assign({ raw: raw }, kind || { id: "other", short: raw, label: raw });
    };
    let unplaced = null;
    const benchmarks = [];
    (grid[nameRow] || []).forEach((raw, c) => {
      const name = oneLine(raw);
      if (c < 4 || !name) return;
      let block = columnBlock[c];
      let placed = "";
      if (!block) {
        const rule = (cfg.place || []).filter((item) => item.names.indexOf(name) !== -1 && (item.follow === "left" ? columnBlock[c - 1] : blockById[item.block]))[0];
        if (rule) {
          block = rule.follow === "left" ? columnBlock[c - 1] : blockById[rule.block];
          columnBlock[c] = block;
          placed = rule.why;
          problems.placed.push(`${letter(c)} ${name} -> ${blockName(block)}`);
        } else {
          unplaced = unplaced || { id: "unplaced", layer: { id: "none", label: "No block" }, discipline: { id: "none", label: "Not under a block label" }, crossCutting: false, benchmarks: [] };
          block = unplaced;
          problems.unplaced.push(`${letter(c)} ${name}`);
        }
      }
      const benchmark = { id: `${letter(c)}`, column: c, name: name, url: linkOf(c, name), owner: at(ownerRow, c), block: block, placed: placed, status: statusOf(c) };
      benchmarks.push(benchmark);
      block.benchmarks.push(benchmark);
    });
    if (unplaced) { blocks.push(unplaced); blockById.unplaced = unplaced; }

    /* --- columns A-D: one setup per model row, then one row per metric -------------------- */
    const setups = [];
    let current = null;
    for (let r = Math.max(ownerRow, statusRow) + 1; r < grid.length; r += 1) {
      if (at(r, 0)) {
        const model = oneLine(at(r, 0));
        const lab = (cfg.labs || []).filter((pair) => model.indexOf(pair[0]) === 0)[0];
        /* "Codex【EFE Luna has no high, ...】": the harness, and the sheet's note on it */
        const harness = /^([^【]*)(?:【([^】]*)】)?/.exec(oneLine(at(r, 1)));
        current = { id: `row${r + 1}`, row: r, model: model, harness: text(harness[1]), note: text(harness[2] || ""), level: at(r, 2), org: lab ? lab[1] : "unconfirmed", rows: {} };
        setups.push(current);
      }
      const label = at(r, 3);
      const metric = cfg.metrics.filter((item) => label.indexOf(item.sheet) === 0)[0];
      if (current && metric) current.rows[metric.id] = r;
      else if (label) problems.metrics.push(`D${r + 1} "${label}"`);
    }
    setups.forEach((setup) => cfg.metrics.forEach((metric) => {
      if (setup.rows[metric.id] === undefined) problems.metrics.push(`${setup.model} ${setup.level}: no ${metric.label} row`);
    }));

    /* --- the cells ---------------------------------------------------------------------- */
    const cells = {};
    const all = [];
    benchmarks.forEach((benchmark) => setups.forEach((setup) => {
      const raw = {};
      let any = false;
      cfg.metrics.forEach((metric) => {
        raw[metric.id] = setup.rows[metric.id] === undefined ? "" : at(setup.rows[metric.id], benchmark.column);
        if (raw[metric.id]) any = true;
      });
      if (!any) return;
      const where = `${benchmark.id} ${benchmark.name}, ${setup.model} ${setup.level}`;
      const cell = { benchmark: benchmark, setup: setup, raw: raw, progress: progress(raw.progress),
        score: number(raw.score), cost: number(raw.cost), tokens: number(raw.tokens), time: number(raw.time) };
      if (cell.score && (cell.score.atLeast || cell.score.value < 0 || cell.score.value > 100)) cell.score = null;
      if (raw.score && !cell.score && !DASH.test(raw.score)) problems.scores.push(`${where}: "${raw.score}"`);
      if (raw.progress && !cell.progress && !DASH.test(raw.progress)) problems.progress.push(`${where}: "${raw.progress}"`);
      if (cell.progress && cell.progress.done > cell.progress.planned) problems.progress.push(`${where}: "${raw.progress}" finishes more than it plans`);
      cell.complete = !!cell.progress && cell.progress.planned > 0 && cell.progress.done >= cell.progress.planned;
      cell.partial = !!cell.progress && cell.progress.done < cell.progress.planned;
      cells[`${benchmark.id}|${setup.id}`] = cell;
      all.push(cell);
    }));
    const cell = (benchmark, setup) => cells[`${benchmark.id}|${setup.id}`] || null;

    /* tasks run and API cost add up across cells; nothing else does */
    const totals = (list) => {
      const out = { cells: list.length, scored: 0, tasks: 0, cost: 0, costAtLeast: false, benchmarks: 0, setups: 0 };
      const seenBenchmarks = new Set();
      const seenSetups = new Set();
      list.forEach((item) => {
        seenBenchmarks.add(item.benchmark.id);
        seenSetups.add(item.setup.id);
        if (item.score) out.scored += 1;
        if (item.progress) out.tasks += item.progress.done;
        if (item.cost) { out.cost += item.cost.value; if (item.cost.atLeast) out.costAtLeast = true; }
      });
      out.benchmarks = seenBenchmarks.size;
      out.setups = seenSetups.size;
      return out;
    };

    benchmarks.forEach((benchmark) => {
      benchmark.cells = setups.map((setup) => cell(benchmark, setup)).filter(Boolean);
      const scored = benchmark.cells.filter((item) => item.score);
      benchmark.best = scored.length ? Math.max.apply(null, scored.map((item) => item.score.value)) : null;
      benchmark.bestSetups = scored.filter((item) => item.score.value === benchmark.best).map((item) => item.setup);
      benchmark.totals = totals(benchmark.cells);
      /* questions in the pilot: the most any setup finished or planned ("10 / 0" counts 10) */
      benchmark.questions = benchmark.cells.reduce((n, item) => (item.progress ? Math.max(n, item.progress.done, item.progress.planned) : n), 0);
    });
    const cellsOf = (list) => [].concat.apply([], list.map((block) => [].concat.apply([], block.benchmarks.map((benchmark) => benchmark.cells))));
    const questionsOf = (list) => list.reduce((n, block) => n + block.benchmarks.reduce((m, benchmark) => m + benchmark.questions, 0), 0);
    blocks.forEach((block) => {
      const list = cellsOf([block]);
      block.totals = totals(list);
      block.questions = questionsOf([block]);
      block.setups = setups.filter((setup) => list.some((item) => item.setup === setup));
      block.owners = Array.from(new Set(block.benchmarks.map((benchmark) => benchmark.owner).filter(Boolean)));
    });
    setups.forEach((setup) => {
      const list = all.filter((item) => item.setup === setup);
      setup.totals = totals(list);
      setup.blocks = blocks.filter((block) => list.some((item) => item.benchmark.block === block)).length;
    });

    /* --- the overview tab: one row per discipline, one column per layer -------------------- */
    const overview = sheet.tabs.overview.values;
    const header = (overview[0] || []).map(text);
    const columnOf = (prefix) => header.findIndex((head) => head.indexOf(prefix) === 0);
    const plans = {};
    cfg.disciplines.forEach((discipline) => {
      const row = overview.slice(1).filter((cells) => text(cells[0]).indexOf(discipline.zh) === 0)[0];
      if (!row) { problems.overview.push(`no row starts with ${discipline.zh}`); return; }
      const layers = {};
      cfg.layers.forEach((layer) => {
        const c = columnOf(layer.overview);
        if (c < 0) problems.overview.push(`no column headed ${layer.overview}`);
        layers[layer.id] = c < 0 ? "" : text(row[c]);
      });
      const gap = columnOf(cfg.overview.gap);
      plans[discipline.id] = { heading: text(row[0]), layers: layers, gap: gap < 0 ? "" : text(row[gap]), owner: text(row[cfg.overview.ownerColumn]) };
    });
    overview.slice(1).forEach((cells) => {
      if (!cfg.disciplines.some((discipline) => text(cells[0]).indexOf(discipline.zh) === 0)) problems.overview.push(`row "${text(cells[0]).split("\n")[0]}" is not a discipline of the architecture`);
    });

    /* counts the architecture page prints: per layer, per discipline, and each block's share of the setups */
    const setupsRun = setups.filter((setup) => setup.totals.cells).length;
    blocks.forEach((block) => { block.setupShare = setupsRun ? block.setups.length / setupsRun : 0; });
    /* per layer and per discipline: what adds up (tasks run, API cost) plus counts */
    const sum = (list) => Object.assign(totals(cellsOf(list)), {
      blocks: list.length, benchmarks: list.reduce((n, block) => n + block.benchmarks.length, 0), questions: questionsOf(list) });
    const layerTotals = {};
    cfg.layers.forEach((layer) => { layerTotals[layer.id] = sum(blocks.filter((block) => block.layer === layer && block.benchmarks.length)); });
    const disciplineTotals = {};
    cfg.disciplines.concat(cfg.crossCutting).forEach((discipline) => {
      disciplineTotals[discipline.id] = sum(blocks.filter((block) => block.discipline === discipline && block.benchmarks.length));
    });

    /* block API cost on a log scale, 0 = cheapest block, 1 = dearest (costs span orders of magnitude) */
    const costs = blocks.filter((block) => block.totals.cost > 0).map((block) => block.totals.cost);
    const low = costs.length ? Math.log10(Math.min.apply(null, costs)) : 0;
    const high = costs.length ? Math.log10(Math.max.apply(null, costs)) : 0;
    const costShade = (cost) => (cost > 0 && high > low ? (Math.log10(cost) - low) / (high - low) : 0);

    /* Core Set decisions: how many columns of each kind, overall and per block */
    const statusCount = (list) => {
      const out = {};
      list.forEach((benchmark) => { out[benchmark.status.id] = (out[benchmark.status.id] || 0) + 1; });
      return out;
    };
    blocks.forEach((block) => { block.statusCounts = statusCount(block.benchmarks); });
    /* the column of a block a name refers to: the same name, else the column whose name starts with it
       ("NewtonBench" -> "NewtonBench-Optics-10"); figures name their columns this way */
    const key = (name) => String(name).trim().toLowerCase();
    const columnFor = (block, name) => {
      if (!block) return null;
      const exact = block.benchmarks.filter((benchmark) => key(benchmark.name) === key(name))[0];
      if (exact) return exact;
      return block.benchmarks.filter((benchmark) => key(benchmark.name).indexOf(key(name)) === 0
        && /[-\s（(【]/.test(benchmark.name.trim().charAt(String(name).trim().length)))[0] || null;
    };

    const base = sheet.url.replace(/\/edit.*$/, "/edit");
    return {
      statusCounts: statusCount(benchmarks), columnFor: columnFor,
      layerTotals: layerTotals, disciplineTotals: disciplineTotals, costShade: costShade,
      costRange: costs.length ? [Math.min.apply(null, costs), Math.max.apply(null, costs)] : [0, 0],
      sheet: { title: sheet.title, fetched: sheet.fetched, url: base, pilot: { title: tab.title, url: `${base}#gid=${tab.gid}` },
        overview: { title: sheet.tabs.overview.title, url: `${base}#gid=${sheet.tabs.overview.gid}` } },
      layers: cfg.layers, blocks: blocks, blockById: blockById, benchmarks: benchmarks, setups: setups, cell: cell,
      totals: Object.assign(totals(all), {
        benchmarks: benchmarks.length,
        questions: questionsOf(blocks),
        names: new Set(benchmarks.map((benchmark) => benchmark.name.toLowerCase())).size,
        blocks: blocks.filter((block) => block.id !== "unplaced").length,
        blocksRun: blocks.filter((block) => block.id !== "unplaced" && block.benchmarks.length).length,
        setupsRun: setupsRun,
        setupsListed: setups.length
      }),
      plans: plans, problems: problems, spans: spans.length
    };
  }

  /* for check.html: what the sheet does not say cleanly; figures (data/pilot-figures.js) under a real column */
  function checks(result, figures) {
    const p = result.problems;
    const item = (name, ok, detail, list, softly) => ({ name: name, status: ok ? "pass" : softly ? "warn" : "fail", detail: detail || "", list: list || [] });
    const lost = [];
    (figures || []).forEach((figure) => {
      const block = result.blockById[figure.block];
      if (!block) { lost.push(`${figure.file}: no block ${figure.block}`); return; }
      figure.benchmarks.forEach((name) => {
        if (!result.columnFor(block, name)) lost.push(`${figure.file}: no column "${name}" in ${figure.block}`);
      });
    });
    const undecided = result.benchmarks.filter((benchmark) => benchmark.status.id === "none").map((benchmark) => `${benchmark.id} ${benchmark.name}`);
    return [
      item("Pilot run figures: each sits under a column of its block", !lost.length, `${(figures || []).length} figures`, lost),
      item("Pilot Run tab: every Core Set cell (row 4) reads as one of the decisions in data/physical-ai-index.js", !p.status.length, "", p.status),
      item("Pilot Run tab: every column has a Core Set decision", !undecided.length, `${undecided.length} of ${result.benchmarks.length} without one`, undecided, true),
      item("Pilot Run tab: every block label in its first row names a layer and a discipline of the architecture", !p.labels.length, `${result.spans} labels`, p.labels),
      item("Pilot Run tab: every benchmark column sits under a block label", !p.placed.length && !p.unplaced.length,
        `${result.benchmarks.length} benchmarks; ${p.placed.length} placed by hand (data/physical-ai-index.js place), ${p.unplaced.length} in no block`,
        p.placed.concat(p.unplaced.map((line) => `${line}: in no block`)), !p.unplaced.length),
      item("Pilot Run tab: every model setup has its five metric rows", !p.metrics.length, `${result.setups.length} setups`, p.metrics),
      item("Pilot Run tab: every score is a number from 0 to 100 (a dash is read as no score)", !p.scores.length, "shown as text, left out of best scores", p.scores, true),
      item("Pilot Run tab: every progress cell reads finished / planned", !p.progress.length, "", p.progress, true),
      item("Pilot Run tab: every benchmark link opens the benchmark", !p.links.length, "", p.links, true),
      item("Overview tab: one row per discipline of the architecture, with a column for each layer", !p.overview.length, "", p.overview)
    ];
  }

  root.phailPaiPilot = { build: build, checks: checks, number: number, progress: progress, letter: letter };
})(typeof window !== "undefined" ? window : this);
