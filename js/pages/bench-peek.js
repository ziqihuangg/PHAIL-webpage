/* =============================================================================
   PhAIL - point at a benchmark name to see its figures
   -----------------------------------------------------------------------------
   Used by the Physical AI Index and Pilot Run tabs. data/pilot-figures.js names
   each figure's block and columns the short way; the engine's columnFor finds
   the column. A name with figures carries data-peek="<column id>"; pointing at
   it (or tabbing to it) opens a floating panel laid over the page, so nothing
   on the page moves. Images load only when the panel opens. Not on touch
   screens: a tap there follows the link as before.
   ========================================================================== */

(function () {
  const escape = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const credit = { ours: "", team: "", dataset: "From the benchmark" };
  const canHover = !window.matchMedia || !window.matchMedia("(hover: none)").matches;

  window.phailBenchPeek = function (result, figures) {
    const byId = {};
    (figures || []).forEach((figure) => {
      const block = result.blockById[figure.block];
      figure.benchmarks.forEach((name) => {
        const column = result.columnFor(block, name);
        if (!column) return;
        const entry = byId[column.id] = byId[column.id] || { benchmark: column, figures: [] };
        if (entry.figures.indexOf(figure) < 0) entry.figures.push(figure);
      });
    });
    if (canHover) install(byId);
    return {
      has: (benchmark) => canHover && !!byId[benchmark.id],
      attr: (benchmark) => (canHover && byId[benchmark.id] ? ` data-peek="${escape(benchmark.id)}"` : "")
    };
  };

  const chip = (status) => (status ? `<span class="pilot-chip" style="background:${escape(status.bg || "transparent")};color:${escape(status.fg || "#8a949b")}"`
    + `${!status.bg || status.bg === "transparent" ? ' data-empty=""' : ""}>${escape(status.raw || status.label)}</span>` : "");

  function render(entry) {
    const list = entry.figures;
    return `<div class="peek-head"><b>${escape(entry.benchmark.name)}</b>${chip(entry.benchmark.status)}</div>`
      + `<div class="peek-grid">` + list.map((figure) => {
        const from = figure.source in credit ? credit[figure.source] : `Source: ${figure.source}`;
        return `<figure><a href="${escape(figure.file)}" target="_blank" rel="noreferrer"><img src="${escape(figure.file)}" width="${figure.width}" height="${figure.height}" decoding="async" alt="${escape(figure.caption)}" /></a>`
          + `<figcaption>${escape(figure.caption)}${from ? ` <span>${escape(from)}</span>` : ""}</figcaption></figure>`;
      }).join("") + `</div>`;
  }

  function install(byId) {
    const panel = document.createElement("div");
    panel.className = "peek";
    panel.hidden = true;
    document.body.appendChild(panel);
    let anchor = null;
    let openTimer = 0;
    let closeTimer = 0;

    /* below the name if it fits (or has more room than above), else above; kept inside the window */
    function place(el) {
      const pad = 8;
      const gap = 6;
      const rect = el.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      panel.style.maxHeight = "";
      const h = panel.offsetHeight;
      const below = window.innerHeight - rect.bottom - gap - pad;
      const above = rect.top - gap - pad;
      const down = below >= h || below >= above;
      const room = Math.max(160, down ? below : above);
      panel.style.maxHeight = `${Math.min(h, room)}px`;
      panel.style.left = `${Math.max(pad, Math.min(rect.left, width - panel.offsetWidth - pad))}px`;
      panel.style.top = `${down ? rect.bottom + gap : rect.top - gap - Math.min(h, room)}px`;
    }
    function show(el) {
      const entry = byId[el.dataset.peek];
      if (!entry || !el.isConnected) return;
      if (anchor) anchor.removeAttribute("data-peek-open");
      anchor = el;
      el.setAttribute("data-peek-open", "");
      panel.className = `peek${entry.figures.length > 1 ? " peek--two" : ""}`;
      panel.innerHTML = render(entry);
      panel.hidden = false;
      panel.scrollTop = 0;
      place(el);
    }
    function hide() {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
      if (anchor) anchor.removeAttribute("data-peek-open");
      anchor = null;
      panel.hidden = true;
      panel.innerHTML = "";
    }

    const peekOf = (node) => (node && node.closest ? node.closest("[data-peek]") : null);
    const inPanel = (node) => !!node && panel.contains(node);
    document.addEventListener("mouseover", (event) => {
      const el = peekOf(event.target);
      if (el || inPanel(event.target)) clearTimeout(closeTimer);
      if (el && el !== anchor) {
        clearTimeout(openTimer);
        openTimer = setTimeout(() => show(el), anchor ? 60 : 160);
      }
    });
    /* leaving the name or the panel closes it after a moment, so the pointer can cross the gap */
    document.addEventListener("mouseout", (event) => {
      const from = peekOf(event.target) || (inPanel(event.target) ? panel : null);
      const to = event.relatedTarget;
      if (!from || (to && (from.contains(to) || inPanel(to) || (anchor && anchor.contains(to))))) return;
      clearTimeout(openTimer);
      if (anchor) closeTimer = setTimeout(hide, 220);
    });
    document.addEventListener("focusin", (event) => {
      const el = peekOf(event.target);
      if (el) { clearTimeout(closeTimer); show(el); } else if (anchor && !inPanel(event.target)) hide();
    });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && anchor) hide(); });
    document.addEventListener("click", (event) => { if (anchor && !inPanel(event.target) && !peekOf(event.target)) hide(); });
    window.addEventListener("scroll", (event) => { if (anchor && !inPanel(event.target)) hide(); }, true);
    window.addEventListener("resize", () => { if (anchor) hide(); });
  }
})();
