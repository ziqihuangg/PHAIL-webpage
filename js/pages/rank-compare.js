/* =============================================================================
   PhAIL - index and boards, side by side (drawing only)
   -----------------------------------------------------------------------------
   One SVG for an index page that sets `compareView` in its config (the CAD
   Index). Top row: the index as horizontal bars for the models in view, no
   error bars (the table keeps the drop-one ranges).
   Second row: each board's own ranking - the score the index uses for each
   model - in columns, the same model joined by a line between neighbouring
   columns. Models in the top row keep their lab colour everywhere; the rest
   are grey. Pointing at a model lights it up in every row.
   Columns are ordered so that as few lines as possible have to skip over a
   column (a model on the two outer boards but not the middle one).
   ========================================================================== */

(function () {
  const NS = "http://www.w3.org/2000/svg";
  const esc = (text) => String(text === undefined || text === null ? "" : text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fixed = (value) => Number(value).toFixed(1);
  const GREY_BAR = "#d5d9dd";
  const GREY_LINE = "#c3c9ce";

  /* the board order with the fewest lines skipping the middle column */
  function order(boards) {
    if (boards.length !== 3) return boards;
    const has = boards.map((board) => new Set(board.rows.map((row) => row.model)));
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const skips = (p) => Array.from(has[p[0]]).filter((id) => has[p[2]].has(id) && !has[p[1]].has(id)).length;
    let best = perms[0];
    perms.forEach((p) => { if (skips(p) < skips(best)) best = p; });
    return best.map((i) => boards[i]);
  }

  /* opts: { result, shown (entries in view), short(board) -> name, nameOf(id),
             colorOf(id), href(id), indexLabel } */
  function draw(container, opts) {
    const boards = order(opts.result.boards.filter((board) => board.scale !== "elo"));
    const inView = new Set(opts.shown.map((entry) => entry.id));
    const width = Math.max(900, Math.round(container.clientWidth));
    const pad = 4;
    const topRow = 22;
    const colRow = 18;
    const gutter = 64;
    const colW = (width - 2 * pad - gutter * (boards.length - 1)) / boards.length;
    const rankW = 22;
    const nameW = 138;
    const valueW = 40;
    /* a name cut to fit its column (about 6.2 px a character at 11.5 px) */
    const fit = (name, px) => { const max = Math.floor(px / 6.2); return name.length > max ? name.slice(0, max - 1) + "…" : name; };

    /* top row: the index */
    const topNameW = 170;
    /* the top row is a centred block, its bars about twice a board column's bar width */
    const topBarW = Math.min(Math.round(2 * (colW - rankW - nameW - valueW)), width - 2 * pad - rankW - topNameW - valueW - 8);
    const topX = Math.max(pad, (width - (rankW + topNameW + topBarW + valueW)) / 2);
    const topBarX = topX + rankW + topNameW;
    const topMax = Math.max(100, ...opts.shown.map((entry) => entry.index));
    const topY0 = 22;
    const topH = Math.max(1, opts.shown.length) * topRow;

    /* second row: one column per board */
    const colY0 = topY0 + topH + 46;
    const colTop = colY0 + 20;
    const tallest = Math.max(...boards.map((board) => board.rows.length));
    const height = colTop + tallest * colRow + 8;

    const parts = [];
    const text = (x, y, value, cls, anchor) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}"${anchor ? ` text-anchor="${anchor}"` : ""}>${esc(value)}</text>`;
    const model = (id, inner, title) => `<g class="rc-m" data-model="${esc(id)}"><title>${esc(title)}</title>${inner}</g>`;

    parts.push(text(topX, 13, opts.indexLabel, "rc-head"));
    if (!opts.shown.length) parts.push(text(topX, topY0 + 15, "No model in this view.", "rc-dim"));
    opts.shown.forEach((entry, i) => {
      const y = topY0 + i * topRow;
      const w = Math.max(0, topBarW * entry.index / topMax);
      parts.push(model(entry.id,
        text(topX, y + 15, entry.rank, "rc-rank")
        + `<a href="${esc(opts.href(entry.id))}">${text(topX + rankW, y + 15, opts.nameOf(entry.id), "rc-name")}</a>`
        + `<rect x="${topBarX}" y="${y + 4}" width="${w.toFixed(1)}" height="${topRow - 8}" rx="2" fill="${esc(opts.colorOf(entry.id))}"/>`
        + text(topBarX + w + 6, y + 15, fixed(entry.index), "rc-value"),
        `${opts.nameOf(entry.id)}: index ${fixed(entry.index)}, rank ${entry.rank}` + (entry.range ? `; ${fixed(entry.range[0])}-${fixed(entry.range[1])} if one board is dropped` : "")));
    });

    /* column positions and each model's row in each column */
    const colX = boards.map((_, c) => pad + c * (colW + gutter));
    const rowOf = boards.map((board) => new Map(board.rows.map((row, r) => [row.model, r])));
    const yOf = (c, r) => colTop + r * colRow + colRow / 2;
    /* where a model's row ends on the left: just past its value label */
    const isVendor = (row) => typeof row.row.evidenceWeight === "number" && row.row.evidenceWeight < 1;
    const label = (row) => fixed(row.value) + (isVendor(row) ? "*" : "");
    const barArea = (c) => {
      const barX = colX[c] + rankW + nameW;
      return { x: barX, w: colW - rankW - nameW - valueW, max: Math.max(100, ...boards[c].rows.map((row) => row.value)) };
    };
    const rowEnd = (c, row) => {
      const area = barArea(c);
      return area.x + Math.max(0, area.w * row.value / area.max) + 4 + label(row).length * 6.1 + 3;
    };

    /* lines first, so the bars sit on top of them */
    const lines = [];
    for (let c = 0; c + 1 < boards.length; c += 1) {
      boards[c].rows.forEach((row) => {
        let next = c + 1;
        while (next < boards.length && !rowOf[next].has(row.model)) next += 1;
        if (next >= boards.length || (next > c + 1 && rowOf.slice(c + 1, next).some((map) => map.has(row.model)))) return;
        const x0 = rowEnd(c, row);          /* starts at the model, after its value */
        const x1 = colX[c] + colW;          /* the curve runs in the gutter */
        const x2 = colX[next] - 2;          /* and ends at the next column's rank */
        const y1 = yOf(c, rowOf[c].get(row.model));
        const y2 = yOf(next, rowOf[next].get(row.model));
        const lit = inView.has(row.model);
        const bend = (x2 - x1) / 2;
        lines.push({ lit: lit, svg: model(row.model,
          `<path d="M${x0.toFixed(1)},${y1.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} C${(x1 + bend).toFixed(1)},${y1.toFixed(1)} ${(x2 - bend).toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" class="rc-link${lit ? "" : " rc-link--grey"}${next > c + 1 ? " rc-link--skip" : ""}" stroke="${lit ? esc(opts.colorOf(row.model)) : GREY_LINE}"/>`,
          `${opts.nameOf(row.model)}: ${opts.short(boards[c])} #${rowOf[c].get(row.model) + 1}, ${opts.short(boards[next])} #${rowOf[next].get(row.model) + 1}`) });
      });
    }
    /* grey lines under coloured ones */
    lines.filter((line) => !line.lit).concat(lines.filter((line) => line.lit)).forEach((line) => parts.push(line.svg));

    boards.forEach((board, c) => {
      const x = colX[c];
      const area = barArea(c);
      const barX = area.x;
      const barW = area.w;
      const max = area.max;
      parts.push(text(x, colY0 + 10, `${opts.short(board)}  ·  ${board.rows.length} models  ·  weight ${Math.round(100 * board.weightShare)}%`
        + (board.reference ? `  ·  100 = ${fixed(board.reference.value)}` : ""), "rc-head"));
      board.rows.forEach((row, r) => {
        const y = colTop + r * colRow;
        const lit = inView.has(row.model);
        const w = Math.max(0, barW * row.value / max);
        const vendor = isVendor(row);
        parts.push(model(row.model,
          text(x, y + 13, r + 1, lit ? "rc-rank" : "rc-rank rc-dim")
          + text(x + rankW, y + 13, fit(opts.nameOf(row.model), nameW - 8), lit ? "rc-name rc-name--small" : "rc-name rc-name--small rc-dim")
          + `<rect x="${barX.toFixed(1)}" y="${y + 3}" width="${w.toFixed(1)}" height="${colRow - 6}" rx="2" fill="${lit ? esc(opts.colorOf(row.model)) : GREY_BAR}"/>`
          + text(barX + w + 4, y + 13, label(row), lit ? "rc-value rc-value--small" : "rc-value rc-value--small rc-dim"),
          `${opts.nameOf(row.model)} on ${board.label}: ${fixed(row.value)}, #${r + 1} of ${board.rows.length}` + (vendor ? " (vendor-reported, half weight)" : "")));
      });
    });

    container.innerHTML = `<div class="rc-wrap"><svg xmlns="${NS}" class="rank-compare" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.indexLabel)} and each board's ranking">${parts.join("")}</svg></div>`;

    /* pointing at a model lights it up everywhere */
    const svg = container.querySelector("svg");
    const groups = Array.from(svg.querySelectorAll(".rc-m"));
    const focus = (id) => {
      svg.classList.toggle("rc-focus", Boolean(id));
      groups.forEach((group) => group.classList.toggle("rc-on", group.dataset.model === id));
    };
    groups.forEach((group) => {
      group.addEventListener("mouseenter", () => focus(group.dataset.model));
      group.addEventListener("mouseleave", () => focus(null));
    });
  }

  window.phailRankCompare = { draw: draw, order: order };
})();
