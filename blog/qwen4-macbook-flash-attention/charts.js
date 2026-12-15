// Plotly charts for "Characterizing 4-bit Qwen4 Inference on Apple M5 Max". Every value comes from data/results.json.
(() => {
  const INK = "#333", MUTED = "#606060", GRID = "#e8e8e8", ACCENT = "#23617d", LOSS = "#9b3b2a", LIGHT = "#a8a8a8";
  const MID = "#6a6a6a", DARK = "#2f2f2f";
  const FONT = { family: 'Consolas, "Liberation Mono", Menlo, monospace', size: 13, color: INK };
  const CONFIG = { displayModeBar: false, responsive: true };
  // Phones get smaller tick labels, shorter titles and tighter margins (charts re-render when this flips).
  const narrow = () => (document.querySelector(".plot")?.clientWidth || 640) < 480;
  const fs = () => (narrow() ? 10 : 12);
  const small = (text, short) => ({ text: narrow() && short ? short : text, font: { ...FONT, size: fs() } });

  const base = (extra = {}) => ({
    font: FONT,
    paper_bgcolor: "#fff",
    plot_bgcolor: "#fff",
    margin: { l: 8, r: 12, t: 28, b: 44 },
    hoverlabel: { font: FONT, bgcolor: "#fff", bordercolor: "#b9b9b9" },
    legend: { orientation: "h", x: 0, xanchor: "left", y: 1.02, yanchor: "bottom", font: { ...FONT, size: fs() } },
    xaxis: { gridcolor: "#fff", linecolor: "#b1b1b1", tickfont: { ...FONT, size: fs(), color: MUTED }, automargin: true },
    yaxis: { gridcolor: GRID, zerolinecolor: "#999", linecolor: "#b1b1b1", tickfont: { ...FONT, size: fs(), color: MUTED }, automargin: true },
    bargap: 0.28,
    ...extra,
  });

  const draw = (id, traces, layout) => {
    const el = document.getElementById(id);
    if (el) Plotly.react(el, traces, layout, CONFIG);
  };
  const valText = (values, suffix = "") => values.map((v) => `${v}${suffix}`);

  function faSweep(d) {
    const sel = document.getElementById("fa-metric");
    if (!sel) return () => {};
    const rows = d.fa_sweep;
    const x = rows.map((r) => r.label);
    const render = () => {
      const metric = sel.value;
      if (metric === "speedup") {
        draw("chart-fa-sweep", [
          { type: "bar", name: "decode, FA on / FA off", x, y: rows.map((r) => r.ratio.decode), marker: { color: ACCENT },
            // Keep the first decode label inside its bar so it clears the 1x line.
            text: rows.map((r) => `${r.ratio.decode.toFixed(2)}x`),
            textposition: rows.map((_, i) => i === 0 ? "inside" : "outside"), cliponaxis: false,
            textfont: { ...FONT, size: fs() - 1, color: MUTED },
            insidetextfont: { ...FONT, size: fs() - 1, color: "#fff" },
            customdata: rows.map((r) => [r.on.decode, r.off.decode]),
            hovertemplate: "%{x} prompt tokens<br>decode %{customdata[0]:.1f} vs %{customdata[1]:.1f} tok/s<br>%{y:.2f}x with FA on<extra></extra>" },
          { type: "bar", name: "prefill, FA on / FA off", x, y: rows.map((r) => r.ratio.prefill), marker: { color: LIGHT },
            text: rows.map((r) => `${r.ratio.prefill.toFixed(2)}x`), textposition: "outside", cliponaxis: false,
            textfont: { ...FONT, size: fs() - 1, color: MUTED },
            customdata: rows.map((r) => [r.on.prefill, r.off.prefill]),
            hovertemplate: "%{x} prompt tokens<br>prefill %{customdata[0]:.0f} vs %{customdata[1]:.0f} tok/s<br>%{y:.2f}x with FA on<extra></extra>" },
        ], base({ barmode: "group", bargap: 0.24, margin: { l: 8, r: 12, t: 40, b: 48 },
          shapes: [{ type: "line", layer: "below", x0: -0.5, x1: 4.5, y0: 1, y1: 1, line: { color: "#999", width: 1, dash: "dot" } }],
          yaxis: { ...base().yaxis, range: [0, 3.85], title: small("FA on / FA off (x)", "speedup (x)") },
          xaxis: { ...base().xaxis, title: small("prompt tokens", "tokens") } }));
        return;
      }
      const key = metric === "decode" ? "decode" : "prefill";
      const on = rows.map((r) => r.on[key]);
      const off = rows.map((r) => r.off[key]);
      const ymax = Math.max(...on, ...off);
      const dec = key === "decode";
      draw("chart-fa-sweep", [
        { type: "scatter", mode: "lines+markers", name: "FA on", x, y: on, line: { color: ACCENT, width: 2 }, marker: { color: ACCENT, size: 7 },
          customdata: rows.map((r) => [r.ratio[key], r.on.wall_s, r.off.wall_s]),
          hovertemplate: "%{x} prompt tokens<br>FA on: %{y:.1f} tok/s<br>%{customdata[0]:.2f}x vs FA off<br>wall %{customdata[1]:.1f} s on, %{customdata[2]:.1f} s off<extra></extra>" },
        { type: "scatter", mode: "lines+markers", name: "FA off", x, y: off, line: { color: MID, width: 2, dash: "dot" }, marker: { color: MID, size: 7, symbol: "square" },
          customdata: rows.map((r) => [r.on.wall_s, r.off.wall_s]),
          hovertemplate: "%{x} prompt tokens<br>FA off: %{y:.1f} tok/s<br>wall %{customdata[1]:.1f} s<extra></extra>" },
      ], base({ margin: { l: 8, r: 14, t: 40, b: 48 },
        yaxis: { ...base().yaxis, range: [0, ymax * 1.2], title: small(`${key} tok/s`, "tok/s") },
        xaxis: { ...base().xaxis, title: small("prompt tokens", "tokens"),
          gridcolor: "#f1f1f1" },
        annotations: dec ? [{ x: 4, y: on[4], xanchor: "right", yanchor: "bottom", yshift: 8, text: narrow() ? "3.15x" : "3.15x faster at 131k", showarrow: false, font: { ...FONT, size: fs() - 1, color: ACCENT } }] : [] }));
    };
    sel.addEventListener("change", render);
    return render;
  }

  function mtp(d) {
    const rows = d.mtp.rows;
    const workloads = d.mtp.workloads.map((w) => w.key);
    const x = d.mtp.workloads.map((w) => (narrow() ? w.short : w.label));
    const colors = { mtp_off: LIGHT, mtp_q4: ACCENT, mtp_q8: MID, spec_n2: DARK };
    const traces = d.mtp.variants.map((v) => {
      const cells = workloads.map((w) => rows.find((r) => r.workload === w && r.variant === v.key));
      return {
        type: "bar", name: v.label, x, y: cells.map((c) => c.gen_tps), marker: { color: colors[v.key] },
        text: cells.map((c) => c.gen_tps.toFixed(1)), textposition: "outside", cliponaxis: false,
        textfont: { ...FONT, size: fs() - 1, color: MUTED },
        customdata: cells.map((c) => [c.range[0], c.range[1], c.accept_rate === null ? "none" : `${Math.round(c.accept_rate * 100)}%`, c.speedup_vs_off]),
        hovertemplate: `%{x}<br>${v.label}: %{y:.1f} tok/s (range %{customdata[0]:.1f} to %{customdata[1]:.1f})<br>draft acceptance: %{customdata[2]}<br>%{customdata[3]:.2f}x vs MTP off<extra></extra>`,
      };
    });
    draw("chart-mtp", traces, base({ barmode: "group", bargap: 0.22, bargroupgap: 0.08, margin: { l: 8, r: 12, t: 46, b: 44 },
      yaxis: { ...base().yaxis, range: [0, 114], title: small("generation tok/s (median of 2)", "generation tok/s") } }));
  }

  function concurrency(d) {
    const groups = d.concurrency.groups;
    const x = groups.map((g) => `${g.clients} client${g.clients > 1 ? "s" : ""}`);
    const xShort = groups.map((g) => `${g.clients}`);
    const wallText = (i) => groups.map((g) => g.trial_wall[i].toFixed(1));
    const traces = [
      { type: "bar", x, y: groups.map((g) => g.trial_wall[0]), name: "wall, trial 1", marker: { color: LIGHT },
        text: wallText(0), textposition: "outside", cliponaxis: false, textfont: { ...FONT, size: fs() - 1, color: MUTED },
        customdata: groups.map((g) => g.wall_median),
        hovertemplate: "%{x}<br>trial 1: %{y:.1f} s for the group (median %{customdata:.2f} s)<extra></extra>" },
      { type: "bar", x, y: groups.map((g) => g.trial_wall[1]), name: "wall, trial 2", marker: { color: ACCENT },
        text: wallText(1), textposition: "outside", cliponaxis: false, textfont: { ...FONT, size: fs() - 1, color: MUTED },
        customdata: groups.map((g) => g.wall_median),
        hovertemplate: "%{x}<br>trial 2: %{y:.1f} s for the group (median %{customdata:.2f} s)<extra></extra>" },
      { type: "scatter", mode: "markers", x: x.concat(x), y: groups.flatMap((g) => g.trial_agg), xaxis: "x2", yaxis: "y2", showlegend: false,
        marker: { color: MID, size: 6 },
        customdata: Array.from({ length: 6 }, (_, i) => (i < 3 ? "trial 1" : "trial 2")),
        hovertemplate: "%{x}<br>%{customdata}: aggregate %{y:.1f} tok/s<extra></extra>" },
      { type: "scatter", mode: "lines+markers+text", x, y: groups.map((g) => g.agg_median), xaxis: "x2", yaxis: "y2",
        name: "agg. tok/s, median", line: { color: ACCENT, width: 2 }, marker: { color: ACCENT, size: 8 },
        text: groups.map((g) => g.agg_median.toFixed(2)), textposition: "top center", textfont: { ...FONT, size: fs() - 1, color: MUTED },
        hovertemplate: "%{x}<br>median aggregate %{y:.2f} tok/s<extra></extra>" },
    ];
    draw("chart-concurrency", traces, base({ barmode: "group", bargap: 0.32, bargroupgap: 0.08, margin: { l: 8, r: 14, t: 46, b: 46 },
      yaxis: { ...base().yaxis, domain: [0.6, 1], range: [0, 108], title: small("wall time, whole group (s)", "wall time (s)") },
      xaxis: { ...base().xaxis, anchor: "y" },
      yaxis2: { ...base().yaxis, domain: [0, 0.38], range: [0, 17.5], title: small("aggregate gen tok/s", "agg. tok/s") },
      xaxis2: { ...base().xaxis, anchor: "y2", matches: "x", showticklabels: false, title: small("concurrent clients", "clients"), tickvals: x, ticktext: xShort } }));
  }

  function memory(d) {
    const rows = d.memory;
    const y = rows.map((r) => (narrow() ? r.short : r.label));
    draw("chart-memory", [{
      type: "bar", orientation: "h", y, x: rows.map((r) => r.rss_gib),
      marker: { color: rows.map((r) => (r.key === "default" ? ACCENT : LIGHT)) },
      text: rows.map((r) => `${r.rss_gib.toFixed(1)} GiB`), textposition: "outside", cliponaxis: false,
      textfont: { ...FONT, size: fs() - 1, color: MUTED },
      customdata: rows.map((r) => [r.range[0], r.range[1], r.note]),
      hovertemplate: "%{y}<br>%{x:.1f} GiB idle RSS (range %{customdata[0]:.1f} to %{customdata[1]:.1f})<br>%{customdata[2]}<extra></extra>",
    }], base({ showlegend: false, margin: { l: 8, r: 64, t: 12, b: 44 },
      xaxis: { ...base().xaxis, range: [0, 82], title: small("idle process RSS (GiB)", "idle RSS (GiB)") },
      yaxis: { ...base().yaxis, autorange: "reversed", gridcolor: "#fff", tickfont: { ...FONT, size: fs(), color: INK } } }));
  }

  function reasoning(d) {
    const efforts = ["off", "low", "high", "xhigh"];
    const prompts = [["code", "Code prompt", ACCENT], ["logic", "Logic prompt", MID]];
    const traces = prompts.map(([key, name, color]) => {
      const cells = efforts.map((e) => d.reasoning.find((r) => r.prompt === key && r.effort === e));
      return {
        type: "bar", name, x: efforts, y: cells.map((c) => c.completion_tokens), marker: { color },
        text: cells.map((c) => `${c.completion_tokens.toLocaleString("en-US")}${c.truncated ? "*" : ""}`),
        textposition: "outside", cliponaxis: false, textfont: { ...FONT, size: fs() - 1, color: MUTED },
        customdata: cells.map((c) => [c.wall_s, c.gen_tps, c.truncated ? "hit the 2,048-token cap" : "stopped normally"]),
        hovertemplate: `%{x}, ${name.toLowerCase()}<br>%{y:,} completion tokens<br>wall %{customdata[0]:.1f} s at %{customdata[1]:.1f} tok/s<br>%{customdata[2]}<extra></extra>`,
      };
    });
    draw("chart-reasoning", traces, base({ barmode: "group", bargap: 0.3, bargroupgap: 0.08, margin: { l: 8, r: 12, t: 46, b: 48 },
      yaxis: { ...base().yaxis, range: [0, 2480], title: small("completion tokens", "tokens") },
      xaxis: { ...base().xaxis, title: small("reasoning effort", "effort"), tickfont: { ...FONT, size: fs(), color: INK } } }));
  }

  async function main() {
    try {
      const d = await (await fetch("data/results.json")).json();
      const renders = [faSweep, mtp, concurrency, memory, reasoning].map((f) => f(d)).filter((r) => typeof r === "function");
      renders.forEach((r) => r());
      let wasNarrow = narrow();
      window.addEventListener("resize", () => {
        if (narrow() !== wasNarrow) { wasNarrow = narrow(); renders.forEach((r) => r()); }
      });
    } catch (err) {
      document.querySelectorAll(".plot").forEach((el) => {
        const p = document.createElement("p");
        const a = document.createElement("a");
        p.className = "plot-error";
        a.href = "data/results.json";
        a.textContent = "results.json";
        p.append("This chart could not load. The numbers are in ", a, ".");
        el.replaceChildren(p);
      });
      console.error(err);
    }
  }

  if (window.Plotly) main();
  else window.addEventListener("load", main);
})();
