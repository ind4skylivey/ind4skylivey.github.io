(function () {
  "use strict";
  var card = document.querySelector("[data-contact-uplink]");
  if (!card || !window.matchMedia) return;

  var frame = card.querySelector("[data-uplink-frame]");
  var scan = card.querySelector("[data-uplink-scan]");
  var modes = card.querySelectorAll("[data-uplink-mode]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var timer = 0;
  var raf = 0;

  function canTilt() {
    return fine.matches && !reduced.matches;
  }

  function reset() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    frame.classList.remove("is-tilting");
    frame.style.transform = "";
  }

  function runScan() {
    if (reduced.matches) {
      card.classList.add("is-scanning");
      return;
    }
    window.clearTimeout(timer);
    card.classList.remove("is-scanning");
    void card.offsetWidth;
    card.classList.add("is-scanning");
    timer = window.setTimeout(function () {
      card.classList.remove("is-scanning");
      timer = 0;
    }, 1150);
  }

  Array.prototype.forEach.call(modes, function (button) {
    button.disabled = false;
    button.addEventListener("click", function () {
      card.setAttribute("data-mode", button.getAttribute("data-uplink-mode"));
      Array.prototype.forEach.call(modes, function (other) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      runScan();
      card.dispatchEvent(new CustomEvent("contact:sync", { detail: { type: "profile" } }));
    });
  });
  scan.disabled = false;
  scan.addEventListener("click", function () {
    card.dispatchEvent(new CustomEvent("contact:sync", { detail: { type: "scan" } }));
    if (reduced.matches && card.classList.contains("is-scanning")) {
      card.classList.remove("is-scanning");
      return;
    }
    runScan();
  });

  frame.addEventListener("pointerenter", function (event) {
    if (event.pointerType === "mouse" && canTilt() && !card.classList.contains("is-scanning")) runScan();
  });
  frame.addEventListener("pointermove", function (event) {
    if (!canTilt() || event.pointerType !== "mouse") return;
    var x = event.clientX;
    var y = event.clientY;
    if (raf) window.cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      if (!canTilt()) return;
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
      var py = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
      frame.classList.add("is-tilting");
      frame.style.transform = "perspective(800px) rotateX(" + ((0.5 - py) * 6).toFixed(2) +
        "deg) rotateY(" + ((px - 0.5) * 6).toFixed(2) + "deg)";
    });
  }, { passive: true });
  frame.addEventListener("pointerleave", reset);
  frame.addEventListener("pointercancel", reset);
  window.addEventListener("blur", reset);

  function sync() {
    reset();
    window.clearTimeout(timer);
    card.classList.remove("is-scanning");
  }
  [reduced, fine].forEach(function (query) {
    if (query.addEventListener) query.addEventListener("change", sync);
    else if (query.addListener) query.addListener(sync);
  });
})();

