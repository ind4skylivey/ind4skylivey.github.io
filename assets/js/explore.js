/* Explore-by-intent filter and optional UI sound. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SFX_KEY = "s1b_sfx";
  var portraitSilent = false;

  /* ---------- Optional micro sound (off by default) ---------- */
  var audioCtx = null;

  function sfxEnabled() {
    try { return localStorage.getItem(SFX_KEY) === "on"; } catch (e) { return false; }
  }

  function tick(kind) {
    if (!sfxEnabled()) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      var freq = kind === "card" ? 1320 : 880;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.05);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  function makeSfxButton(extraClass) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-kbd nav-sfx " + extraClass;
    var icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "♪";
    btn.appendChild(icon);
    function sync() {
      var on = sfxEnabled();
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-label", on ? "Turn interface sounds off" : "Turn interface sounds on");
      btn.title = on ? "Sound: on" : "Sound: off";
      btn.classList.toggle("is-muted", !on);
    }
    btn.addEventListener("click", function () {
      var next = !sfxEnabled();
      try { localStorage.setItem(SFX_KEY, next ? "on" : "off"); } catch (e) {}
      document.querySelectorAll(".nav-sfx").forEach(function (b) {
        b.setAttribute("aria-pressed", next ? "true" : "false");
        b.setAttribute("aria-label", next ? "Turn interface sounds off" : "Turn interface sounds on");
        b.title = next ? "Sound: on" : "Sound: off";
        b.classList.toggle("is-muted", !next);
      });
      if (next) tick("pill");
    });
    sync();
    return btn;
  }

  function initSfxToggle() {
    if (!document.querySelector(".site-header")) return;
    var nav = document.getElementById("site-nav");
    if (nav && !nav.querySelector(".hud-sfx-desktop")) {
      var theme = nav.querySelector(".hud-theme-desktop");
      var btn = makeSfxButton("hud-sfx-desktop");
      if (theme) nav.insertBefore(btn, theme);
      else nav.appendChild(btn);
    }
    var toggle = document.querySelector(".nav-toggle");
    if (toggle && toggle.parentNode && !toggle.parentNode.querySelector(".hud-sfx-mobile")) {
      var mobileTheme = toggle.parentNode.querySelector(".hud-theme-mobile");
      var mbtn = makeSfxButton("hud-sfx-mobile");
      toggle.parentNode.insertBefore(mbtn, mobileTheme || toggle);
    }
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest && e.target.closest(".intent-btn, .ships-link, .case h3 a, .intent-link, .grid > .card h2 a, .grid > .card h3 a");
      if (!t || portraitSilent) return;
      tick(t.classList.contains("intent-btn") ? "pill" : "card");
    });
  }

  /* ---------- Intent selector ---------- */
  function initIntent() {
    var root = document.querySelector("[data-intent-root]");
    if (!root) return;
    var buttons = Array.prototype.slice.call(root.querySelectorAll(".intent-btn"));
    var results = root.querySelector("[data-intent-results]");
    var status = root.querySelector("[data-intent-status]");
    var items = Array.prototype.slice.call(root.querySelectorAll(".intent-item"));
    var cases = Array.prototype.slice.call(document.querySelectorAll(".cases .case[data-slug]"));

    function intentsOf(el) {
      return (el.getAttribute("data-intents") || "").split(/\s+/).filter(Boolean);
    }

    var counts = { all: items.length };
    items.forEach(function (item) {
      intentsOf(item).forEach(function (k) { counts[k] = (counts[k] || 0) + 1; });
    });
    root.querySelectorAll("[data-intent-count]").forEach(function (el) {
      var n = counts[el.getAttribute("data-intent-count")] || 0;
      el.textContent = String(n);
    });

    var bySlug = {};
    items.forEach(function (item) {
      var a = item.querySelector("a");
      if (a) bySlug[a.getAttribute("href")] = intentsOf(item);
    });

    function apply(intent) {
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-intent") === intent ? "true" : "false");
      });
      if (intent === "all") {
        results.hidden = true;
        cases.forEach(function (c) { c.classList.remove("is-dimmed"); });
        if (status) status.textContent = "";
        return;
      }
      var shown = 0;
      items.forEach(function (item) {
        var match = intentsOf(item).indexOf(intent) !== -1;
        item.hidden = !match;
        if (match) shown++;
      });
      results.hidden = false;
      if (!reduceMotion) {
        results.classList.remove("is-switching");
        void results.offsetWidth;
        results.classList.add("is-switching");
      }
      cases.forEach(function (c) {
        var a = c.querySelector("h3 a");
        var list = a ? bySlug[a.getAttribute("href")] : null;
        var match = list && list.indexOf(intent) !== -1;
        c.classList.toggle("is-dimmed", !match);
      });
      if (status) {
        var label = buttons.filter(function (b) { return b.getAttribute("data-intent") === intent; })[0];
        var name = label ? label.childNodes[0].textContent.trim() : intent;
        status.textContent = shown + (shown === 1 ? " match" : " matches") + " for " + name + ".";
      }
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-intent")); });
    });
    apply("all");
  }

  /* ---------- Interactive hero portrait ---------- */
  function initPortrait() {
    var card = document.querySelector("[data-portrait]");
    if (!card) return;
    var toast = card.querySelector("[data-portrait-toast]");
    var message = card.querySelector("[data-portrait-message]");
    var action = card.querySelector("[data-portrait-action]");
    var close = card.querySelector("[data-portrait-close]");
    if (!toast || !message || !action || !close || !window.matchMedia) return;

    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    var active = "";
    var activeButton = null;
    var effectTimer = 0;
    var frame = 0;
    var pointer = null;

    function tiltEnabled() {
      return fineQuery.matches && !motionQuery.matches;
    }

    function playSound(kind) {
      if (!sfxEnabled()) return;
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === "suspended") audioCtx.resume();
        var now = audioCtx.currentTime;
        var notes = kind === "lock"
          ? [
              { delay: 0, from: 440, to: 440, duration: 0.11, type: "sine" },
              { delay: 0.09, from: 659.25, to: 659.25, duration: 0.24, type: "sine" },
              { delay: 0.09, from: 880, to: 880, duration: 0.2, type: "triangle" }
            ]
          : [
              { delay: 0, from: 1560, to: 620, duration: 0.16, type: "sine" },
              { delay: 0.13, from: 780, to: 1320, duration: 0.18, type: "triangle" }
            ];
        notes.forEach(function (n) {
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          var start = now + n.delay;
          osc.type = n.type;
          osc.frequency.setValueAtTime(n.from, start);
          osc.frequency.exponentialRampToValueAtTime(n.to, start + n.duration);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.028, start + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + n.duration);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(start);
          osc.stop(start + n.duration + 0.01);
          osc.onended = function () { osc.disconnect(); gain.disconnect(); };
        });
      } catch (e) {}
    }

    function clearEffect() {
      window.clearTimeout(effectTimer);
      card.removeAttribute("data-effect");
    }

    function clamp(n) { return Math.max(0, Math.min(1, n)); }

    function resetTilt() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
      card.classList.remove("is-tilting");
      card.style.transform = "";
    }

    function renderTilt() {
      frame = 0;
      if (!pointer || !tiltEnabled()) return;
      var x = pointer.x;
      var y = pointer.y;
      var rotateX = (0.5 - y) * 10;
      var rotateY = (x - 0.5) * 10;
      card.classList.add("is-tilting");
      card.style.transform = "perspective(800px) rotateX(" + rotateX.toFixed(2) + "deg) rotateY(" + rotateY.toFixed(2) + "deg)";
      card.style.setProperty("--portrait-x", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--portrait-y", (y * 100).toFixed(1) + "%");
    }

    card.addEventListener("pointermove", function (e) {
      if (!tiltEnabled() || (e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
      var r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointer = {
        x: clamp((e.clientX - r.left) / r.width),
        y: clamp((e.clientY - r.top) / r.height)
      };
      if (!frame) frame = window.requestAnimationFrame(renderTilt);
    }, { passive: true });
    card.addEventListener("pointerleave", resetTilt);
    card.addEventListener("pointercancel", resetTilt);
    window.addEventListener("blur", resetTilt);

    function syncMotion() {
      resetTilt();
      if (motionQuery.matches) clearEffect();
    }
    [motionQuery, fineQuery].forEach(function (q) {
      if (q.addEventListener) q.addEventListener("change", syncMotion);
      else if (q.addListener) q.addListener(syncMotion);
    });

    function dismiss(returnFocus) {
      toast.hidden = true;
      message.textContent = "";
      card.removeAttribute("data-active");
      if (returnFocus && activeButton) activeButton.focus({ preventScroll: true });
      active = "";
    }

    function activate(kind, button) {
      active = kind;
      activeButton = button;
      clearEffect();
      card.setAttribute("data-active", kind);
      if (!motionQuery.matches) {
        void card.offsetWidth;
        card.setAttribute("data-effect", kind);
        effectTimer = window.setTimeout(clearEffect, 1300);
      }
      playSound(kind);

      portraitSilent = true;
      try {
        var target = kind === "lock"
          ? document.querySelector('[data-intent="labs"]')
          : document.querySelector("#live-wiretap [data-wt-burst]");
        if (target) target.click();
      } finally {
        portraitSilent = false;
      }

      message.textContent = kind === "lock"
        ? "SIGNAL LOCKED · DEFENSIVE LABS"
        : "BUG TRACED · WIRETAP BURST";
      action.textContent = kind === "lock" ? "Jump to Labs →" : "Run trace in dock →";
      toast.hidden = false;
    }

    function scrollToSection(el) {
      if (!el) return;
      if (!el.hasAttribute("tabindex")) {
        el.setAttribute("tabindex", "-1");
        el.addEventListener("blur", function () { el.removeAttribute("tabindex"); }, { once: true });
      }
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: motionQuery.matches ? "auto" : "smooth", block: "start" });
    }

    function runTrace() {
      var dock = document.getElementById("hud-dock");
      var toggles = Array.prototype.slice.call(document.querySelectorAll(".nav-term"));
      var toggle = toggles.filter(function (b) { return b.getClientRects().length > 0; })[0] || toggles[0];
      if (toggle && (!dock || !dock.classList.contains("is-open"))) toggle.click();
      dock = document.getElementById("hud-dock");
      var input = dock && dock.querySelector("#hud-dock-input");
      if (dock && dock.classList.contains("is-open") && input && window.KeyboardEvent) {
        input.value = "trace";
        input.dispatchEvent(new window.KeyboardEvent("keydown", {
          key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
        }));
        input.focus({ preventScroll: true });
        return;
      }
      scrollToSection(document.getElementById("live-wiretap"));
    }

    card.querySelectorAll("[data-hotspot]").forEach(function (button) {
      button.addEventListener("click", function () {
        activate(button.getAttribute("data-hotspot"), button);
      });
    });
    action.addEventListener("click", function () {
      if (active === "lock") scrollToSection(document.getElementById("explore"));
      else if (active === "bug") runTrace();
    });
    close.addEventListener("click", function () { dismiss(true); });
    card.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || toast.hidden) return;
      if (document.querySelector("#hud-dock.is-open, #cmd-palette-overlay.visible")) return;
      dismiss(true);
    });
    card.classList.add("is-interactive");
  }

  function boot() {
    initSfxToggle();
    initIntent();
    initPortrait();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
