/* Live HUD + shared terminal engine for the dock and /terminal/. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var isDeck = !!document.querySelector(".site-header");

  var FX_KEY = "s1b_hud_fx";
  var FX_MODES = ["low", "neon", "off"];
  var fx = {
    mode: "low",
    sim: "loading",
    renderer: "loading",
    reduced: reduceMotion,
    apply: null,
    listeners: []
  };
  try {
    var savedFx = window.localStorage.getItem(FX_KEY);
    if (FX_MODES.indexOf(savedFx) !== -1) fx.mode = savedFx;
  } catch (e) {}

  /* Single source of truth for the footer badge and the scan / fx output. */
  function fxState() {
    if (fx.reduced) return "off-reduced";
    if (fx.mode === "off") return "off";
    if (fx.sim === "off" || fx.renderer === "off") return "off";
    if (fx.sim === "loading" || fx.renderer === "loading") return "loading";
    if (fx.sim === "blood-wasm") return "blood-wasm";
    return "js";
  }

  function fxLabel() {
    var st = fxState();
    if (st === "off-reduced" || st === "off") return "FX · Off";
    if (st === "loading") return "";
    if (st === "blood-wasm") return "WASM · Blood";
    return "JS · " + (fx.renderer === "webgl2" ? "WebGL2" : "Canvas");
  }

  function fxEngine() {
    var st = fxState();
    var label = fxLabel();
    if (st === "off-reduced") return label + " (reduced motion)";
    if (st === "loading") return "loading";
    if (st === "off") return label;
    return label + " (" + fx.sim + " · " + fx.renderer + ")";
  }

  function fxNotify() {
    fx.listeners.forEach(function (fn) { fn(); });
  }

  function setFxMode(mode) {
    fx.mode = mode;
    try { window.localStorage.setItem(FX_KEY, mode); } catch (e) {}
    if (fx.apply) fx.apply();
    fxNotify();
  }

  /* ---------- Color theme (dark by default, light saved as "s1b_theme") ---------- */
  var THEME_KEY = "s1b_theme";
  var THEME_CHOICES = ["light", "dark", "toggle"];
  var themeButtons = [];
  var themeListeners = [];

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function syncThemeButtons() {
    var theme = currentTheme();
    themeButtons.forEach(function (btn) {
      var icon = btn.querySelector(".nav-theme-icon");
      var label = btn.querySelector(".nav-theme-label");
      // Show the theme the click will switch to: sun while dark, moon while light.
      var next = theme === "light" ? "dark" : "light";
      if (icon) icon.textContent = next === "light" ? "\u2600" : "\u263E";
      btn.setAttribute("title", next === "light" ? "Switch to light theme" : "Switch to dark theme");
      btn.setAttribute("aria-label", next === "light" ? "Switch to light theme" : "Switch to dark theme");
    });
  }

  function setTheme(theme) {
    theme = theme === "light" ? "light" : "dark";
    if (theme === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    try { window.localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    syncThemeButtons();
    themeListeners.forEach(function (fn) { fn(theme); });
  }


  /* ---------- Site index ---------- */
  var indexPromise = null;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch("/site-index.json", { credentials: "same-origin" })
        .then(function (res) {
          if (!res.ok) throw new Error("index " + res.status);
          return res.json();
        })
        .catch(function () {
          indexPromise = null;
          return null;
        });
    }
    return indexPromise;
  }

  function routeLabel(path) {
    var p = (path || "/").replace(/\/index\.html$/, "/");
    if (p === "/" || p === "") return "~";
    return "~" + p.replace(/\/$/, "");
  }

  function safeUrl(url) {
    return typeof url === "string" && url.charAt(0) === "/" && url.charAt(1) !== "/" ? url : null;
  }

  function listOf(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === "string" && value) return [value];
    return [];
  }

  function uniqueLabels(list) {
    var seen = {};
    var out = [];
    (list || []).forEach(function (item) {
      var text = String(item == null ? "" : item).trim();
      if (!text) return;
      var key = text.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  /* ---------- Output helpers (DOM only, never HTML strings) ---------- */
  function line(out, parts, cls) {
    var div = document.createElement("div");
    div.className = "hud-line term-line" + (cls ? " " + cls : "");
    (Array.isArray(parts) ? parts : [parts]).forEach(function (part) {
      if (part == null) return;
      if (typeof part === "string") {
        div.appendChild(document.createTextNode(part));
      } else if (part.nodeType) {
        div.appendChild(part);
      } else if (part.href) {
        var a = document.createElement("a");
        a.href = part.href;
        a.textContent = part.text;
        div.appendChild(a);
      } else {
        var span = document.createElement("span");
        span.className = part.cls || "";
        span.textContent = part.text;
        div.appendChild(span);
      }
    });
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
    return div;
  }

  function cmd(text) { return { text: text, cls: "hud-cmd term-cmd" }; }
  function muted(text) { return { text: text, cls: "hud-muted" }; }
  function accent(text) { return { text: text, cls: "hud-accent" }; }

  function linkFor(item, label) {
    var href = safeUrl(item.url);
    return href ? { href: href, text: label || item.title } : (label || item.title);
  }

  function pad(text, width) {
    text = String(text || "");
    while (text.length < width) text += " ";
    return text;
  }

  /* ---------- Lookup ---------- */
  function entries(index) {
    var all = [];
    if (!index) return all;
    (index.projects || []).forEach(function (p) {
      all.push({ kind: "project", id: p.id, caseId: p.case_id, slug: p.slug, title: p.title, url: p.url, summary: p.summary, tags: listOf(p.tags).concat(listOf(p.stack)), meta: p.status });
    });
    (index.research || []).forEach(function (r) {
      all.push({ kind: "research", id: r.slug, slug: r.slug, title: r.title, url: r.url, summary: r.summary, tags: listOf(r.tags), meta: r.date });
    });
    (index.posts || []).forEach(function (p) {
      all.push({ kind: "writing", id: p.slug, slug: p.slug, title: p.title, url: p.url, summary: p.summary, tags: listOf(p.categories), meta: p.date });
    });
    (index.pages || []).forEach(function (p) {
      all.push({ kind: "page", id: p.slug, slug: p.slug, title: p.title, url: p.url, summary: p.summary, tags: [], meta: "" });
    });
    return all;
  }

  var PAGE_ALIASES = {
    home: "/", "~": "/", index: "/",
    work: "/projects/", projects: "/projects/", project: "/projects/",
    research: "/research/",
    writing: "/blog/", blog: "/blog/", posts: "/blog/",
    about: "/about/",
    contact: "/contact/",
    s1b: "/s1b-group/", "s1b-group": "/s1b-group/", s1bgroup: "/s1b-group/",
    terminal: "/terminal/",
    personal: "/personal/"
  };

  function norm(s) {
    return String(s || "").trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  }

  function findTarget(index, raw) {
    var q = norm(raw);
    if (!q) return { matches: [] };
    if (Object.prototype.hasOwnProperty.call(PAGE_ALIASES, q)) {
      var url = PAGE_ALIASES[q];
      var page = (index && index.pages || []).filter(function (p) { return p.url === url; })[0];
      return { matches: [page ? { kind: "page", id: page.slug, slug: page.slug, title: page.title, url: page.url, summary: page.summary, tags: [] } : { kind: "page", id: q, slug: q, title: q, url: url, summary: "", tags: [] }] };
    }
    var all = entries(index);
    var exact = all.filter(function (e) {
      return norm(e.id) === q || norm(e.slug) === q || norm(e.caseId) === q || norm(e.url) === q;
    });
    if (exact.length) {
      exact.sort(function (a, b) { return (a.kind === "page") - (b.kind === "page"); });
      return { matches: [exact[0]] };
    }
    var partial = all.filter(function (e) {
      return norm(e.slug).indexOf(q) !== -1 || String(e.title || "").toLowerCase().indexOf(q) !== -1;
    });
    return { matches: partial };
  }

  /* ---------- Commands ---------- */
  var COMMANDS = ["help", "ls", "open", "cat", "grep", "whoami", "stack", "s1b", "scan", "fx", "theme", "trace", "clear"];
  var ALIASES = { projects: "open projects", about: "open about", research: "open research", blog: "open writing", contact: "open contact", home: "open home" };

  function createSession(out, input) {
    var history = [];
    try { history = JSON.parse(sessionStorage.getItem("livey-term-history") || "[]") || []; } catch (e) { history = []; }
    var histIndex = history.length;
    var draft = "";

    function print(parts, cls) { return line(out, parts, cls); }

    function needIndex(cb) {
      loadIndex().then(function (index) {
        if (!index) {
          print([{ text: "Could not load the site index. Try again in a moment.", cls: "hud-err" }]);
          return;
        }
        cb(index);
      });
    }

    function printEntryRow(e) {
      var id = e.caseId ? e.caseId : (e.kind === "project" ? "project" : e.kind);
      var meta = e.meta || "";
      print([muted(pad(id, 11)), linkFor(e), meta ? muted("  " + meta) : null]);
    }

    var handlers = {
      help: function () {
        print([accent("Commands")]);
        var rows = [
          ["help", "Show this list"],
          ["ls [projects|research|writing]", "List case files, research notes or posts"],
          ["open <target>", "Go to a case (case-001), slug or page"],
          ["cat <target>", "Show a short briefing without leaving this page"],
          ["grep <term>", "Search titles, summaries, IDs and tags"],
          ["whoami", "Who is Livey"],
          ["stack", "Main stacks"],
          ["s1b", "About S1B Gr0up"],
          ["scan", "Session diagnostic"],
          ["fx [low|neon|off]", "Signal field mode (saved in this browser)"],
          ["theme [light|dark|toggle]", "Site color theme (saved in this browser)"],
          ["trace [options]", "Simulated wiretap: n, alerts, inspect <id>, pause, resume"],
          ["clear", "Clear the output"]
        ];
        rows.forEach(function (r) { print(["  ", cmd(pad(r[0], 32)), muted(r[1])]); });
        print(muted("Keys: Up/Down history, Tab autocomplete, Esc closes the dock, backtick toggles it"));
      },
      ls: function (args) {
        var what = norm(args[0] || "");
        needIndex(function (index) {
          if (!what) {
            print([cmd("projects"), muted("  case files, toolbox and side quests")]);
            print([cmd("research"), muted("  research notes")]);
            print([cmd("writing"), muted("   blog posts")]);
            print(muted("Pages: " + (index.pages || []).map(function (p) { return p.slug; }).join(", ")));
            return;
          }
          if (what === "projects" || what === "project" || what === "work") {
            var projects = index.projects || [];
            var cases = projects.filter(function (p) { return p.case_id; }).sort(function (a, b) { return String(a.case_id).localeCompare(String(b.case_id)); });
            var rest = projects.filter(function (p) { return !p.case_id; }).sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
            print([accent("Case files")]);
            cases.forEach(function (p) { printEntryRow({ kind: "project", caseId: p.case_id, title: p.title, url: p.url, meta: p.status }); });
            print([accent("More work")]);
            rest.forEach(function (p) { printEntryRow({ kind: "project", title: p.title, url: p.url, meta: p.section || p.status }); });
            return;
          }
          if (what === "research") {
            (index.research || []).forEach(function (r) { printEntryRow({ kind: "research", title: r.title, url: r.url, meta: r.date }); });
            return;
          }
          if (what === "writing" || what === "posts" || what === "blog") {
            (index.posts || []).forEach(function (p) { printEntryRow({ kind: "writing", title: p.title, url: p.url, meta: p.date }); });
            return;
          }
          print([{ text: "Unknown list: " + args[0] + ". Try ls projects, ls research or ls writing.", cls: "hud-err" }]);
        });
      },
      open: function (args) {
        if (!args.length) { print(muted("Usage: open <case-001 | slug | page>")); return; }
        needIndex(function (index) {
          var res = findTarget(index, args.join(" "));
          if (res.matches.length === 1) {
            var href = safeUrl(res.matches[0].url);
            if (!href) { print([{ text: "That entry has no local page.", cls: "hud-err" }]); return; }
            print([muted("Opening "), linkFor(res.matches[0]), muted(" ...")]);
            window.location.href = href;
            return;
          }
          if (!res.matches.length) { print([{ text: "No match for " + args.join(" ") + ". Try ls projects.", cls: "hud-err" }]); return; }
          print(muted("Several matches:"));
          res.matches.slice(0, 12).forEach(function (e) { printEntryRow(e); });
        });
      },
      cat: function (args) {
        if (!args.length) { print(muted("Usage: cat <case-001 | slug | page>")); return; }
        needIndex(function (index) {
          var res = findTarget(index, args.join(" "));
          if (!res.matches.length) { print([{ text: "No match for " + args.join(" ") + ".", cls: "hud-err" }]); return; }
          if (res.matches.length > 1) {
            print(muted("Several matches:"));
            res.matches.slice(0, 12).forEach(function (e) { printEntryRow(e); });
            return;
          }
          var e = res.matches[0];
          var card = document.createElement("div");
          card.className = "hud-brief";
          var kicker = document.createElement("div");
          kicker.className = "hud-brief-kicker";
          kicker.textContent = (e.caseId ? e.caseId + " · " : "") + e.kind + (e.meta && e.kind !== "project" ? " · " + e.meta : "");
          var title = document.createElement("div");
          title.className = "hud-brief-title";
          title.textContent = e.title || e.slug;
          card.appendChild(kicker);
          card.appendChild(title);
          if (e.summary) {
            var p = document.createElement("p");
            p.textContent = e.summary;
            card.appendChild(p);
          }
          var tagList = uniqueLabels(e.tags);
          if (tagList.length) {
            var tags = document.createElement("div");
            tags.className = "hud-muted";
            tags.textContent = tagList.join(" · ");
            card.appendChild(tags);
          }
          var href = safeUrl(e.url);
          if (href) {
            var a = document.createElement("a");
            a.href = href;
            a.textContent = "Open " + href;
            card.appendChild(a);
          }
          out.appendChild(card);
          out.scrollTop = out.scrollHeight;
        });
      },
      grep: function (args) {
        var term = args.join(" ").trim().toLowerCase();
        if (!term) { print(muted("Usage: grep <term>")); return; }
        needIndex(function (index) {
          var hits = entries(index).filter(function (e) {
            var hay = [e.id, e.caseId, e.slug, e.title, e.summary].concat(e.tags || []).join(" ").toLowerCase();
            return hay.indexOf(term) !== -1;
          });
          if (!hits.length) { print(muted("No results for " + args.join(" ") + ".")); return; }
          print([accent(hits.length + (hits.length === 1 ? " result" : " results"))]);
          hits.slice(0, 30).forEach(function (e) { printEntryRow(e); });
          if (hits.length > 30) print(muted("... " + (hits.length - 30) + " more"));
        });
      },
      whoami: function () {
        print([accent("Livey"), muted(" (ind4skylivey)")]);
        print("Security Researcher · Open-Source Builder · Founder of S1B Gr0up");
        print(muted("I build security tooling and automation from an attacker's point of view: intercepting proxies, supply-chain scanners, honeypots and hardened baselines."));
        print([muted("More: "), { href: "/about/", text: "/about/" }]);
      },
      stack: function () {
        print([accent("Main stacks: "), "Rust · PHP · Python"]);
        print([muted("Offensive tooling:   "), "Rust · Vue.js (Int3rceptor), Rust · Tokio (KhepriMaat)"]);
        print([muted("Detection & defense: "), "Rust · Landlock · seccomp (WineWarden), Python · FastAPI (Mephala), Python · PHP · Composer (Livey Supply Chain)"]);
      },
      s1b: function () {
        print([accent("S1B Gr0up"), muted(" · Hidden Operations Division")]);
        print("S1b Gr0up is an ethical intelligence collective dedicated to securing the unseen.");
        print("We build offensive tools to strengthen defensive realities.");
        print([muted("More: "), { href: "/s1b-group/", text: "/s1b-group/" }]);
      },
      scan: function () {
        var motion = reduceMotion ? "reduced" : "no preference";
        var scheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
        print([accent("Session scan")]);
        print([muted(pad("route", 12)), routeLabel(window.location.pathname)]);
        print([muted(pad("viewport", 12)), window.innerWidth + " x " + window.innerHeight]);
        print([muted(pad("color", 12)), scheme + " (site theme: " + currentTheme() + ")"]);
        print([muted(pad("motion", 12)), motion]);
        needIndex(function (index) {
          var cases = (index.projects || []).filter(function (p) { return p.case_id; }).length;
          print([muted(pad("index", 12)), cases + " case files · " + (index.projects || []).length + " projects · " + (index.research || []).length + " research notes · " + (index.posts || []).length + " posts"]);
          print([muted(pad("build", 12)), index.generated || "unknown"]);
          print([muted(pad("fx", 12)), fx.mode]);
          print([muted(pad("engine", 12)), fxEngine()]);
          print([muted(pad("status", 12)), { text: "ONLINE", cls: "hud-cmd" }]);
        });
      },
      fx: function (args) {
        if (!args.length) {
          print([accent("Signal field")]);
          print([muted(pad("mode", 12)), fx.mode]);
          print([muted(pad("engine", 12)), fxEngine()]);
          print(muted("Usage: fx low | fx neon | fx off"));
          return;
        }
        var want = norm(args[0]);
        if (FX_MODES.indexOf(want) === -1) {
          print([{ text: "Unknown fx mode: " + args[0] + ". Try fx low, fx neon or fx off.", cls: "hud-err" }]);
          return;
        }
        setFxMode(want);
        print([muted("fx "), cmd(want), muted("  ·  engine: " + fxEngine())]);
        if (fx.reduced) print(muted("Reduced motion is on, so the signal field stays off."));
      },
      theme: function (args) {
        if (!args.length) {
          print([accent("Site theme")]);
          print([muted(pad("theme", 12)), currentTheme()]);
          print(muted("Usage: theme light | theme dark | theme toggle"));
          return;
        }
        var want = norm(args[0]);
        if (THEME_CHOICES.indexOf(want) === -1) {
          print([{ text: "Unknown theme: " + args[0] + ". Try theme light, theme dark or theme toggle.", cls: "hud-err" }]);
          return;
        }
        if (want === "toggle") want = currentTheme() === "light" ? "dark" : "light";
        setTheme(want);
        print([muted("theme "), cmd(currentTheme()), muted("  ·  saved in this browser")]);
      },
      trace: function (args) {
        wtSeed();
        var sub = norm(args[0] || "");
        function printEvent(ev) {
          var cls = ev.level === "alert" ? "hud-err" : (ev.level === "warn" ? "hud-accent" : (ev.level === "ws" ? "hud-muted" : "hud-cmd"));
          print([
            muted(pad(wtId(ev), 5)),
            { text: pad(ev.method, 5), cls: "hud-cmd term-cmd" },
            pad(ev.path.length > 36 ? ev.path.slice(0, 35) + "…" : ev.path, 38),
            pad(String(ev.status), 5),
            muted(pad(ev.ms + " ms", 8)),
            { text: ev.tag, cls: cls }
          ]);
        }
        if (!args.length || /^\d+$/.test(sub)) {
          var n = args.length ? parseInt(sub, 10) : 5;
          if (n < 1) n = 1;
          if (n > 12) n = 12;
          print([accent("Live wiretap"), muted(" · SIM · LAB · simulated traffic")]);
          for (var i = 0; i < n; i++) printEvent(wtMake());
          print(muted("trace alerts · trace inspect <id> · trace pause · trace resume"));
          wtNotify();
          return;
        }
        if (sub === "alerts") {
          var pool = wt.log.filter(wtFinding);
          var guard = 0;
          while (pool.length < 3 && guard < 40) { wtMake(); guard++; pool = wt.log.filter(wtFinding); }
          print([accent("Live wiretap"), muted(" · findings only · SIM · LAB")]);
          pool.slice(-6).forEach(printEvent);
          wtNotify();
          return;
        }
        if (sub === "inspect") {
          var raw = String(args[1] || "").replace(/^#/, "");
          if (!/^\d+$/.test(raw)) {
            print([{ text: "Usage: trace inspect <id>, for example trace inspect #04.", cls: "hud-err" }]);
            return;
          }
          var ev = wtById(parseInt(raw, 10));
          if (!ev) {
            print([{ text: "No simulated event " + wtPad(parseInt(raw, 10)) + " in the recent window. Run trace to list events.", cls: "hud-err" }]);
            return;
          }
          print([accent("Inspect " + wtId(ev)), muted(" · SIM · LAB")]);
          print([muted(pad("request", 10)), ev.method + " " + ev.path + " HTTP/1.1"]);
          ev.req.forEach(function (h) { print([muted(pad("", 10)), h]); });
          print([muted(pad("response", 10)), "HTTP/1.1 " + ev.status + " · " + ev.ms + " ms"]);
          ev.res.forEach(function (h) { print([muted(pad("", 10)), h]); });
          print([muted(pad("finding", 10)), { text: ev.tag, cls: ev.level === "alert" ? "hud-err" : (ev.level === "warn" ? "hud-accent" : "hud-cmd") }]);
          print([muted(pad("detected", 10)), ev.found]);
          print([muted(pad("harden", 10)), ev.fix]);
          if (ev.link) print([muted(pad("more", 10)), { href: ev.link.href, text: ev.link.text }]);
          return;
        }
        if (sub === "pause" || sub === "resume") {
          if (!wt.root) {
            print(muted("The Live Wiretap strip is only on the home page. Nothing to " + sub + " here."));
            return;
          }
          if (reduceMotion) {
            print(muted("Reduced motion is on, so the wiretap stream is static. Use Burst or trace to add events."));
            return;
          }
          wtSetPaused(sub === "pause");
          print([muted("wiretap "), cmd(wt.paused ? "paused" : "live")]);
          return;
        }
        print([{ text: "Unknown trace option: " + args[0] + ". Try trace, trace alerts, trace inspect <id>, trace pause or trace resume.", cls: "hud-err" }]);
      },
      clear: function () {
        while (out.firstChild) out.removeChild(out.firstChild);
      },
      ai: function () {
        print("AI & Tooling: local-first models, secure pipelines, and copilots for reverse engineering, Laravel, Python, and Rust.");
      },
      philosophy: function () {
        print("Core principles: open systems, ethical hacking, automation as amplification, and tools as extensions of thought.");
      }
    };

    function run(raw) {
      var value = String(raw || "").trim();
      var promptLine = document.createElement("div");
      promptLine.className = "hud-line term-line hud-prompt-line";
      var sig = document.createElement("span");
      sig.className = "hud-sigil";
      sig.textContent = "root@s1b:" + routeLabel(window.location.pathname) + "$ ";
      promptLine.appendChild(sig);
      promptLine.appendChild(document.createTextNode(value));
      out.appendChild(promptLine);
      if (!value) { out.scrollTop = out.scrollHeight; return; }
      history.push(value);
      if (history.length > 50) history = history.slice(-50);
      histIndex = history.length;
      try { sessionStorage.setItem("livey-term-history", JSON.stringify(history)); } catch (e) {}

      var parts = value.split(/\s+/);
      var name = parts[0].toLowerCase();
      var args = parts.slice(1);
      if (ALIASES[name] && !args.length) {
        var alias = ALIASES[name].split(" ");
        name = alias[0];
        args = alias.slice(1);
      }
      if (handlers[name]) handlers[name](args);
      else print([{ text: "Unknown command: " + parts[0] + ". Type help.", cls: "hud-err" }]);
      out.scrollTop = out.scrollHeight;
    }

    function candidates(index) {
      var names = [];
      entries(index).forEach(function (e) {
        if (e.caseId) names.push(String(e.caseId).toLowerCase());
        if (e.slug) names.push(e.slug);
      });
      Object.keys(PAGE_ALIASES).forEach(function (k) { names.push(k); });
      return names;
    }

    function complete() {
      var value = input.value;
      var endsSpace = /\s$/.test(value);
      var parts = value.trim().split(/\s+/).filter(Boolean);
      var token = endsSpace || !parts.length ? "" : parts[parts.length - 1].toLowerCase();
      var first = parts.length === 0 || (parts.length === 1 && !endsSpace);
      loadIndex().then(function (index) {
        var pool = first ? COMMANDS.concat(Object.keys(ALIASES)) : candidates(index);
        if (!first && parts[0] && parts[0].toLowerCase() === "ls") pool = ["projects", "research", "writing"];
        if (!first && parts[0] && parts[0].toLowerCase() === "fx") pool = FX_MODES;
        if (!first && parts[0] && parts[0].toLowerCase() === "theme") pool = THEME_CHOICES;
        if (!first && parts[0] && parts[0].toLowerCase() === "trace") {
          var traceIdx = endsSpace ? parts.length : parts.length - 1;
          pool = traceIdx >= 2 && parts[1].toLowerCase() === "inspect"
            ? wt.log.slice(-12).map(function (ev) { return wtId(ev); })
            : ["alerts", "inspect", "pause", "resume"];
        }
        var seen = {};
        var matches = pool.filter(function (c) {
          c = String(c).toLowerCase();
          if (seen[c] || c.indexOf(token) !== 0) return false;
          seen[c] = true;
          return true;
        }).map(function (c) { return String(c).toLowerCase(); });
        if (!matches.length) return;
        var prefix = matches[0];
        matches.forEach(function (m) {
          var i = 0;
          while (i < prefix.length && i < m.length && prefix.charAt(i) === m.charAt(i)) i++;
          prefix = prefix.slice(0, i);
        });
        var head = endsSpace ? parts : parts.slice(0, -1);
        input.value = head.concat([prefix]).join(" ") + (matches.length === 1 ? " " : "");
        if (matches.length > 1) print(muted(matches.slice(0, 24).join("   ")));
      });
    }

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        var v = input.value;
        input.value = "";
        run(v);
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (!history.length) return;
        if (histIndex === history.length) draft = input.value;
        histIndex = Math.max(0, histIndex - 1);
        input.value = history[histIndex] || "";
        input.setSelectionRange(input.value.length, input.value.length);
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (histIndex >= history.length) return;
        histIndex = Math.min(history.length, histIndex + 1);
        input.value = histIndex === history.length ? draft : history[histIndex];
      } else if (ev.key === "Tab") {
        ev.preventDefault();
        complete();
      } else if (ev.key === "l" && ev.ctrlKey) {
        ev.preventDefault();
        handlers.clear();
      }
    });

    print([accent("Livey Research Terminal"), muted(" · shared engine")]);
    print(["Type ", cmd("help"), " to list commands. Try ", cmd("ls projects"), " or ", cmd("scan"), "."]);

    return { run: run };
  }

  /* ---------- Full-page terminal ---------- */
  function initPageTerminal() {
    var term = document.getElementById("research-terminal");
    var input = document.getElementById("terminal-input");
    var output = document.getElementById("terminal-output");
    if (!term || !input || !output) return;
    output.classList.add("hud-term-output");
    var row = document.createElement("div");
    row.className = "hud-input-row";
    var label = document.createElement("label");
    label.setAttribute("for", "terminal-input");
    label.textContent = "root@s1b:" + routeLabel(window.location.pathname) + "$";
    input.parentNode.insertBefore(row, input);
    row.appendChild(label);
    row.appendChild(input);
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.placeholder = "help · ls · cat case-001";
    createSession(output, input);
  }

  /* ---------- Dock ---------- */
  var dock = null;
  var dockSession = null;
  var dockInput = null;
  var dockButtons = [];
  var lastFocus = null;

  function paletteOpen() {
    var p = document.getElementById("cmd-palette-overlay");
    return !!(p && p.classList.contains("visible"));
  }

  function syncButtons(open) {
    dockButtons.forEach(function (btn) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function buildDock() {
    if (dock) return;
    dock = document.createElement("section");
    dock.id = "hud-dock";
    dock.className = "hud-dock";
    dock.setAttribute("role", "dialog");
    dock.setAttribute("aria-modal", "false");
    dock.setAttribute("aria-label", "Terminal dock");

    var head = document.createElement("div");
    head.className = "hud-dock-head";
    var dot = document.createElement("span");
    dot.className = "hud-dock-dot";
    dot.setAttribute("aria-hidden", "true");
    var title = document.createElement("div");
    title.className = "hud-dock-title";
    var b = document.createElement("b");
    b.textContent = "root@s1b:" + routeLabel(window.location.pathname);
    var online = document.createElement("span");
    online.className = "hud-online";
    online.textContent = " · ONLINE";
    title.appendChild(b);
    title.appendChild(online);
    var close = document.createElement("button");
    close.type = "button";
    close.className = "hud-dock-close";
    close.textContent = "Esc";
    close.setAttribute("aria-label", "Close terminal dock");
    close.addEventListener("click", function () { setDock(false); });
    head.appendChild(dot);
    head.appendChild(title);
    head.appendChild(close);

    var hints = document.createElement("div");
    hints.className = "hud-dock-hints";
    ["help", "ls projects", "ls research", "scan", "whoami"].forEach(function (c) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "hud-chip";
      chip.textContent = c;
      chip.addEventListener("click", function () {
        if (dockSession) dockSession.run(c);
        dockInput.focus();
      });
      hints.appendChild(chip);
    });

    var output = document.createElement("div");
    output.className = "hud-dock-output";
    output.setAttribute("role", "log");
    output.setAttribute("aria-live", "polite");

    var row = document.createElement("div");
    row.className = "hud-input-row";
    var label = document.createElement("label");
    label.setAttribute("for", "hud-dock-input");
    label.textContent = ">";
    dockInput = document.createElement("input");
    dockInput.id = "hud-dock-input";
    dockInput.type = "text";
    dockInput.placeholder = "help · ls projects · open case-001";
    dockInput.setAttribute("aria-label", "Terminal command");
    dockInput.setAttribute("autocomplete", "off");
    dockInput.setAttribute("spellcheck", "false");
    row.appendChild(label);
    row.appendChild(dockInput);

    dock.appendChild(head);
    dock.appendChild(hints);
    dock.appendChild(output);
    dock.appendChild(row);
    document.body.appendChild(dock);
    dockSession = createSession(output, dockInput);
  }

  function setDock(open) {
    if (!isDeck) return;
    buildDock();
    var isOpen = dock.classList.contains("is-open");
    if (open === isOpen) {
      if (open) dockInput.focus();
      return;
    }
    if (open) {
      lastFocus = document.activeElement;
      dock.classList.add("is-open");
      dock.setAttribute("aria-hidden", "false");
      syncButtons(true);
      setTimeout(function () { dockInput.focus(); }, reduceMotion ? 0 : 60);
    } else {
      dock.classList.remove("is-open");
      dock.setAttribute("aria-hidden", "true");
      syncButtons(false);
      var back = lastFocus && document.contains(lastFocus) ? lastFocus : dockButtons[0];
      if (back && back.focus) back.focus();
    }
  }

  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function makeTermButton(extraClass) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-kbd nav-term" + (extraClass ? " " + extraClass : "");
    btn.textContent = ">_";
    btn.setAttribute("aria-label", "Open terminal dock (Ctrl+` or `)");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "hud-dock");
    btn.addEventListener("click", function () {
      setDock(!dock || !dock.classList.contains("is-open"));
    });
    dockButtons.push(btn);
    return btn;
  }

  function makeThemeButton(extraClass) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-kbd nav-theme" + (extraClass ? " " + extraClass : "");
        var icon = document.createElement("span");
    icon.className = "nav-theme-icon";
    icon.setAttribute("aria-hidden", "true");
    var label = document.createElement("span");
    label.className = "nav-theme-label";
    label.setAttribute("aria-hidden", "true");
    btn.appendChild(icon);
    btn.appendChild(label);
    btn.addEventListener("click", function () {
      setTheme(currentTheme() === "light" ? "dark" : "light");
    });
    themeButtons.push(btn);
    return btn;
  }

  function initDock() {
    if (!isDeck) return;
    var nav = document.getElementById("site-nav");
    if (nav) {
      nav.appendChild(makeThemeButton("hud-theme-desktop"));
      nav.appendChild(makeTermButton("hud-term-desktop"));
    }
    var toggle = document.querySelector(".nav-toggle");
    if (toggle && toggle.parentNode) {
      var mobileTerm = makeTermButton("hud-term-mobile");
      toggle.parentNode.insertBefore(mobileTerm, toggle);
      toggle.parentNode.insertBefore(makeThemeButton("hud-theme-mobile"), mobileTerm);
    }
    syncThemeButtons();

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && dock && dock.classList.contains("is-open") && !paletteOpen()) {
        e.preventDefault();
        setDock(false);
        return;
      }
      var isBackquote = e.key === "`" || e.code === "Backquote";
      if (!isBackquote) return;
      var isCtrlToggle = e.ctrlKey && !e.metaKey && !e.altKey;
      var isPlainToggle = !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!isCtrlToggle && !isPlainToggle) return;
      if (paletteOpen()) return;
      if (isPlainToggle && isTypingTarget(e.target)) return;
      e.preventDefault();
      setDock(!dock || !dock.classList.contains("is-open"));
    });
  }

  /* ---------- Telemetry pill ---------- */
  function initTelemetry() {
    var bottom = document.querySelector(".footer-bottom");
    if (!bottom || bottom.querySelector(".hud-telemetry")) return;
    var pill = document.createElement("span");
    pill.className = "hud-telemetry";
    var dot = document.createElement("span");
    dot.className = "hud-telemetry-dot";
    dot.setAttribute("aria-hidden", "true");
    var text = document.createElement("span");
    text.textContent = "ONLINE · IN THE WIRED";
    pill.appendChild(dot);
    pill.appendChild(text);
    bottom.appendChild(pill);
  }

  /* ---------- Footer: back to top ---------- */
  function initFooterTop() {
    var btn = document.querySelector("[data-footer-top]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, left: 0, behavior: reduce ? "auto" : "smooth" });
      var brand = document.querySelector(".site-header .brand");
      if (brand) {
        try { brand.focus({ preventScroll: true }); } catch (e) { brand.focus(); }
      }
    });
  }

  /* ---------- Spotlight ---------- */
  function initSpotlight() {
    if (reduceMotion || !finePointer) return;
    var targets = document.querySelectorAll(".case, .card, .home-stat, .home-hero");
    if (!targets.length) return;
    targets.forEach(function (el) { el.classList.add("hud-spot"); });
    var queued = false;
    var lastEvent = null;
    var hero = document.querySelector(".home-hero.hud-spot");

    function updateHeroGlow(ev) {
      if (!hero || !ev) return;
      hero.style.setProperty("--hero-spot-x", ev.clientX + "px");
      hero.style.setProperty("--hero-spot-y", ev.clientY + "px");
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      lastEvent = e;
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        var ev = lastEvent;
        if (!ev) return;
        updateHeroGlow(ev);
        targets.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (ev.clientX < r.left - 40 || ev.clientX > r.right + 40 || ev.clientY < r.top - 40 || ev.clientY > r.bottom + 40) return;
          el.style.setProperty("--mx", (ev.clientX - r.left) + "px");
          el.style.setProperty("--my", (ev.clientY - r.top) + "px");
        });
      });
    }, { passive: true });

    if (hero) {
      hero.addEventListener("pointerenter", function (e) {
        lastEvent = e;
        updateHeroGlow(e);
      }, { passive: true });
    }
  }

  /* ---------- Signal field: Blood -> WebAssembly simulation + WebGL2 renderer ---------- */
  function initCanvas() {
    if (!isDeck || reduceMotion) {
      fx.sim = "off";
      fx.renderer = "off";
      fxNotify();
      return;
    }

    var canvas = document.createElement("canvas");
    canvas.id = "hud-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    var COUNT = 180, STRIDE = 6, HEADER = 6;
    var data = null;          // Float32Array view: header + COUNT * STRIDE
    var wasm = null;          // Blood exports when available
    var jsState = null;       // fallback simulation buffer
    var renderer = null;
    var w = 0, h = 0, dpr = 1;
    var pointer = { x: 0.5, y: 0.5, active: 0 };
    var rafId = 0, running = false, lastT = 0;
    var pulses = [];

    function intensity() { return fx.mode === "neon" ? 1.2 : 0.5; }

    /* ----- simulation sources ----- */
    function readWasm() {
      var ptr = wasm.ptr() >>> 0;
      var need = HEADER + COUNT * STRIDE;
      if (wasm.memory.buffer.byteLength < ptr + need * 4) return false;
      data = new Float32Array(wasm.memory.buffer, ptr, need);
      return true;
    }

    function wrap01(x) {
      var f = x - Math.floor(x);
      return f >= 1 ? 0 : f;
    }
    function hash01(i, salt) {
      return wrap01(Math.sin(i * 12.9898 + salt * 78.233) * 43758.547);
    }
    function jsInit() {
      var b = new Float32Array(HEADER + COUNT * STRIDE);
      b[3] = -1;
      b[5] = 0.5;
      for (var i = 0; i < COUNT; i++) {
        var o = HEADER + i * STRIDE;
        var k = i % 11;
        b[o] = hash01(i, 1);
        b[o + 1] = hash01(i, 2);
        b[o + 2] = (hash01(i, 3) - 0.5) * 0.02;
        b[o + 3] = (hash01(i, 4) - 0.5) * 0.02;
        b[o + 4] = 0;
        b[o + 5] = k === 0 ? 2 : (i % 3 === 0 ? 1 : 0);
      }
      jsState = b;
      data = b;
    }
    function jsStep(dt, mx, my, active, gain) {
      var b = jsState;
      dt = Math.max(0, Math.min(0.05, dt));
      b[0] = b[0] + dt;
      if (b[0] > 3600) b[0] = 0;
      b[5] = gain;
      if (b[3] >= 0) {
        b[3] += dt;
        if (b[3] > 2.4) b[3] = -1;
      }
      var t = b[0];
      gain = Math.max(0, Math.min(2, gain));
      var damp = Math.exp(-1.6 * dt);
      var age = b[3];
      var ring = age * 0.55;
      for (var i = 0; i < COUNT; i++) {
        var o = HEADER + i * STRIDE;
        var x = b[o], y = b[o + 1];
        var fx0 = Math.sin(y * 6.2832 * 1.3 + t * 0.35) + 0.5 * Math.sin((x + y) * 9.0 - t * 0.22);
        var fy0 = Math.cos(x * 6.2832 * 1.1 - t * 0.30) + 0.5 * Math.cos((x - y) * 8.0 + t * 0.19);
        var vx = b[o + 2] + fx0 * 0.020 * (0.6 + 0.4 * gain) * dt;
        var vy = b[o + 3] + fy0 * 0.020 * (0.6 + 0.4 * gain) * dt;
        var pdx = mx - x, pdy = my - y;
        var pd = Math.sqrt(pdx * pdx + pdy * pdy);
        var near = active > 0.5 && pd < 0.26 ? 1 - pd / 0.26 : 0;
        var safe = pd > 0.0001 ? pd : 0.0001;
        var nx = pdx / safe, ny = pdy / safe;
        var pull = Math.max(-1, Math.min(1, (pd - 0.06) * 6));
        vx += (nx * pull * 0.10 - ny * 0.16) * near * gain * dt;
        vy += (ny * pull * 0.10 + nx * 0.16) * near * gain * dt;
        var qx = x - b[1], qy = y - b[2];
        var qd = Math.sqrt(qx * qx + qy * qy);
        var band = Math.abs(qd - ring);
        var hit = age >= 0 && band < 0.07 ? (1 - band / 0.07) * b[4] : 0;
        var qsafe = qd > 0.0001 ? qd : 0.0001;
        vx += (qx / qsafe) * hit * 0.25 * dt;
        vy += (qy / qsafe) * hit * 0.25 * dt;
        vx = Math.max(-0.35, Math.min(0.35, vx * damp));
        vy = Math.max(-0.35, Math.min(0.35, vy * damp));
        b[o] = wrap01(x + vx * dt);
        b[o + 1] = wrap01(y + vy * dt);
        b[o + 2] = vx;
        b[o + 3] = vy;
        b[o + 4] = Math.max(0, Math.min(1.5, b[o + 4] * Math.exp(-1.3 * dt) + hit * 3.0 * dt + near * 0.25 * dt));
      }
    }
    function jsPulse(px, py) {
      jsState[1] = Math.max(0, Math.min(1, px));
      jsState[2] = Math.max(0, Math.min(1, py));
      jsState[3] = 0;
      jsState[4] = 1;
    }

    function stepSim(dt) {
      if (wasm) {
        try {
          wasm.step(dt, pointer.x, pointer.y, pointer.active, intensity());
          if (!readWasm()) throw new Error("memory");
          return;
        } catch (err) {
          wasm = null;
          jsInit();
          fx.sim = "js";
          fxNotify();
        }
      }
      jsStep(dt, pointer.x, pointer.y, pointer.active, intensity());
    }

    function emitPulse(px, py) {
      if (wasm) {
        try { wasm.pulse(px, py); } catch (err) { wasm = null; }
      }
      if (!wasm && jsState) jsPulse(px, py);
      pulses.push({ x: px, y: py, age: 0 });
      if (pulses.length > 4) pulses.shift();
    }

    /* ----- WebGL2 renderer ----- */
    var PALETTE = [[0.0, 0.949, 0.765], [0.851, 0.275, 0.937], [1.0, 0.0, 0.333]];
    // Deeper teal, magenta and crimson so links stay crisp on the light background.
    var PALETTE_LIGHT = [[0.0, 0.580, 0.478], [0.729, 0.110, 0.808], [0.882, 0.0, 0.298]];

    function compile(gl, type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    }
    function program(gl, vs, fs) {
      var v = compile(gl, gl.VERTEX_SHADER, vs);
      var f = compile(gl, gl.FRAGMENT_SHADER, fs);
      if (!v || !f) return null;
      var p = gl.createProgram();
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      return p;
    }

    function createGL() {
      var gl = null;
      try {
        gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
      } catch (err) { gl = null; }
      if (!gl) return null;

      var pointProg = program(gl,
        "#version 300 es\n" +
        "in vec2 a_pos; in float a_energy; in float a_kind;\n" +
        "uniform float u_dpr; uniform float u_neon;\n" +
        "out float v_energy; out float v_kind;\n" +
        "void main(){\n" +
        "  gl_Position = vec4(a_pos.x * 2.0 - 1.0, 1.0 - a_pos.y * 2.0, 0.0, 1.0);\n" +
        "  float base = mix(9.0, 15.0, u_neon);\n" +
        "  gl_PointSize = (base + a_energy * mix(10.0, 18.0, u_neon)) * u_dpr;\n" +
        "  v_energy = a_energy; v_kind = a_kind;\n" +
        "}\n",
        "#version 300 es\n" +
        "precision highp float;\n" +
        "in float v_energy; in float v_kind;\n" +
        "uniform float u_neon; uniform float u_light;\n" +
        "out vec4 o;\n" +
        "vec3 palette(float k){\n" +
        "  if (u_light > 0.5) {\n" +
        "    if (k > 1.5) return vec3(0.882, 0.0, 0.298);\n" +
        "    if (k > 0.5) return vec3(0.729, 0.110, 0.808);\n" +
        "    return vec3(0.0, 0.580, 0.478);\n" +
        "  }\n" +
        "  if (k > 1.5) return vec3(1.0, 0.0, 0.333);\n" +
        "  if (k > 0.5) return vec3(0.851, 0.275, 0.937);\n" +
        "  return vec3(0.0, 0.949, 0.765);\n" +
        "}\n" +
        "void main(){\n" +
        "  vec2 p = gl_PointCoord * 2.0 - 1.0;\n" +
        "  float d = dot(p, p);\n" +
        "  if (d > 1.0) discard;\n" +
        "  float glow = exp(-d * 3.4) * (1.0 - d) * (1.0 - d);\n" +
        "  float core = exp(-d * 16.0);\n" +
        "  float a = glow * mix(0.34, 0.62, u_neon) + core * mix(0.30, 0.55, u_neon);\n" +
        "  a *= 0.8 + min(v_energy, 1.5) * 0.9;\n" +
        "  a = min(1.0, a * mix(1.0, 1.35, u_light));\n" +
        "  vec3 c = mix(palette(v_kind), vec3(1.0), min(v_energy, 1.0) * 0.35 * (1.0 - u_light));\n" +
        "  o = vec4(c * a, a);\n" +
        "}\n");

      var lineProg = program(gl,
        "#version 300 es\n" +
        "in vec2 a_pos; in vec4 a_col;\n" +
        "out vec4 v_col;\n" +
        "void main(){\n" +
        "  gl_Position = vec4(a_pos.x * 2.0 - 1.0, 1.0 - a_pos.y * 2.0, 0.0, 1.0);\n" +
        "  v_col = a_col;\n" +
        "}\n",
        "#version 300 es\n" +
        "precision mediump float;\n" +
        "in vec4 v_col;\n" +
        "out vec4 o;\n" +
        "void main(){ o = vec4(v_col.rgb * v_col.a, v_col.a); }\n");
      if (!pointProg || !lineProg) return null;

      var pointBuf = gl.createBuffer();
      var lineBuf = gl.createBuffer();
      var pointData = new Float32Array(COUNT * 4);
      var lineData = new Float32Array(COUNT * COUNT * 6);
      var lost = false;
      canvas.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); lost = true; });

      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      var pLoc = {
        pos: gl.getAttribLocation(pointProg, "a_pos"),
        energy: gl.getAttribLocation(pointProg, "a_energy"),
        kind: gl.getAttribLocation(pointProg, "a_kind"),
        dpr: gl.getUniformLocation(pointProg, "u_dpr"),
        neon: gl.getUniformLocation(pointProg, "u_neon"),
        light: gl.getUniformLocation(pointProg, "u_light")
      };
      var lLoc = {
        pos: gl.getAttribLocation(lineProg, "a_pos"),
        col: gl.getAttribLocation(lineProg, "a_col")
      };

      function resizeGL() {
        canvas.width = Math.max(1, Math.floor(w * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
      }

      function draw() {
        if (lost || !data) return;
        var neon = fx.mode === "neon" ? 1 : 0;
        var light = currentTheme() === "light";
        var pal = light ? PALETTE_LIGHT : PALETTE;
        gl.clear(gl.COLOR_BUFFER_BIT);
        var i, o, n = 0;
        for (i = 0; i < COUNT; i++) {
          o = HEADER + i * STRIDE;
          pointData[i * 4] = data[o];
          pointData[i * 4 + 1] = data[o + 1];
          pointData[i * 4 + 2] = data[o + 4];
          pointData[i * 4 + 3] = data[o + 5];
        }

        // Faint links between nearby nodes, plus pointer threads and pulse rings.
        var linkPx = neon ? 150 : 120;
        var linkA = neon ? 0.20 : 0.10;
        var lx = linkPx / Math.max(w, 1), ly = linkPx / Math.max(h, 1);
        var j, dx, dy, dist, a, col;
        for (i = 0; i < COUNT; i++) {
          var oi = HEADER + i * STRIDE;
          for (j = i + 1; j < COUNT; j++) {
            var oj = HEADER + j * STRIDE;
            dx = (data[oi] - data[oj]) / lx;
            dy = (data[oi + 1] - data[oj + 1]) / ly;
            if (dx > 1 || dx < -1 || dy > 1 || dy < -1) continue;
            dist = Math.sqrt(dx * dx + dy * dy);
            if (dist >= 1) continue;
            a = linkA * (1 - dist) * (1 + Math.min(data[oi + 4] + data[oj + 4], 2) * 0.8);
            col = pal[Math.round(data[oi + 5])] || pal[0];
            n = pushLine(n, data[oi], data[oi + 1], data[oj], data[oj + 1], col, light ? Math.min(1, a * 1.6) : a);
          }
          if (pointer.active) {
            dx = (data[oi] - pointer.x) * w;
            dy = (data[oi + 1] - pointer.y) * h;
            dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 170) {
              col = pal[Math.round(data[oi + 5])] || pal[0];
              n = pushLine(n, data[oi], data[oi + 1], pointer.x, pointer.y, col, (neon ? 0.26 : 0.14) * (1 - dist / 170) * (light ? 1.6 : 1));
            }
          }
        }
        for (i = 0; i < pulses.length; i++) {
          var pu = pulses[i];
          var radius = pu.age * 0.55;
          var fade = Math.max(0, 1 - pu.age / 2.4);
          var segs = 72;
          var ringA = (neon ? 0.55 : 0.32) * fade;
          for (j = 0; j < segs; j++) {
            var t0 = (j / segs) * Math.PI * 2, t1 = ((j + 1) / segs) * Math.PI * 2;
            n = pushLine(n,
              pu.x + Math.cos(t0) * radius, pu.y + Math.sin(t0) * radius * (w / Math.max(h, 1)),
              pu.x + Math.cos(t1) * radius, pu.y + Math.sin(t1) * radius * (w / Math.max(h, 1)),
              j % 2 ? pal[1] : pal[0], light ? Math.min(1, ringA * 1.4) : ringA);
          }
        }

        if (n > 0) {
          gl.useProgram(lineProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
          gl.bufferData(gl.ARRAY_BUFFER, lineData.subarray(0, n), gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(lLoc.pos);
          gl.vertexAttribPointer(lLoc.pos, 2, gl.FLOAT, false, 24, 0);
          gl.enableVertexAttribArray(lLoc.col);
          gl.vertexAttribPointer(lLoc.col, 4, gl.FLOAT, false, 24, 8);
          gl.drawArrays(gl.LINES, 0, n / 6);
        }

        gl.useProgram(pointProg);
        gl.uniform1f(pLoc.dpr, dpr);
        gl.uniform1f(pLoc.neon, neon);
        gl.uniform1f(pLoc.light, light ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
        gl.bufferData(gl.ARRAY_BUFFER, pointData, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(pLoc.pos);
        gl.vertexAttribPointer(pLoc.pos, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(pLoc.energy);
        gl.vertexAttribPointer(pLoc.energy, 1, gl.FLOAT, false, 16, 8);
        gl.enableVertexAttribArray(pLoc.kind);
        gl.vertexAttribPointer(pLoc.kind, 1, gl.FLOAT, false, 16, 12);
        gl.drawArrays(gl.POINTS, 0, COUNT);
      }

      function pushLine(n, x0, y0, x1, y1, col, alpha) {
        if (n + 12 > lineData.length) return n;
        lineData[n] = x0; lineData[n + 1] = y0;
        lineData[n + 2] = col[0]; lineData[n + 3] = col[1]; lineData[n + 4] = col[2]; lineData[n + 5] = alpha;
        lineData[n + 6] = x1; lineData[n + 7] = y1;
        lineData[n + 8] = col[0]; lineData[n + 9] = col[1]; lineData[n + 10] = col[2]; lineData[n + 11] = alpha;
        return n + 12;
      }

      function clear() {
        gl.clear(gl.COLOR_BUFFER_BIT);
      }

      return { name: "webgl2", resize: resizeGL, draw: draw, clear: clear };
    }

    /* ----- Canvas 2D fallback renderer ----- */
    function create2D() {
      var ctx = null;
      try { ctx = canvas.getContext("2d"); } catch (err) { ctx = null; }
      if (!ctx) return null;
      var CSS = ["0, 242, 195", "217, 70, 239", "255, 0, 85"];
      var CSS_LIGHT = ["0, 148, 122", "186, 28, 206", "225, 0, 76"];
      function resize2D() {
        canvas.width = Math.max(1, Math.floor(w * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      function draw() {
        if (!data) return;
        var neon = fx.mode === "neon";
        var light = currentTheme() === "light";
        var css = light ? CSS_LIGHT : CSS;
        var boost = light ? 1.6 : 1;
        ctx.clearRect(0, 0, w, h);
        var i, j, oi, oj, dx, dy, dist, a;
        var link = neon ? 150 : 120;
        for (i = 0; i < COUNT; i++) {
          oi = HEADER + i * STRIDE;
          var x0 = data[oi] * w, y0 = data[oi + 1] * h;
          for (j = i + 1; j < COUNT; j++) {
            oj = HEADER + j * STRIDE;
            dx = x0 - data[oj] * w;
            dy = y0 - data[oj + 1] * h;
            dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < link) {
              a = (neon ? 0.20 : 0.10) * (1 - dist / link);
              ctx.strokeStyle = "rgba(" + css[Math.round(data[oi + 5]) % 3] + "," + Math.min(1, a * boost).toFixed(3) + ")";
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.lineTo(data[oj] * w, data[oj + 1] * h);
              ctx.stroke();
            }
          }
        }
        for (i = 0; i < pulses.length; i++) {
          var pu = pulses[i];
          var fade = Math.max(0, 1 - pu.age / 2.4);
          ctx.strokeStyle = "rgba(" + css[0] + "," + Math.min(1, (neon ? 0.55 : 0.32) * fade * (light ? 1.4 : 1)).toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(pu.x * w, pu.y * h, pu.age * 0.55 * w, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (i = 0; i < COUNT; i++) {
          oi = HEADER + i * STRIDE;
          var px = data[oi] * w, py = data[oi + 1] * h;
          var energy = Math.min(data[oi + 4], 1.5);
          var r = (neon ? 7 : 4.5) + energy * (neon ? 9 : 5);
          var rgb = css[Math.round(data[oi + 5]) % 3];
          var g = ctx.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, "rgba(" + rgb + "," + Math.min(1, (neon ? 0.85 : 0.55) * (0.8 + energy * 0.5) * (light ? 1.25 : 1)).toFixed(3) + ")");
          g.addColorStop(0.35, "rgba(" + rgb + "," + Math.min(1, (neon ? 0.30 : 0.18) * boost).toFixed(3) + ")");
          g.addColorStop(1, "rgba(" + rgb + ",0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      function clear() { ctx.clearRect(0, 0, w, h); }
      return { name: "canvas2d", resize: resize2D, draw: draw, clear: clear };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      if (renderer) renderer.resize();
    }

    function frame(t) {
      if (!running) return;
      var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
      lastT = t;
      stepSim(dt);
      for (var i = pulses.length - 1; i >= 0; i--) {
        pulses[i].age += dt;
        if (pulses[i].age > 2.4) pulses.splice(i, 1);
      }
      if (renderer) renderer.draw();
      rafId = window.requestAnimationFrame(frame);
    }
    function start() {
      if (running || document.hidden || fx.mode === "off" || !renderer || !data) return;
      running = true;
      lastT = 0;
      rafId = window.requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    fx.apply = function () {
      canvas.classList.toggle("fx-neon", fx.mode === "neon");
      canvas.classList.toggle("fx-off", fx.mode === "off");
      if (fx.mode === "off") {
        stop();
        if (renderer) renderer.clear();
      } else {
        start();
      }
    };

    function loadWasm() {
      if (typeof WebAssembly === "undefined" || typeof fetch !== "function") return Promise.reject(new Error("no wasm"));
      return fetch("/assets/wasm/signal_field.wasm", { credentials: "same-origin" }).then(function (res) {
        if (!res.ok) throw new Error("wasm " + res.status);
        var fallback = function () {
          return res.arrayBuffer().then(function (buf) { return WebAssembly.instantiate(buf, {}); });
        };
        if (typeof WebAssembly.instantiateStreaming === "function") {
          return WebAssembly.instantiateStreaming(res.clone(), {}).catch(fallback);
        }
        return fallback();
      }).then(function (result) {
        var inst = result.instance || result;
        var ex = inst.exports;
        if (ex.__wasm_call_ctors) ex.__wasm_call_ctors();
        if (!ex.init || !ex.step || !ex.pulse || !ex.ptr || !ex.count || !ex.memory) throw new Error("exports");
        ex.init();
        wasm = ex;
        COUNT = ex.count() >>> 0;
        if (ex.stride) STRIDE = ex.stride() >>> 0;
        if (ex.header) HEADER = ex.header() >>> 0;
        if (!readWasm()) throw new Error("memory");
        fx.sim = "blood-wasm";
      });
    }

    renderer = createGL();
    if (!renderer) {
      // A canvas that already owns a WebGL2 context cannot hand out a 2D context,
      // so swap in a fresh canvas before falling back to Canvas 2D.
      var fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas = fresh;
      renderer = create2D();
    }
    if (!renderer) {
      fx.sim = "off";
      fx.renderer = "off";
      canvas.remove();
      fxNotify();
      return;
    }
    fx.renderer = renderer.name;
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        pointer.x = e.clientX / Math.max(w, 1);
        pointer.y = e.clientY / Math.max(h, 1);
        pointer.active = 1;
      }, { passive: true });
      document.addEventListener("pointerleave", function () { pointer.active = 0; });
    }
    window.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      if (fx.mode === "off" || !data) return;
      emitPulse(e.clientX / Math.max(w, 1), e.clientY / Math.max(h, 1));
    }, { passive: true });

    themeListeners.push(function () {
      if (renderer && !running && fx.mode !== "off" && data) renderer.draw();
    });

    loadWasm().catch(function () {
      wasm = null;
      jsInit();
      fx.sim = "js";
    }).then(function () {
      fxNotify();
      fx.apply();
    });
  }

  /* ---------- Live Wiretap: simulated lab traffic shared by the home strip and "trace" ---------- */
  var WT_TEMPLATES = [
    {
      method: "GET", path: "/assets/app.js", status: 200, level: "ok", tag: "OK", w: 3,
      req: ["Host: lab.example", "Accept: */*", "Accept-Encoding: gzip, br"],
      res: ["Content-Type: application/javascript", "Cache-Control: public, max-age=31536000, immutable", "Content-Security-Policy: default-src 'self'", "X-Content-Type-Options: nosniff"],
      found: "Static asset served with a strict policy and long-lived caching.",
      fix: "Nothing to change. Keep hashed filenames so immutable caching stays safe."
    },
    {
      method: "GET", path: "/healthz", status: 200, level: "ok", tag: "OK", w: 2,
      req: ["Host: lab.example", "User-Agent: lab-probe/1.0"],
      res: ["Content-Type: application/json", "Cache-Control: no-store"],
      found: "Health check answers with a minimal body and no version or host details.",
      fix: "Nothing to change. Keep health endpoints free of build and environment data."
    },
    {
      method: "POST", path: "/api/v2/session", status: 200, level: "ok", tag: "OK", w: 3,
      req: ["Host: lab.example", "Content-Type: application/json", "Origin: https://lab.example"],
      res: ["Content-Type: application/json", "Set-Cookie: sid=<redacted>; Secure; HttpOnly; SameSite=Lax", "Content-Security-Policy: default-src 'self'"],
      found: "Session cookie is issued with Secure, HttpOnly and SameSite.",
      fix: "Nothing to change. Rotate the session id on login and privilege changes."
    },
    {
      method: "GET", path: "/api/v2/session", status: 200, level: "ok", tag: "OK", w: 2,
      req: ["Host: lab.example", "Cookie: sid=<redacted>", "Accept: application/json"],
      res: ["Content-Type: application/json", "Cache-Control: no-store", "Content-Security-Policy: default-src 'self'"],
      found: "Authenticated response is marked no-store, so shared caches will not keep it.",
      fix: "Nothing to change. Keep no-store on every response that depends on a session."
    },
    {
      method: "WS", path: "/ws/telemetry", status: 101, level: "ws", tag: "WS · frame", w: 2,
      req: ["Host: lab.example", "Upgrade: websocket", "Origin: https://lab.example", "Sec-WebSocket-Version: 13"],
      res: ["Upgrade: websocket", "Sec-WebSocket-Accept: <redacted>"],
      found: "WebSocket upgrade accepted from the same origin.",
      fix: "Check the Origin header on every upgrade and require an authenticated session before the handshake."
    },
    {
      method: "GET", path: "/dashboard", status: 200, level: "warn", tag: "WARN · missing-csp", w: 2,
      req: ["Host: lab.example", "Accept: text/html"],
      res: ["Content-Type: text/html; charset=utf-8", "X-Frame-Options: DENY", "(no Content-Security-Policy header)"],
      found: "The HTML response ships without a Content-Security-Policy header.",
      fix: "Add a CSP such as default-src 'self' with nonces for scripts, then tighten it with report-only first.",
      link: { href: "/projects/laravel-secure-baseline/", text: "See laravel-secure-baseline →" }
    },
    {
      method: "GET", path: "/graphql", status: 200, level: "warn", tag: "WARN · cors-*", w: 2,
      req: ["Host: api.lab.example", "Origin: https://app.lab.example", "Content-Type: application/json"],
      res: ["Access-Control-Allow-Origin: *", "Access-Control-Allow-Credentials: true", "Content-Type: application/json"],
      found: "The API answers with Access-Control-Allow-Origin: * while also allowing credentials.",
      fix: "Reflect only an explicit allow-list of origins and send Vary: Origin.",
      link: { href: "/projects/int3rceptor/", text: "Inspect headers with int3rceptor →" }
    },
    {
      method: "PUT", path: "/api/v2/roles", status: 403, level: "warn", tag: "WARN · verbose-403", w: 1,
      req: ["Host: lab.example", "Cookie: sid=<redacted>", "Content-Type: application/json"],
      res: ["Content-Type: application/json", "X-Required-Role: admin", "{\"error\":\"role check failed in policy.rb:88\"}"],
      found: "The denial leaks the required role and an internal file reference.",
      fix: "Return a generic 403 body and keep policy details in server logs only."
    },
    {
      method: "POST", path: "/oauth/token", status: 401, level: "alert", tag: "ALERT · jwt-none", w: 2,
      req: ["Host: lab.example", "Authorization: Bearer <jwt alg=none, signature empty>", "Content-Type: application/x-www-form-urlencoded"],
      res: ["Content-Type: application/json", "{\"error\":\"invalid_token\"}"],
      found: "A token with alg=none and an empty signature reached the token endpoint.",
      fix: "Pin the accepted algorithms on verification and reject none and any unexpected alg.",
      link: { href: "/projects/int3rceptor/", text: "Replay and inspect with int3rceptor →" }
    },
    {
      method: "GET", path: "/api/v2/export?access_token=<redacted>", status: 200, level: "alert", tag: "ALERT · token-in-url", w: 2,
      req: ["Host: lab.example", "Accept: text/csv", "Referer: https://lab.example/reports"],
      res: ["Content-Type: text/csv", "Referrer-Policy: no-referrer-when-downgrade"],
      found: "A bearer token travels in the query string, where it ends up in logs, history and Referer headers.",
      fix: "Send tokens in the Authorization header, set Referrer-Policy: no-referrer, and rotate any token that was logged.",
      link: { href: "/projects/int3rceptor/", text: "Spot leaked tokens with int3rceptor →" }
    },
    {
      method: "GET", path: "/api/v2/roles", status: 500, level: "alert", tag: "ALERT · stack-trace", w: 1,
      req: ["Host: lab.example", "Cookie: sid=<redacted>", "Accept: application/json"],
      res: ["Content-Type: text/html", "(HTML error page with a stack trace and framework version)"],
      found: "A server error returns a stack trace and framework details.",
      fix: "Turn off debug output in production and return a generic error page with a request id.",
      link: { href: "/projects/laravel-secure-baseline/", text: "See laravel-secure-baseline →" }
    }
  ];

  var wt = {
    seq: 0,
    log: [],
    view: [],
    paused: false,
    filter: "all",
    selected: null,
    timer: null,
    root: null,
    rows: null,
    inspect: null,
    scope: null,
    pauseBtn: null,
    listeners: []
  };
  var WT_LOG_MAX = 60;
  var WT_ROWS = 5;
  var WT_TICK = 1700;

  function wtPad(n) {
    n = String(n);
    while (n.length < 2) n = "0" + n;
    return "#" + n;
  }

  function wtId(ev) { return wtPad(ev.id); }

  function wtFinding(ev) { return ev.level === "warn" || ev.level === "alert"; }

  function wtPick() {
    var total = 0;
    WT_TEMPLATES.forEach(function (t) { total += t.w; });
    var r = Math.random() * total;
    for (var i = 0; i < WT_TEMPLATES.length; i++) {
      r -= WT_TEMPLATES[i].w;
      if (r <= 0) return WT_TEMPLATES[i];
    }
    return WT_TEMPLATES[0];
  }

  function wtMake(tpl) {
    tpl = tpl || wtPick();
    wt.seq += 1;
    var base = tpl.status >= 500 ? 180 : (tpl.method === "WS" ? 8 : 12);
    var ev = {
      id: wt.seq,
      method: tpl.method,
      path: tpl.path,
      status: tpl.status,
      ms: Math.round(base + Math.random() * (tpl.status >= 500 ? 260 : 70)),
      level: tpl.level,
      tag: tpl.tag,
      req: tpl.req,
      res: tpl.res,
      found: tpl.found,
      fix: tpl.fix,
      link: tpl.link || null
    };
    wt.log.push(ev);
    if (wt.log.length > WT_LOG_MAX) wt.log.shift();
    return ev;
  }

  function wtById(id) {
    for (var i = wt.log.length - 1; i >= 0; i--) if (wt.log[i].id === id) return wt.log[i];
    return null;
  }

  function wtSeed() {
    if (wt.log.length) return;
    // Fixed opening set so the strip always starts with a readable mix.
    [2, 4, 6, 9, 0].forEach(function (i) { wtMake(WT_TEMPLATES[i]); });
  }

  function wtState() {
    if (reduceMotion) return "static";
    return wt.paused ? "paused" : "live";
  }

  function wtNotify() {
    wt.listeners.forEach(function (fn) { fn(); });
  }

  function wtVisible() {
    var list = wt.filter === "alerts" ? wt.log.filter(wtFinding) : wt.log;
    return list.slice(-WT_ROWS);
  }

  function wtCell(tag, cls, text) {
    var el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  }

  function wtPill(ev) {
    var p = wtCell("span", "wiretap-pill", ev.tag);
    p.setAttribute("data-level", ev.level);
    return p;
  }

  function wtRenderRows(freshId) {
    if (!wt.rows) return;
    var list = wtVisible();
    wt.view = list;
    while (wt.rows.firstChild) wt.rows.removeChild(wt.rows.firstChild);
    if (!list.length) {
      var empty = wtCell("li", "wiretap-empty", "No findings in the recent window yet. Press Burst to add events.");
      wt.rows.appendChild(empty);
      return;
    }
    list.forEach(function (ev) {
      var li = document.createElement("li");
      li.className = "wiretap-item";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wiretap-row" + (ev.id === freshId && !reduceMotion ? " is-new" : "");
      btn.setAttribute("data-id", String(ev.id));
      btn.setAttribute("aria-expanded", wt.selected === ev.id ? "true" : "false");
      btn.setAttribute("aria-controls", "wiretap-inspect");
      btn.setAttribute("aria-label", wtId(ev) + " " + ev.method + " " + ev.path + ", status " + ev.status + ", " + ev.ms + " ms, " + ev.tag + ". Inspect");
      var st = wtCell("span", "wiretap-status", String(ev.status));
      st.setAttribute("data-s", String(ev.status));
      var m = wtCell("span", "wiretap-method", ev.method);
      m.setAttribute("data-m", ev.method);
      btn.appendChild(wtCell("span", "wiretap-id-cell", wtId(ev)));
      btn.appendChild(m);
      btn.appendChild(wtCell("span", "wiretap-path", ev.path));
      btn.appendChild(st);
      btn.appendChild(wtCell("span", "wiretap-ms", ev.ms + " ms"));
      btn.appendChild(wtPill(ev));
      li.appendChild(btn);
      wt.rows.appendChild(li);
    });
  }

  function wtHeadBlock(title, first, headers) {
    var wrap = document.createElement("div");
    wrap.appendChild(wtCell("h3", "", title));
    var pre = document.createElement("pre");
    pre.textContent = [first].concat(headers).join("\n");
    wrap.appendChild(pre);
    return wrap;
  }

  function wtRenderInspect() {
    if (!wt.inspect) return;
    var ev = wt.selected != null ? wtById(wt.selected) : null;
    while (wt.inspect.firstChild) wt.inspect.removeChild(wt.inspect.firstChild);
    if (!ev) {
      wt.inspect.hidden = true;
      return;
    }
    wt.inspect.hidden = false;
    var head = document.createElement("div");
    head.className = "wiretap-inspect-head";
    var title = document.createElement("div");
    title.className = "wiretap-inspect-title";
    title.appendChild(wtCell("span", "wiretap-id-cell", wtId(ev)));
    var m = wtCell("span", "wiretap-method", ev.method);
    m.setAttribute("data-m", ev.method);
    title.appendChild(m);
    title.appendChild(wtCell("b", "", ev.path));
    var st = wtCell("span", "wiretap-status", String(ev.status));
    st.setAttribute("data-s", String(ev.status));
    title.appendChild(st);
    title.appendChild(wtCell("span", "wiretap-ms", ev.ms + " ms"));
    title.appendChild(wtPill(ev));
    head.appendChild(title);
    var close = wtCell("button", "wiretap-inspect-close", "Close");
    close.type = "button";
    close.setAttribute("aria-label", "Close inspector");
    close.addEventListener("click", function () { wtSelect(null, true); });
    head.appendChild(close);
    wt.inspect.appendChild(head);

    var heads = document.createElement("div");
    heads.className = "wiretap-heads";
    heads.appendChild(wtHeadBlock("Request", ev.method + " " + ev.path + " HTTP/1.1", ev.req));
    heads.appendChild(wtHeadBlock("Response", "HTTP/1.1 " + ev.status, ev.res));
    wt.inspect.appendChild(heads);

    var finding = document.createElement("div");
    finding.className = "wiretap-finding";
    finding.setAttribute("data-level", ev.level);
    finding.appendChild(wtCell("h3", "", "Defensive finding"));
    var f1 = document.createElement("p");
    f1.appendChild(wtCell("strong", "", "Detected: "));
    f1.appendChild(document.createTextNode(ev.found));
    var f2 = document.createElement("p");
    f2.appendChild(wtCell("strong", "", "Harden: "));
    f2.appendChild(document.createTextNode(ev.fix));
    finding.appendChild(f1);
    finding.appendChild(f2);
    if (ev.link) {
      var a = document.createElement("a");
      a.href = ev.link.href;
      a.textContent = ev.link.text;
      finding.appendChild(a);
    }
    wt.inspect.appendChild(finding);
  }

  function wtSelect(id, focusRow) {
    wt.selected = id;
    wtRenderRows();
    wtRenderInspect();
    if (focusRow && wt.rows) {
      var target = id != null ? wt.rows.querySelector('[data-id="' + id + '"]') : null;
      if (!target) target = wt.rows.querySelector(".wiretap-row");
      if (target) target.focus();
    }
  }

  function wtDrawScope() {
    var c = wt.scope;
    if (!c || !c.getContext) return;
    var rect = c.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    var ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var data = wt.log.slice(-32);
    if (!data.length) return;
    var css = window.getComputedStyle(document.documentElement);
    function col(name, fallback) {
      var v = css.getPropertyValue(name).trim();
      return v || fallback;
    }
    var max = 60;
    data.forEach(function (ev) { if (ev.ms > max) max = ev.ms; });
    var step = w / Math.max(data.length - 1, 1);
    var padY = 5;
    function y(ms) { return h - padY - (ms / max) * (h - padY * 2); }
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    for (var i = 1; i < data.length; i++) {
      var a = data[i - 1];
      var b = data[i];
      var level = a.level === "alert" || b.level === "alert" ? "alert" : (a.level === "warn" || b.level === "warn" ? "warn" : "ok");
      ctx.strokeStyle = level === "alert" ? col("--red", "#f05") : (level === "warn" ? col("--magenta", "#d4f") : col("--cyan", "#0fc"));
      ctx.beginPath();
      ctx.moveTo((i - 1) * step, y(a.ms));
      ctx.lineTo(i * step, y(b.ms));
      ctx.stroke();
    }
    data.forEach(function (ev, i) {
      if (ev.level !== "alert" && ev.level !== "warn") return;
      ctx.fillStyle = ev.level === "alert" ? col("--red", "#f05") : col("--magenta", "#d4f");
      ctx.beginPath();
      ctx.arc(i * step, y(ev.ms), 2.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function wtSyncControls() {
    if (!wt.root) return;
    wt.root.setAttribute("data-state", wtState());
    if (wt.pauseBtn) {
      wt.pauseBtn.textContent = wt.paused ? "Resume" : "Pause";
      wt.pauseBtn.setAttribute("aria-pressed", wt.paused ? "true" : "false");
      if (reduceMotion) {
        wt.pauseBtn.disabled = true;
        wt.pauseBtn.title = "Reduced motion is on, so the stream does not auto-scroll";
      }
    }
    wt.root.querySelectorAll("[data-wt-filter]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-wt-filter") === wt.filter ? "true" : "false");
    });
  }

  function wtRefresh(freshId) {
    wtRenderRows(freshId);
    wtRenderInspect();
    wtDrawScope();
    wtSyncControls();
  }

  function wtStopTimer() {
    if (wt.timer) { window.clearInterval(wt.timer); wt.timer = null; }
  }

  function wtSchedule() {
    wtStopTimer();
    if (!wt.root || reduceMotion || wt.paused || document.hidden) return;
    wt.timer = window.setInterval(function () {
      var ev = wtMake();
      wtRefresh(ev.id);
    }, WT_TICK);
  }

  function wtSetPaused(paused) {
    wt.paused = !!paused;
    wtSchedule();
    wtSyncControls();
  }

  function wtBurst(n) {
    var last = null;
    for (var i = 0; i < n; i++) last = wtMake();
    wtRefresh(last && last.id);
    return last;
  }

  function initWiretap() {
    wtSeed();
    var root = document.getElementById("live-wiretap");
    if (!root) return;
    wt.root = root;
    wt.rows = document.getElementById("wiretap-rows");
    wt.inspect = document.getElementById("wiretap-inspect");
    wt.scope = document.getElementById("wiretap-scope");
    wt.pauseBtn = root.querySelector("[data-wt-pause]");

    if (wt.pauseBtn) {
      wt.pauseBtn.addEventListener("click", function () { wtSetPaused(!wt.paused); });
    }
    root.querySelectorAll("[data-wt-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        wt.filter = b.getAttribute("data-wt-filter") === "alerts" ? "alerts" : "all";
        wtRefresh();
      });
    });
    var burst = root.querySelector("[data-wt-burst]");
    if (burst) burst.addEventListener("click", function () { wtBurst(3); });

    if (wt.rows) {
      wt.rows.addEventListener("click", function (e) {
        var btn = e.target.closest && e.target.closest(".wiretap-row");
        if (!btn) return;
        var id = parseInt(btn.getAttribute("data-id"), 10);
        wtSelect(wt.selected === id ? null : id);
      });
      wt.rows.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        var btns = Array.prototype.slice.call(wt.rows.querySelectorAll(".wiretap-row"));
        var i = btns.indexOf(document.activeElement);
        if (i === -1) return;
        e.preventDefault();
        var next = e.key === "ArrowDown" ? Math.min(btns.length - 1, i + 1) : Math.max(0, i - 1);
        btns[next].focus();
      });
    }
    if (wt.inspect) {
      wt.inspect.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && wt.selected != null) wtSelect(null, true);
      });
    }

    wt.listeners.push(function () { wtRefresh(); });
    themeListeners.push(function () { wtDrawScope(); });
    window.addEventListener("resize", function () { wtDrawScope(); });
    document.addEventListener("visibilitychange", function () { wtSchedule(); });

    wtRefresh();
    wtSchedule();
  }

  function boot() {
    initPageTerminal();
    initDock();
    initTelemetry();
    initFooterTop();
    initSpotlight();
    initCanvas();
    initWiretap();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
