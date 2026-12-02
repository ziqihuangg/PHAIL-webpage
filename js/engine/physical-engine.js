/* =============================================================================
   PhAIL - Physical Index: one ranking from the domain indices (maths only)
   -----------------------------------------------------------------------------
   Input: each domain index's ranking at its own default settings - exactly what
   the Robotics Index and CAD Index tabs show - and the domain list in
   data/physical-index.js. Only the ORDER of each ranking is used, never its
   scores. The algorithm below is fixed (agreed 2026-10-07); its input is
   recomputed on every page load, so any change inside a domain index flows
   through.

   1. Every "A above B" in a domain ranking is a relation.
   2. Where domains disagree on a pair, the side with more domain weight wins
      (a domain's weight = the boards its index uses); equal weight leaves
      the pair open.
   3. Relations chain: A above B and B above C give A above C. Models caught
      in a cycle of relations (possible only after step 2) are left unordered
      among themselves.
   4. The Physical ranking keeps every relation. Where none decides, the
      model higher up its own list goes first: its place (k - 1) / (n - 1)
      in each domain ranking, averaged by domain weight for a model in
      several domains; then the heavier domain, then the name.
   5. Each model's possible ranks run from 1 + (models it must be below) to
      N - (models it must be above): narrow when the domain rankings fix its
      place, wide when step 4 did.
   ========================================================================== */

