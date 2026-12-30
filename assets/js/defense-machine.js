/* Defense Machine: interactive PCB on the home page. No dependencies, no globals. */
(function () {
  "use strict";

  var root = document.querySelector("[data-dm]");
  if (!root) return;

  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var SFX_KEY = "s1b_sfx";
  var ROUTES = 4;
  var STEP_MS = 650;

  function reduced() { return !!(motionQuery && motionQuery.matches); }

  /* Route data lives in a <template> rendered by Jekyll, so links stay in the markup. */
  var routes = [];
  var tpl = root.querySelector("[data-dm-routes]");
  if (tpl && tpl.content) {
    tpl.content.querySelectorAll("[data-route]").forEach(function (el) {
      routes[Number(el.getAttribute("data-route"))] = {
        bus: el.getAttribute("data-bus"),
        stage: el.getAttribute("data-stage"),
        href: el.getAttribute("data-href"),
        cta: el.getAttribute("data-cta"),
        tags: (el.getAttribute("data-tags") || "").split("|").filter(Boolean),
        desc: el.textContent.trim()
      };
    });
  }
  if (routes.filter(Boolean).length !== ROUTES) return;

  var busButtons = Array.prototype.slice.call(root.querySelectorAll("[data-dm-bus]"));
  var stageButtons = Array.prototype.slice.call(root.querySelectorAll("[data-dm-stage]"));
  var core = root.querySelector("[data-dm-core]");
  var runButton = root.querySelector("[data-dm-run]");
  var statusText = root.querySelector("[data-dm-status-text]");
  var coreMode = root.querySelector("[data-dm-core-mode]");
  var outBus = root.querySelector("[data-dm-route-bus]");
  var outStage = root.querySelector("[data-dm-route-stage]");
  var outDesc = root.querySelector("[data-dm-desc]");
  var outTags = root.querySelector("[data-dm-tags]");
  var outCta = root.querySelector("[data-dm-cta]");

  var selected = 0;
  var sweepTimers = [];
  var sweeping = false;

  function pad(n) { return (n < 9 ? "0" : "") + (n + 1); }

  /* ---------- Optional micro sound, only when the shared s1b_sfx toggle is on ---------- */
  var audioCtx = null;
  function blip(step, strong) {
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
      var freq = 620 + step * 110;
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (strong ? 1.8 : 1.35), now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(strong ? 0.03 : 0.02, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      osc.onended = function () { osc.disconnect(); gain.disconnect(); };
    } catch (e) {}
  }

  /* ---------- Rendering ---------- */
  function mark(selector, attr, active) {
    root.querySelectorAll(selector).forEach(function (el) {
      el.classList.toggle("is-active", Number(el.getAttribute(attr)) === active);
    });
  }

  /* Highlights the route on the board without touching the telemetry text. */
  function paintBoard(route) {
    root.setAttribute("data-dm-route", String(route));
    mark("[data-dm-trace]", "data-dm-trace", route);
    mark("[data-dm-flow]", "data-dm-flow", route);
    mark("[data-dm-via]", "data-dm-via", route);
    mark("[data-dm-pad-in]", "data-dm-pad-in", route);
    mark("[data-dm-pad-out]", "data-dm-pad-out", route);
    mark("[data-dm-pin-in]", "data-dm-pin-in", route);
    mark("[data-dm-pin-out]", "data-dm-pin-out", route);
    mark("[data-dm-core-led]", "data-dm-core-led", route);
    busButtons.forEach(function (b) {
      var on = Number(b.getAttribute("data-dm-bus")) === route;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    stageButtons.forEach(function (b) {
      var on = Number(b.getAttribute("data-dm-stage")) === route;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (coreMode) coreMode.textContent = "MODE " + pad(route) + " · " + routes[route].stage;
  }

  function paintTelemetry(route) {
    var r = routes[route];
    if (outBus) outBus.textContent = r.bus;
    if (outStage) outStage.textContent = r.stage;
    if (outDesc) outDesc.textContent = r.desc;
    if (outCta) {
      outCta.setAttribute("href", r.href);
      outCta.textContent = r.cta + " ";
      var arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      outCta.appendChild(arrow);
    }
    if (outTags) {
      outTags.textContent = "";
      r.tags.forEach(function (t) {
        var li = document.createElement("li");
        li.textContent = t;
        outTags.appendChild(li);
      });
    }
  }

  function setStatus(text, state) {
    if (statusText) statusText.textContent = text;
    root.setAttribute("data-dm-state", state);
  }

  function select(route, source) {
    stopSweep(false);
    selected = route;
    paintBoard(route);
    paintTelemetry(route);
    setStatus((source === "core" ? "CORE CYCLE · ROUTE " : "ROUTE LOCKED · ") + pad(route), "locked");
    blip(route, false);
  }

  /* ---------- Diagnostic sweep ---------- */
  function clearTimers() {
    sweepTimers.forEach(function (t) { window.clearTimeout(t); });
    sweepTimers = [];
  }

  function stopSweep(restore) {
    if (!sweeping) return;
    clearTimers();
    sweeping = false;
    root.classList.remove("is-sweeping");
    if (runButton) runButton.removeAttribute("aria-busy");
    if (restore) {
      paintBoard(selected);
      paintTelemetry(selected);
    }
  }

  function runSweep() {
    stopSweep(true);
    var landing = selected;
    if (reduced()) {
      /* No rapid stepping: replay one short highlight on the selected route. */
      paintBoard(landing);
      paintTelemetry(landing);
      setStatus("SWEEP COMPLETE · ROUTE " + pad(landing), "done");
      root.classList.remove("is-swept");
      void root.offsetWidth;
      root.classList.add("is-swept");
      blip(landing, true);
      return;
    }
    sweeping = true;
    root.classList.add("is-sweeping");
    if (runButton) runButton.setAttribute("aria-busy", "true");
    for (var i = 0; i < ROUTES; i++) {
      (function (step) {
        sweepTimers.push(window.setTimeout(function () {
          paintBoard(step);
          paintTelemetry(step);
          setStatus("SWEEPING · ROUTE " + pad(step), "sweeping");
          blip(step, false);
        }, step * STEP_MS));
      })(i);
    }
    sweepTimers.push(window.setTimeout(function () {
      sweeping = false;
      root.classList.remove("is-sweeping");
      if (runButton) runButton.removeAttribute("aria-busy");
      paintBoard(landing);
      paintTelemetry(landing);
      setStatus("SWEEP COMPLETE · ROUTE " + pad(landing), "done");
      blip(landing, true);
      sweepTimers = [];
    }, ROUTES * STEP_MS + 150));
  }

  /* ---------- Wiring ---------- */
  busButtons.forEach(function (b) {
    b.addEventListener("click", function () { select(Number(b.getAttribute("data-dm-bus")), "bus"); });
  });
  stageButtons.forEach(function (b) {
    b.addEventListener("click", function () { select(Number(b.getAttribute("data-dm-stage")), "stage"); });
  });
  if (core) {
    var cycle = function () { select((selected + 1) % ROUTES, "core"); };
    core.addEventListener("click", cycle);
    core.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        cycle();
      }
    });
  }
  if (runButton) runButton.addEventListener("click", runSweep);

  if (motionQuery) {
    var onMotionChange = function () { if (reduced()) stopSweep(true); };
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
  }

  root.classList.add("is-ready");
  paintBoard(selected);
  paintTelemetry(selected);
  setStatus("STANDBY · ROUTE " + pad(selected), "standby");
})();