(function () {
  "use strict";
  var root = document.querySelector("[data-contact-console]");
  var card = document.querySelector("[data-contact-uplink]");
  if (!root || !card) return;

  var output = root.querySelector("[data-terminal-output]");
  var terminal = root.querySelector("[data-contact-terminal]");
  var comms = root.querySelector("[data-contact-comms]");
  var send = root.querySelector("[data-contact-send]");
  var brief = root.querySelector("[data-contact-brief]");
  var form = root.querySelector("[data-terminal-form]");
  var input = root.querySelector("#contact-terminal-input");
  var copyStatus = root.querySelector("[data-copy-status]");
  var reduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var email = "ind4skylivey@proton.me";
  var mode = "analysis";
  var selected = null;
  var history = [];
  var historyIndex = 0;
  var draft = "";
  var audioCtx = null;
  var pulseTimer = 0;

  var profiles = {
    analysis: {
      label: "MALWARE ANALYSIS",
      channel: "defensive analysis",
      scope: "Malware analysis: suspicious files, indicators of compromise, and defensive detection.",
      hint: "Do not attach live malware samples by email."
    },
    redteam: {
      label: "RED TEAM",
      channel: "adversarial scope",
      scope: "Red team: authorized adversary simulation, detection coverage, and defensive response.",
      hint: "Testing requires prior written authorization and an agreed scope."
    },
    pentest: {
      label: "PENTEST",
      channel: "authorized testing",
      scope: "Pentest: authorized application and infrastructure testing, remediation, and hardening.",
      hint: "Testing requires prior written authorization and an agreed scope."
    }
  };
  var intents = {
    audit: {
      label: "Security Audit",
      scope: "The application, website, or system you want audited",
      context: "Your security concerns and the areas you want reviewed",
      timeline: "When you would like to start and receive the findings"
    },
    build: {
      label: "Build / Collab",
      scope: "The tool, website, or project you want to build together",
      context: "Who it is for and what it should do",
      timeline: "Your target start date or delivery date"
    },
    research: {
      label: "Research / Idea",
      scope: "The research topic or idea you want to discuss",
      context: "Relevant notes, public links, or the question you want to explore",
      timeline: "Any date that matters, or just a flexible conversation"
    }
  };
  var general = {
    label: "General Inquiry",
    scope: "What you want looked at or built",
    context: "Why it matters",
    timeline: "When you need it"
  };

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function tick() {
    try {
      if (localStorage.getItem("s1b_sfx") !== "on") return;
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.05);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  function trim() {
    while (output.childElementCount > 100) output.removeChild(output.firstElementChild);
    output.scrollTop = output.scrollHeight;
  }

  function line(text, kind) {
    var el = document.createElement("div");
    el.className = "ct-line" + (kind ? " ct-line--" + kind : "");
    el.textContent = text;
    output.appendChild(el);
    trim();
    return el;
  }

  function linkLine(label, text, href) {
    var el = line("", "");
    el.appendChild(document.createTextNode(label));
    var a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    if (/^https:/.test(href)) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    el.appendChild(a);
    trim();
  }

  function currentBrief() {
    return selected ? intents[selected] : general;
  }

  function updateBrief() {
    var p = profiles[mode];
    var b = currentBrief();
    root.setAttribute("data-mode", mode);
    each(root.querySelectorAll("[data-contact-profile], [data-brief-profile]"), function (el) {
      el.textContent = p.label;
    });
    each(root.querySelectorAll("[data-contact-intent]"), function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-contact-intent") === selected ? "true" : "false");
    });
    root.querySelector("[data-brief-scope]").textContent = b.scope;
    root.querySelector("[data-brief-context]").textContent = b.context;
    root.querySelector("[data-brief-timeline]").textContent = b.timeline;
    var subject = "[" + p.label + "] " + b.label;
    var body = [
      "Hi Livey,",
      "",
      "Intent: " + b.label,
      "Profile: " + p.label,
      "",
      "Scope: " + b.scope,
      "Context / goal: " + b.context,
      "Timeline: " + b.timeline
    ].join("\r\n");
    send.setAttribute("href", "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body));
  }

  function stopPulse() {
    window.clearTimeout(pulseTimer);
    each([comms, terminal, send], function (el) { el.classList.remove("contact-pulse"); });
  }

  function pulse() {
    stopPulse();
    if (reduced && reduced.matches) return;
    void root.offsetWidth;
    each([comms, terminal, send], function (el) { el.classList.add("contact-pulse"); });
    pulseTimer = window.setTimeout(stopPulse, 1200);
  }

  function selectIntent(key) {
    selected = key;
    updateBrief();
    line("[comms] intent selected -> " + intents[key].label, "sync");
    tick();
    pulse();
  }

  each(root.querySelectorAll("[data-contact-intent]"), function (button) {
    button.addEventListener("click", function () {
      selectIntent(button.getAttribute("data-contact-intent"));
    });
  });

  card.addEventListener("contact:sync", function (event) {
    var next = card.getAttribute("data-mode");
    if (Object.prototype.hasOwnProperty.call(profiles, next)) mode = next;
    updateBrief();
    if (event.detail.type === "scan") {
      line("[scan] 0x51B handshake verified · " + profiles[mode].label + " · signal 100%", "sync");
    } else {
      line("[profile] channel switched -> " + profiles[mode].label + " (" + profiles[mode].channel + ")", "sync");
    }
    tick();
    pulse();
  });

  function fallbackCopy(value, trigger) {
    var textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.className = "contact-copy-buffer";
    document.body.appendChild(textarea);
    var copied = false;
    try {
      textarea.focus({ preventScroll: true });
      textarea.select();
      textarea.setSelectionRange(0, value.length);
      copied = document.execCommand("copy");
    } catch (e) {
      copied = false;
    } finally {
      textarea.remove();
      trigger.focus({ preventScroll: true });
    }
    return copied;
  }

  each(root.querySelectorAll("[data-copy]"), function (button) {
    var timer = 0;
    button.addEventListener("click", async function () {
      var value = button.getAttribute("data-copy");
      var label = button.getAttribute("data-copy-label");
      var copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(value);
          copied = true;
        }
      } catch (e) {}
      if (!copied) copied = fallbackCopy(value, button);
      window.clearTimeout(timer);
      button.textContent = copied ? "COPIED ✓" : "COPY FAILED";
      button.classList.toggle("is-copied", copied);
      if (copied) {
        copyStatus.textContent = "Copied " + label + ".";
        tick();
      } else {
        var link = button.parentElement.querySelector("a");
        if (link) {
          var range = document.createRange();
          range.selectNodeContents(link);
          var selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        copyStatus.textContent = "Could not copy " + label + ". The text is selected for manual copying.";
      }
      timer = window.setTimeout(function () {
        button.textContent = "COPY";
        button.classList.remove("is-copied");
        copyStatus.textContent = "";
      }, 1800);
    });
  });

  var commands = {
    whoami: function () {
      line("ind4skylivey // S1b Gr0up");
      line("Active profile: " + profiles[mode].label);
    },
    scope: function () {
      line(profiles[mode].scope);
      if (selected) line("Selected intent: " + intents[selected].label + " - " + intents[selected].scope);
      else line("Available intents: Security Audit | Build / Collab | Research / Idea");
      line(profiles[mode].hint);
    },
    links: function () {
      linkLine("email    ", email, "mailto:" + email);
      linkLine("github   ", "github.com/ind4skylivey", "https://github.com/ind4skylivey");
      linkLine("org      ", "S1b Gr0up", "https://github.com/S1b-Team");
      linkLine("projects ", "/projects/", "/projects/");
      linkLine("research ", "/research/", "/research/");
    },
    ping: function () {
      line("PONG 0x51B // uplink online · signal 100%");
      line("Channel: " + profiles[mode].label + " · ready for transmission");
    },
    help: function () {
      line("Available commands:");
      line("  whoami   show operator identity and active profile");
      line("  scope    show the active profile and contact scope");
      line("  links    list public contact details and pages");
      line("  ping     check the uplink");
      line("  help     show this command list");
      line("  clear    clear the terminal output");
    },
    clear: function () {
      output.replaceChildren();
      copyStatus.textContent = "Terminal cleared.";
      window.setTimeout(function () {
        if (copyStatus.textContent === "Terminal cleared.") copyStatus.textContent = "";
      }, 1800);
    }
  };

  function execute(raw) {
    var value = raw.trim();
    if (!value) return;
    var command = value.toLowerCase();
    history.push(value);
    if (history.length > 50) history.shift();
    historyIndex = history.length;
    draft = "";
    tick();
    if (command === "clear") {
      commands.clear();
      return;
    }
    var echo = line("", "command");
    var prompt = document.createElement("span");
    prompt.className = "ct-prompt";
    prompt.textContent = "root@livey:~$ ";
    echo.appendChild(prompt);
    echo.appendChild(document.createTextNode(value));
    if (Object.prototype.hasOwnProperty.call(commands, command)) commands[command]();
    else line("command not found: " + value + ". Type help for available commands.", "error");
    trim();
  }

  each(root.querySelectorAll("[data-terminal-command]"), function (button) {
    button.addEventListener("click", function () {
      execute(button.getAttribute("data-terminal-command"));
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    execute(input.value);
    input.value = "";
    historyIndex = history.length;
    draft = "";
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (historyIndex === history.length) draft = input.value;
      if (historyIndex > 0) historyIndex--;
      if (history.length) input.value = history[historyIndex];
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIndex < history.length) historyIndex++;
      input.value = historyIndex === history.length ? draft : history[historyIndex];
    }
  });

  if (reduced) {
    var onMotion = function () { if (reduced.matches) stopPulse(); };
    if (reduced.addEventListener) reduced.addEventListener("change", onMotion);
    else if (reduced.addListener) reduced.addListener(onMotion);
  }

  each(root.querySelectorAll("[data-copy], [data-contact-intents], [data-contact-brief], [data-terminal-interactive], #contact-send-hint"), function (el) {
    el.hidden = false;
  });
  updateBrief();
})();
