/* Ecosystem Radar: category filters, node selection and the live inspector. */
(function () {
  "use strict";

  var root = document.querySelector("[data-eco]");
  if (!root) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var SFX_KEY = "s1b_sfx";
  var CAT_NAMES = { all: "All", tooling: "Tooling", labs: "Defensive Labs", research: "Research", dotfiles: "Dotfiles" };

  var svg = root.querySelector("[data-eco-svg]");
  var nodes = Array.prototype.slice.call(root.querySelectorAll("[data-eco-node]"));
  var filters = Array.prototype.slice.call(root.querySelectorAll("[data-eco-cat]")).filter(function (el) {
    return el.classList.contains("eco-filter");
  });
  var picks = Array.prototype.slice.call(root.querySelectorAll("[data-eco-pick]"));
  var links = root.querySelector("[data-eco-links]");
  var vector = root.querySelector("[data-eco-vector]");
  var countN = root.querySelector("[data-eco-count-n]");
  var nextBtn = root.querySelector("[data-eco-next]");

  var out = {
    index: root.querySelector("[data-eco-index]"),
    sector: root.querySelector("[data-eco-sector]"),
    ring: root.querySelector("[data-eco-ring]"),
    badge: root.querySelector("[data-eco-badge]"),
    title: root.querySelector("[data-eco-title]"),
    summary: root.querySelector("[data-eco-summary]"),
    tags: root.querySelector("[data-eco-tags]"),
    cta: root.querySelector("[data-eco-cta]")
  };

  var selected = nodes[0];
  var filter = "all";

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function visible() {
    return nodes.filter(function (n) { return filter === "all" || n.getAttribute("data-cat") === filter; });
  }

  /* ---------- Optional micro sound, only when the shared s1b_sfx toggle is on ---------- */
  var audioCtx = null;
  function blip(step) {
    var on = false;
    try { on = localStorage.getItem(SFX_KEY) === "on"; } catch (e) {}
    if (!on) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var freq = 540 + (step % 8) * 70;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.07);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.025, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      osc.onended = function () { osc.disconnect(); gain.disconnect(); };
    } catch (e) {}
  }

  function center(node) {
    var dot = node.querySelector(".eco-node-dot");
    return { x: parseFloat(dot.getAttribute("cx")), y: parseFloat(dot.getAttribute("cy")) };
  }

  function drawVector(node) {
    if (!vector) return;
    var c = center(node);
    vector.setAttribute("x2", c.x.toFixed(1));
    vector.setAttribute("y2", c.y.toFixed(1));
  }

  function drawLinks() {
    if (!links) return;
    while (links.firstChild) links.removeChild(links.firstChild);
    if (filter === "all") return;
    var group = visible().slice().sort(function (a, b) {
      return parseFloat(a.getAttribute("data-angle")) - parseFloat(b.getAttribute("data-angle"));
    });
    for (var i = 0; i < group.length; i++) {
      var a = center(group[i]);
      var b = center(group[(i + 1) % group.length]);
      var line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", a.x.toFixed(1));
      line.setAttribute("y1", a.y.toFixed(1));
      line.setAttribute("x2", b.x.toFixed(1));
      line.setAttribute("y2", b.y.toFixed(1));
      line.setAttribute("data-cat", filter);
      links.appendChild(line);
      var spoke = document.createElementNS(SVG_NS, "line");
      spoke.setAttribute("x1", "260");
      spoke.setAttribute("y1", "260");
      spoke.setAttribute("x2", a.x.toFixed(1));
      spoke.setAttribute("y2", a.y.toFixed(1));
      spoke.setAttribute("data-cat", filter);
      spoke.setAttribute("opacity", "0.35");
      links.appendChild(spoke);
    }
  }

  function renderInspector(node) {
    var list = visible();
    var pos = list.indexOf(node);
    if (pos < 0) pos = nodes.indexOf(node);
    var total = list.length || nodes.length;
    out.index.textContent = pad(pos + 1) + " / " + pad(total);
    out.sector.textContent = node.getAttribute("data-sector");
    out.ring.textContent = node.getAttribute("data-ring") + " RING";
    var cat = node.getAttribute("data-cat");
    out.badge.textContent = CAT_NAMES[cat] || cat;
    out.badge.setAttribute("data-cat", cat);
    out.title.textContent = node.getAttribute("data-title");
    out.summary.textContent = node.getAttribute("data-summary");
    while (out.tags.firstChild) out.tags.removeChild(out.tags.firstChild);
    (node.getAttribute("data-tags") || "").split("|").forEach(function (t) {
      if (!t) return;
      var li = document.createElement("li");
      li.textContent = t;
      out.tags.appendChild(li);
    });
    out.cta.setAttribute("href", node.getAttribute("data-url"));
    var label = node.getAttribute("data-cta") || "Open project";
    out.cta.firstChild.nodeValue = label + " ";
  }

  function select(node, sound) {
    if (!node || node.classList.contains("is-dim")) return;
    selected = node;
    nodes.forEach(function (n) {
      var on = n === node;
      n.classList.toggle("is-selected", on);
      n.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var id = node.getAttribute("data-eco-node");
    picks.forEach(function (p) {
      if (p.getAttribute("data-eco-pick") === id) p.setAttribute("aria-current", "true");
      else p.removeAttribute("aria-current");
    });
    drawVector(node);
    renderInspector(node);
    if (sound) blip(nodes.indexOf(node));
  }

  function applyFilter(cat, sound) {
    filter = CAT_NAMES[cat] ? cat : "all";
    root.setAttribute("data-eco-filter", filter);
    filters.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-eco-cat") === filter ? "true" : "false");
    });
    nodes.forEach(function (n) {
      var show = filter === "all" || n.getAttribute("data-cat") === filter;
      n.classList.toggle("is-dim", !show);
      if (show) n.setAttribute("tabindex", "0");
      else { n.setAttribute("tabindex", "-1"); n.setAttribute("aria-hidden", "true"); }
      if (show) n.removeAttribute("aria-hidden");
    });
    picks.forEach(function (p) {
      var show = filter === "all" || p.getAttribute("data-cat") === filter;
      p.classList.toggle("is-dim", !show);
      p.parentNode.hidden = !show;
    });
    var list = visible();
    if (countN) countN.textContent = String(list.length);
    drawLinks();
    if (list.indexOf(selected) < 0 && list.length) select(list[0], false);
    else select(selected, false);
    if (sound) blip(list.length);
  }

  function cycle(dir, focus) {
    var list = visible();
    if (!list.length) return;
    var i = list.indexOf(selected);
    var next = list[(i + dir + list.length) % list.length];
    select(next, true);
    if (focus) next.focus();
  }

  nodes.forEach(function (node) {
    node.addEventListener("click", function () { select(node, true); });
    node.addEventListener("mouseenter", function () {
      if (node.classList.contains("is-dim")) return;
      drawVector(node);
      renderInspector(node);
    });
    node.addEventListener("mouseleave", function () {
      drawVector(selected);
      renderInspector(selected);
    });
    node.addEventListener("focus", function () { select(node, false); });
    node.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "Enter" || k === " " || k === "Spacebar") {
        e.preventDefault();
        select(node, true);
      } else if (k === "ArrowRight" || k === "ArrowDown") {
        e.preventDefault();
        cycle(1, true);
      } else if (k === "ArrowLeft" || k === "ArrowUp") {
        e.preventDefault();
        cycle(-1, true);
      }
    });
  });

  filters.forEach(function (b) {
    b.addEventListener("click", function () { applyFilter(b.getAttribute("data-eco-cat"), true); });
  });

  picks.forEach(function (p) {
    p.addEventListener("click", function () {
      var id = p.getAttribute("data-eco-pick");
      var node = nodes.filter(function (n) { return n.getAttribute("data-eco-node") === id; })[0];
      select(node, true);
    });
  });

  if (nextBtn) nextBtn.addEventListener("click", function () { cycle(1, false); });

  applyFilter("all", false);
  select(nodes[0], false);
})();
