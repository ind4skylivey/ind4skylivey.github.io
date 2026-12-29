/* Live HUD + shared terminal engine for the dock and /terminal/. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var isDeck = !!document.querySelector(".site-header");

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
  var COMMANDS = ["help", "ls", "open", "cat", "grep", "whoami", "stack", "s1b", "scan", "clear"];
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
        print([muted(pad("color", 12)), scheme + " (site theme: dark)"]);
        print([muted(pad("motion", 12)), motion]);
        needIndex(function (index) {
          var cases = (index.projects || []).filter(function (p) { return p.case_id; }).length;
          print([muted(pad("index", 12)), cases + " case files · " + (index.projects || []).length + " projects · " + (index.research || []).length + " research notes · " + (index.posts || []).length + " posts"]);
          print([muted(pad("build", 12)), index.generated || "unknown"]);
          print([muted(pad("status", 12)), { text: "ONLINE", cls: "hud-cmd" }]);
        });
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

  function initDock() {
    if (!isDeck) return;
    var nav = document.getElementById("site-nav");
    if (nav) nav.appendChild(makeTermButton("hud-term-desktop"));
    var toggle = document.querySelector(".nav-toggle");
    if (toggle && toggle.parentNode) {
      toggle.parentNode.insertBefore(makeTermButton("hud-term-mobile"), toggle);
    }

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
    text.textContent = routeLabel(window.location.pathname) + " · ONLINE";
    pill.appendChild(dot);
    pill.appendChild(text);
    bottom.appendChild(pill);
  }

  /* ---------- Spotlight ---------- */
  function initSpotlight() {
    if (reduceMotion || !finePointer) return;
    var targets = document.querySelectorAll(".case, .card, .home-stat, .home-hero");
    if (!targets.length) return;
    targets.forEach(function (el) { el.classList.add("hud-spot"); });
    var queued = false;
    var lastEvent = null;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      lastEvent = e;
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        var ev = lastEvent;
        if (!ev) return;
        targets.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (ev.clientX < r.left - 40 || ev.clientX > r.right + 40 || ev.clientY < r.top - 40 || ev.clientY > r.bottom + 40) return;
          el.style.setProperty("--mx", (ev.clientX - r.left) + "px");
          el.style.setProperty("--my", (ev.clientY - r.top) + "px");
        });
      });
    }, { passive: true });
  }

  /* ---------- Canvas signal field ---------- */
  function initCanvas() {
    if (!isDeck || reduceMotion) return;
    var canvas = document.createElement("canvas");
    canvas.id = "hud-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var nodes = [];
    var w = 0, h = 0, dpr = 1;
    var pointer = { x: -9999, y: -9999 };
    var rafId = 0;
    var running = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(18, Math.min(46, Math.round((w * h) / 38000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          r: Math.random() * 1.2 + 0.6,
          hue: Math.random() < 0.7 ? "0, 242, 195" : "217, 70, 239",
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      var i, j, n, m, dx, dy, dist;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -10) n.x = w + 10;
        if (n.x > w + 10) n.x = -10;
        if (n.y < -10) n.y = h + 10;
        if (n.y > h + 10) n.y = -10;
      }
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          m = nodes[j];
          dx = n.x - m.x;
          dy = n.y - m.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            ctx.strokeStyle = "rgba(0, 242, 195," + (0.10 * (1 - dist / 130)).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
        var pdx = n.x - pointer.x;
        var pdy = n.y - pointer.y;
        var pd = Math.sqrt(pdx * pdx + pdy * pdy);
        var near = pd < 180 ? 1 - pd / 180 : 0;
        var pulse = 0.5 + 0.5 * Math.sin(t / 1400 + n.phase);
        ctx.fillStyle = "rgba(" + n.hue + "," + (0.28 + near * 0.45 + pulse * 0.08).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + near * 1.1, 0, Math.PI * 2);
        ctx.fill();
        if (near > 0.15) {
          ctx.strokeStyle = "rgba(" + n.hue + "," + (near * 0.18).toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      rafId = window.requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
    }

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }, { passive: true });
    }
  }

  function boot() {
    initPageTerminal();
    initDock();
    initTelemetry();
    initSpotlight();
    initCanvas();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