(function (root) {
  /* Tarjan's strongly connected components over adjacency lists */
  function components(n, next) {
    const index = new Array(n).fill(-1);
    const low = new Array(n).fill(0);
    const onStack = new Array(n).fill(false);
    const stack = [];
    const comp = new Array(n).fill(-1);
    let counter = 0;
    let count = 0;
    const visit = (v) => {
      index[v] = low[v] = counter++;
      stack.push(v);
      onStack[v] = true;
      next[v].forEach((w) => {
        if (index[w] === -1) { visit(w); low[v] = Math.min(low[v], low[w]); }
        else if (onStack[w]) low[v] = Math.min(low[v], index[w]);
      });
      if (low[v] === index[v]) {
        let w;
        do { w = stack.pop(); onStack[w] = false; comp[w] = count; } while (w !== v);
        count += 1;
      }
    };
    for (let v = 0; v < n; v += 1) if (index[v] === -1) visit(v);
    return { comp: comp, count: count };
  }

  /* domains: [{ id, label, order: [model ids, best first], boards }] */
  function combine(domains) {
    const totalBoards = domains.reduce((sum, domain) => sum + domain.boards, 0) || 1;
    domains.forEach((domain) => { domain.weight = domain.boards / totalBoards; });
    const ids = [];
    const seen = new Map();
    domains.forEach((domain) => domain.order.forEach((id) => { if (!seen.has(id)) { seen.set(id, ids.length); ids.push(id); } }));
    const n = ids.length;

    /* steps 1-2: weighted votes on every pair that shares a domain */
    const vote = ids.map(() => new Map());
    domains.forEach((domain) => {
      const order = domain.order.map((id) => seen.get(id));
      for (let x = 0; x < order.length; x += 1) {
        for (let y = x + 1; y < order.length; y += 1) {
          const row = vote[order[x]];
          row.set(order[y], (row.get(order[y]) || 0) + domain.weight);
        }
      }
    });
    const next = ids.map(() => []);
    let contested = 0;
    for (let i = 0; i < n; i += 1) {
      vote[i].forEach((forI, j) => {
        const forJ = vote[j].get(i) || 0;
        if (forJ > 0 && i < j) contested += 1;
        if (forI > forJ) next[i].push(j);
      });
    }

    /* step 3: chains, with cycles collapsed into unordered groups */
    const scc = components(n, next);
    const compNext = Array.from({ length: scc.count }, () => new Set());
    for (let i = 0; i < n; i += 1) next[i].forEach((j) => { if (scc.comp[i] !== scc.comp[j]) compNext[scc.comp[i]].add(scc.comp[j]); });
    const below = compNext.map((_, c) => {
      const reached = new Set();
      const todo = Array.from(compNext[c]);
      while (todo.length) {
        const d = todo.pop();
        if (reached.has(d)) continue;
        reached.add(d);
        compNext[d].forEach((e) => todo.push(e));
      }
      return reached;
    });
    const size = new Array(scc.count).fill(0);
    scc.comp.forEach((c) => { size[c] += 1; });
    const mustBeBelow = ids.map((_, i) => Array.from(below[scc.comp[i]]).reduce((sum, c) => sum + size[c], 0));
    const mustBeAbove = ids.map((_, i) => {
      let count = 0;
      for (let c = 0; c < scc.count; c += 1) if (below[c].has(scc.comp[i])) count += size[c];
      return count;
    });

    /* step 4: place a model once every model it must follow is placed */
    const place = ids.map((id) => {
      let weight = 0;
      let sum = 0;
      let heaviest = 0;
      const on = [];
      domains.forEach((domain) => {
        const k = domain.order.indexOf(id);
        if (k === -1) return;
        weight += domain.weight;
        sum += domain.weight * (domain.order.length > 1 ? k / (domain.order.length - 1) : 0);
        heaviest = Math.max(heaviest, domain.weight);
        on.push({ id: domain.id, label: domain.label, rank: k + 1, of: domain.order.length });
      });
      return { position: sum / weight, heaviest: heaviest, on: on };
    });
    const placed = [];
    const done = new Array(n).fill(false);
    const ancestorComps = ids.map((_, i) => {
      const list = [];
      for (let c = 0; c < scc.count; c += 1) if (below[c].has(scc.comp[i])) list.push(c);
      return list;
    });
    const compDone = new Array(scc.count).fill(0);
    while (placed.length < n) {
      let pick = -1;
      for (let i = 0; i < n; i += 1) {
        if (done[i] || !ancestorComps[i].every((c) => compDone[c] === size[c])) continue;
        if (pick === -1) { pick = i; continue; }
        const a = place[i];
        const b = place[pick];
        if (a.position < b.position || (a.position === b.position && (a.heaviest > b.heaviest
          || (a.heaviest === b.heaviest && ids[i] < ids[pick])))) pick = i;
      }
      done[pick] = true;
      compDone[scc.comp[pick]] += 1;
      placed.push(pick);
    }

    /* step 5 and the summary */
    const entries = placed.map((i, k) => ({
      id: ids[i],
      rank: k + 1,
      possible: [1 + mustBeAbove[i], n - mustBeBelow[i]],
      position: place[i].position,
      domains: place[i].on,
      coverage: place[i].on.length
    }));
    let decided = 0;
    for (let i = 0; i < n; i += 1) decided += mustBeBelow[i];
    const pairs = n * (n - 1) / 2;
    return {
      domains: domains,
      entries: entries,
      pairs: pairs,
      decided: decided,
      open: pairs - decided,
      contested: contested,
      shared: entries.filter((entry) => entry.coverage > 1).map((entry) => entry.id)
    };
  }

  /* The domain rankings exactly as their tabs compute them, then combine. */
  function build(db, config) {
    const E = root.phailRankingEngine;
    const A = root.phailRankingAnalysis;
    if (!db || !config || !E || !A) return null;
    const domains = config.domains.map((domain) => {
      const indexConfig = root[domain.config];
      if (!indexConfig) return null;
      /* each index as its own tab opens it (the CAD Index: normalized average) */
      const result = E.build(db, indexConfig, Object.assign({}, A.defaults, indexConfig.defaults || {}));
      return { id: domain.id, label: domain.label, short: domain.short, page: domain.page,
        order: result.entries.map((entry) => entry.id), boards: result.boards.length, result: result };
    }).filter(Boolean);
    return combine(domains);
  }

  /* --- facts: the numbers the page's prose quotes (js/common/facts.js) ---------------------- */
  const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function facts(result) {
    const byId = new Map(result.domains.map((domain) => [domain.id, domain]));
    const entryOf = new Map(result.entries.map((entry) => [entry.id, entry]));
    const pct = (part, whole) => `${Math.round(100 * part / whole)}%`;
    return {
      models: result.entries.length,
      domains: result.domains.length,
      domainsWord: WORDS[result.domains.length] || result.domains.length,
      shared: result.shared.length,
      sharedWord: WORDS[result.shared.length] || result.shared.length,
      pairs: result.pairs.toLocaleString("en"),
      decidedPct: pct(result.decided, result.pairs),
      openPct: pct(result.open, result.pairs),
      contested: result.contested,
      $: (key) => {
        const [name, arg] = key.split(":");
        const domain = byId.get(arg);
        if (domain) {
          if (name === "boards") return domain.boards;
          if (name === "models") return domain.order.length;
          if (name === "weightPct") return `${Math.round(100 * domain.weight)}%`;
        }
        const entry = entryOf.get(arg);
        if (entry) {
          if (name === "rank") return entry.rank;
          if (name === "possible") return entry.possible[0] === entry.possible[1] ? String(entry.possible[0]) : `${entry.possible[0]}-${entry.possible[1]}`;
        }
        return undefined;
      }
    };
  }

  root.phailPhysicalEngine = { combine: combine, build: build, facts: facts };
})(typeof window !== "undefined" ? window : this);
