/* Optional binary rain contained within the site header and footer. No dependencies. */
(function () {
  "use strict";

  /* Shared binary rain renderer used by the header and footer. */
  function createRain(container, canvas, motion, trackVisibility) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    var enabled = false;
    var visible = !trackVisibility || !window.IntersectionObserver;
    var frame = 0;
    var lastTime = 0;
    var width = 0;
    var height = 0;
    var dpr = 1;
    var columns = [];
    var colors = [];
    var font = "";
    var headFont = "";
    var headColors = [];
    var clearTimer = 0;
    var LINE = 12;

    function bit() { return Math.random() < 0.5 ? "0" : "1"; }

    function makeColumn(x) {
      var length = 4 + Math.floor(Math.random() * 4);
      var bits = [];
      for (var i = 0; i < length; i++) bits.push(bit());
      var span = height + length * LINE + 12;
      return {
        x: x,
        y: Math.random() * span,
        speed: 16 + Math.random() * 22,
        length: length,
        bits: bits,
        span: span,
        color: columns.length % 3,
        depth: [1, 0.62, 0.84][columns.length % 4 === 3 ? 1 : columns.length % 3],
        change: 0.4 + Math.random() * 1.2
      };
    }

    function readTheme() {
      var style = getComputedStyle(document.documentElement);
      var light = document.documentElement.getAttribute("data-theme") === "light";
      colors = [
        style.getPropertyValue("--cyan-rgb").trim() || (light ? "0, 148, 122" : "0, 242, 195"),
        style.getPropertyValue("--purple-rgb").trim() || (light ? "124, 58, 237" : "168, 85, 247"),
        style.getPropertyValue("--magenta-rgb").trim() || (light ? "186, 28, 206" : "217, 70, 239")
      ];
      var family = style.getPropertyValue("--font-mono").trim() || '"JetBrains Mono", monospace';
      font = "500 10px " + family;
      headFont = "700 11px " + family;
      headColors = light ? ["#005f50", "#5b21b6", "#86198f"] : ["#b5fff0", "#ead5ff", "#fbc9ff"];
    }

    function clear() {
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function canDraw() {
      return enabled && !document.hidden && (visible || reduced());
    }

    function draw() {
      if (!canDraw() || !width || !height) return;
      clear();
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (var i = 0; i < columns.length; i++) {
        var col = columns[i];
        for (var j = 0; j < col.length; j++) {
          var y = col.y - j * LINE;
          if (y < -LINE || y > height + LINE) continue;
          var edge = Math.min(1, Math.max(0, y / 10), Math.max(0, (height - y) / 10));
          var depth = col.depth || 1;
          var remaining = 1 - j / col.length;
          var fade = 0.25 + 0.75 * edge;
          if (j === 0) {
            ctx.font = headFont;
            ctx.fillStyle = headColors[col.color];
            ctx.globalAlpha = (0.65 + 0.35 * depth) * fade;
            ctx.shadowColor = "rgb(" + colors[col.color] + ")";
            ctx.shadowBlur = 7 * depth;
          } else {
            ctx.font = font;
            ctx.fillStyle = "rgba(" + colors[col.color] + "," + (Math.pow(remaining, 1.5) * 0.68 * depth * fade).toFixed(3) + ")";
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
          }
          ctx.fillText(col.bits[j], col.x, y);
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
    }

    function resize() {
      if (trackVisibility && !visible && !reduced()) return;
      var w = container.clientWidth;
      var h = container.clientHeight;
      var nextDpr = window.devicePixelRatio || 1;
      if (w === width && h === height && nextDpr === dpr && canvas.width === Math.round(w * dpr) && canvas.height === Math.round(h * dpr)) return;
      var sameWidth = w === width && h === height;
      width = w;
      height = h;
      dpr = nextDpr;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      if (!sameWidth || !columns.length) {
        columns = [];
        var gap = w < 760 ? 18 : 24;
        for (var x = gap / 2; x < w; x += gap) columns.push(makeColumn(x + (Math.random() - 0.5) * 5));
      }
      draw();
    }

    function stop() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      if (trackVisibility) container.classList.remove("ftr-in-view");
    }

    function reduced() { return !!(motion && motion.matches); }

    function tick(now) {
      frame = 0;
      if (!enabled || !visible || document.hidden || reduced()) return;
      if (!lastTime) {
        lastTime = now;
      } else if (now - lastTime >= 1000 / 30) {
        var dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        for (var i = 0; i < columns.length; i++) {
          var col = columns[i];
          col.y += col.speed * dt;
          if (col.y >= col.span) col.y -= col.span;
          col.change -= dt;
          if (col.change <= 0) {
            col.bits[Math.floor(Math.random() * col.bits.length)] = bit();
            col.change = 0.5 + Math.random() * 1.3;
          }
        }
        draw();
      }
      frame = window.requestAnimationFrame(tick);
    }
    function sync(next) {
      enabled = next;
      stop();
      if (trackVisibility) container.classList.toggle("ftr-in-view", next && visible && !document.hidden);
      if (clearTimer) {
        window.clearTimeout(clearTimer);
        clearTimer = 0;
      }
      canvas.classList.toggle("is-active", enabled);
      if (!enabled) {
        if (reduced() || getComputedStyle(canvas).opacity === "0") clear();
        else clearTimer = window.setTimeout(function () {
          clearTimer = 0;
          if (!enabled) clear();
        }, 260);
        return;
      }
      if (!canDraw()) return;
      readTheme();
      resize();
      draw();
      if (visible && !document.hidden && !reduced()) frame = window.requestAnimationFrame(tick);
    }

    function refreshTheme() {
      if (!canDraw()) return;
      readTheme();
      draw();
    }

    function onResize() {
      if (canDraw()) resize();
    }

    canvas.addEventListener("transitionend", function (e) {
      if (e.target === canvas && e.propertyName === "opacity" && !enabled) clear();
    });

    if (trackVisibility && window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        var next = entries[entries.length - 1].isIntersecting;
        if (next === visible) return;
        visible = next;
        if (enabled) sync(true);
      }).observe(container);
    }

    if (window.ResizeObserver) new ResizeObserver(onResize).observe(container);

    return {
      sync: sync,
      stop: stop,
      refreshTheme: refreshTheme,
      onResize: onResize
    };
  }

  function init() {
    var header = document.getElementById("site-header");
    var canvas = document.getElementById("hdr-binary-canvas");
    var toggle = document.getElementById("hdr-binary-toggle");
    if (!header || !canvas || !toggle) return;

    var KEY = "s1b_binary_hdr";
    var motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var enabled = false;
    var dprQuery = null;
    var headerRain = createRain(header, canvas, motion, false);
    if (!headerRain) return;
    var rains = [headerRain];
    var footerCanvas = document.getElementById("ftr-binary-canvas");
    var footer = footerCanvas && footerCanvas.closest(".site-footer");
    if (footer) {
      var footerRain = createRain(footer, footerCanvas, motion, true);
      if (footerRain) rains.push(footerRain);
    }

    var desktopSfx = header.querySelector(".hud-sfx-desktop");
    if (desktopSfx) desktopSfx.insertAdjacentElement("afterend", toggle);

    var mobile = toggle.cloneNode(true);
    mobile.id = "hdr-binary-toggle-mobile";
    mobile.classList.remove("hdr-binary-desktop");
    mobile.classList.add("hdr-binary-mobile");
    var mobileSfx = header.querySelector(".hud-sfx-mobile");
    var menu = header.querySelector(".nav-toggle");
    if (mobileSfx) mobileSfx.insertAdjacentElement("afterend", mobile);
    else if (menu && menu.parentNode) menu.parentNode.insertBefore(mobile, menu);
    var buttons = [toggle, mobile];

    function forEachRain(action) {
      rains.forEach(function (rain) { rain[action](); });
    }

    function stop() { forEachRain("stop"); }

    function sync() {
      header.classList.toggle("hdr-binary-on", enabled);
      buttons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", enabled ? "true" : "false");
        btn.classList.toggle("is-muted", !enabled);
      });
      rains.forEach(function (rain) { rain.sync(enabled); });
    }

    try { enabled = localStorage.getItem(KEY) === "on"; } catch (e) {}

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        enabled = !enabled;
        try { localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (e) {}
        sync();
      });
    });

    document.addEventListener("visibilitychange", sync);

    new MutationObserver(function () {
      forEachRain("refreshTheme");
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function onResize() {
      forEachRain("onResize");
      watchDpr();
    }

    function watchDpr() {
      var current = window.devicePixelRatio || 1;
      if (dprQuery && dprQuery.value === current) return;
      if (dprQuery) {
        if (dprQuery.media.removeEventListener) dprQuery.media.removeEventListener("change", onResize);
        else if (dprQuery.media.removeListener) dprQuery.media.removeListener(onResize);
      }
      dprQuery = null;
      if (window.matchMedia) {
        var media = window.matchMedia("(resolution: " + current + "dppx)");
        dprQuery = { value: current, media: media };
        if (media.addEventListener) media.addEventListener("change", onResize);
        else if (media.addListener) media.addListener(onResize);
      }
    }
    window.addEventListener("resize", onResize);
    watchDpr();

    if (motion) {
      if (motion.addEventListener) motion.addEventListener("change", sync);
      else if (motion.addListener) motion.addListener(sync);
    }

    window.addEventListener("storage", function (e) {
      if (e.key !== KEY && e.key !== null) return;
      enabled = e.newValue === "on";
      sync();
    });

    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", function (e) { if (e.persisted) sync(); });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { forEachRain("refreshTheme"); });
    }


    document.addEventListener("s1b:binary-set", function (e) {
      if (!e.detail || typeof e.detail.enabled !== "boolean") return;
      enabled = e.detail.enabled;
      try { localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (err) {}
      sync();
    });

    sync();
  }


  /* Master control for header binary rain and interface sounds. */
  function initMaster() {
    var master = document.getElementById("hero-master-switch");
    var binary = document.getElementById("hdr-binary-toggle");
    var header = document.getElementById("site-header");
    if (!master || !binary || !header) return;
    var state = master.querySelector(".hero-master-state");
    var audio = null;

    function isOn(el) { return !!el && el.getAttribute("aria-pressed") === "true"; }

    function refresh() {
      var both = isOn(binary) && isOn(header.querySelector(".nav-sfx"));
      master.setAttribute("aria-checked", both ? "true" : "false");
      state.textContent = both ? "LIVE" : "OFF";
    }

    function setSound(on) {
      var value = on ? "on" : "off";
      try { localStorage.setItem("s1b_sfx", value); } catch (e) {}
      document.querySelectorAll(".nav-sfx").forEach(function (btn) {
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.setAttribute("aria-label", on ? "Turn interface sounds off" : "Turn interface sounds on");
        btn.title = on ? "Sound: on" : "Sound: off";
        btn.classList.toggle("is-muted", !on);
      });
    }

    function mechanicalClick() {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        if (!audio) audio = new Ctx();
        if (audio.state === "suspended") {
          var resumed = audio.resume();
          if (resumed && resumed.catch) resumed.catch(function () {});
        }
        var now = audio.currentTime;
        var length = Math.floor(audio.sampleRate * 0.035);
        var buffer = audio.createBuffer(1, length, audio.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);

        [0, 0.045].forEach(function (delay, index) {
          var t = now + delay;
          var noise = audio.createBufferSource();
          var filter = audio.createBiquadFilter();
          var gain = audio.createGain();
          noise.buffer = buffer;
          filter.type = "bandpass";
          filter.frequency.value = index ? 3200 : 1800;
          filter.Q.value = 1.1;
          gain.gain.setValueAtTime(index ? 0.16 : 0.22, t);
          noise.connect(filter);
          filter.connect(gain);
          gain.connect(audio.destination);
          noise.start(t);
          noise.stop(t + 0.035);

          var osc = audio.createOscillator();
          var tone = audio.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(index ? 920 : 480, t);
          osc.frequency.exponentialRampToValueAtTime(index ? 240 : 130, t + 0.028);
          tone.gain.setValueAtTime(0.0001, t);
          tone.gain.exponentialRampToValueAtTime(0.055, t + 0.002);
          tone.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
          osc.connect(tone);
          tone.connect(audio.destination);
          osc.start(t);
          osc.stop(t + 0.035);
        });
      } catch (e) {}
    }

    master.addEventListener("click", function () {
      refresh();
      var next = master.getAttribute("aria-checked") !== "true";
      setSound(next);
      document.dispatchEvent(new CustomEvent("s1b:binary-set", { detail: { enabled: next } }));
      refresh();
      if (next) mechanicalClick();
    });

    var observer = new MutationObserver(refresh);
    header.querySelectorAll(".nav-sfx, .nav-binary").forEach(function (btn) {
      observer.observe(btn, { attributes: true, attributeFilter: ["aria-pressed"] });
    });

    window.addEventListener("storage", function (e) {
      if (e.key !== "s1b_sfx" && e.key !== null) return;
      var nextSound = e.key === null ? false : e.newValue === "on";
      document.querySelectorAll(".nav-sfx").forEach(function (btn) {
        btn.setAttribute("aria-pressed", nextSound ? "true" : "false");
        btn.setAttribute("aria-label", nextSound ? "Turn interface sounds off" : "Turn interface sounds on");
        btn.title = nextSound ? "Sound: on" : "Sound: off";
        btn.classList.toggle("is-muted", !nextSound);
      });
      refresh();
    });
    refresh();
  }

  function boot() { init(); initMaster(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
