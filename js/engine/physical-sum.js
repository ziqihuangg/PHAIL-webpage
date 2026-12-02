/* =============================================================================
   PhAIL - Physical Index: a weighted sum of components (maths only)
   -----------------------------------------------------------------------------
   Input: data/physical-index.js. Each component gives every model on it a
   score - a Ledger table's column (each model's best row) or another index
   at its own default settings, all models - recomputed on every page load.
     score on a component   = raw / that component's top raw x 100
     Physical Index         = sum over components of weight x score
                              (a component a model is not on counts 0)
   With weights summing to 1, a model first on every component has 100.
   ========================================================================== */

(function (root) {
  function componentScores(db, component) {
    const raw = new Map();
    if (component.table) {
      const group = db.resultGroups.filter((item) => item.id === component.table)[0];
      (group ? group.rows : []).forEach((row) => {
        const value = row[component.field || group.primary];
        if (typeof value !== "number") return;
        if (!raw.has(row.model) || value > raw.get(row.model)) raw.set(row.model, value);
      });
    } else if (component.index) {
      const E = root.phailRankingEngine;
      const A = root.phailRankingAnalysis;
      const config = root[component.index];
      if (E && A && config) {
        E.build(db, config, Object.assign({}, A.defaults, config.defaults || {})).entries
          .forEach((entry) => raw.set(entry.id, entry.index));
      }
    }
    return raw;
  }

  function build(db, config) {
    if (!db || !config) return null;
    const components = config.components.map((component) => {
      const raw = componentScores(db, component);
      const top = raw.size ? Math.max.apply(null, Array.from(raw.values())) : 0;
      return Object.assign({}, component, { raw: raw, top: top, models: raw.size });
    });
    const totalWeight = components.reduce((sum, component) => sum + component.weight, 0) || 1;
    const ids = [];
    components.forEach((component) => component.raw.forEach((_, id) => { if (ids.indexOf(id) === -1) ids.push(id); }));
    const entries = ids.map((id) => {
      const parts = components.map((component) => {
        const has = component.raw.has(id);
        const raw = has ? component.raw.get(id) : null;
        const score = has && component.top > 0 ? 100 * raw / component.top : 0;
        return { id: component.id, label: component.label, short: component.short, raw: raw, score: score,
          weight: component.weight / totalWeight, contribution: component.weight / totalWeight * score, present: has };
      });
      return { id: id, index: parts.reduce((sum, part) => sum + part.contribution, 0), parts: parts,
        coverage: parts.filter((part) => part.present).length };
    }).sort((a, b) => b.index - a.index || a.id.localeCompare(b.id));
    entries.forEach((entry, i) => { entry.rank = i + 1; });
    return { components: components, entries: entries, totalWeight: totalWeight };
  }

  /* --- facts: the numbers the page's prose quotes (js/common/facts.js) ---------------------- */
  const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  function facts(result) {
    const byId = new Map(result.components.map((component) => [component.id, component]));
    const all = result.entries.filter((entry) => entry.coverage === result.components.length);
    return {
      models: result.entries.length,
      components: result.components.length,
      componentsWord: WORDS[result.components.length] || result.components.length,
      shared: all.length,
      sharedWord: WORDS[all.length] || all.length,
      $: (key) => {
        const [name, arg] = key.split(":");
        const component = byId.get(arg);
        if (component) {
          if (name === "weightPct") return `${Math.round(100 * component.weight / result.totalWeight)}%`;
          if (name === "top") return Number(component.top.toFixed(1));
          if (name === "models") return component.models;
        }
        return undefined;
      }
    };
  }

  root.phailPhysicalSum = { build: build, facts: facts };
})(typeof window !== "undefined" ? window : this);
