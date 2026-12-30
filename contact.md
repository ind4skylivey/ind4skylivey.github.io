---
layout: default
title: "Contact"
permalink: /contact/
---

<div id="contact-main" data-contact-console data-mode="analysis">

  <!-- Header -->
  <div class="section-header reveal" style="margin-bottom: 40px;">
    <div>
      <h1 class="glitch-hover" data-text="Establish Uplink">Establish Uplink</h1>
      <p class="section-sub">Encrypted channels open. Signal strength: 100%.</p>
    </div>
  </div>

  <div class="grid contact-grid">

    <!-- Contact Card -->
    <div class="card reveal contact-comms" data-contact-comms>
      {% include chamfer-frame.html %}
      <div class="comms-head">
        <h2>Direct Comms</h2>
        <span class="comms-profile" data-contact-profile>MALWARE ANALYSIS</span>
      </div>
      <p style="margin-bottom: 24px;">
        Step into a space where development, security, and creative engineering blend together.
        Reach out for collaborations, security audits, or just to share ideas.
      </p>

      <div class="comms-list">
        <div class="comms-row">
          <strong>Email:</strong>
          <a href="mailto:ind4skylivey@proton.me">ind4skylivey@proton.me</a>
          <button type="button" class="contact-control comms-copy" data-copy="ind4skylivey@proton.me" data-copy-label="email address" aria-label="Copy email address" hidden>COPY</button>
        </div>
        <div class="comms-row">
          <strong>GitHub:</strong>
          <a href="https://github.com/ind4skylivey" target="_blank" rel="noopener noreferrer">github.com/ind4skylivey</a>
          <button type="button" class="contact-control comms-copy" data-copy="https://github.com/ind4skylivey" data-copy-label="GitHub link" aria-label="Copy GitHub link" hidden>COPY</button>
        </div>
        <div class="comms-row">
          <strong>Organization:</strong>
          <a href="https://github.com/S1b-Team" target="_blank" rel="noopener noreferrer">S1b Gr0up</a>
          <button type="button" class="contact-control comms-copy" data-copy="https://github.com/S1b-Team" data-copy-label="organization link" aria-label="Copy organization link" hidden>COPY</button>
        </div>
      </div>
      <span class="contact-sr-only" role="status" aria-live="polite" aria-atomic="true" data-copy-status></span>

      <div class="comms-intent">
        <p class="comms-label" id="contact-intent-label">What are we working on?</p>
        <div class="comms-intents" role="group" aria-labelledby="contact-intent-label" data-contact-intents hidden>
          <button type="button" class="contact-control" data-contact-intent="audit" aria-pressed="false">Security Audit</button>
          <button type="button" class="contact-control" data-contact-intent="build" aria-pressed="false">Build / Collab</button>
          <button type="button" class="contact-control" data-contact-intent="research" aria-pressed="false">Research / Idea</button>
        </div>
        <div class="comms-brief" data-contact-brief aria-live="polite" aria-atomic="true" hidden>
          <div class="comms-brief-head"><span>TRANSMISSION BRIEF</span><span data-brief-profile>MALWARE ANALYSIS</span></div>
          <dl>
            <div><dt>Scope</dt><dd data-brief-scope>what you want looked at or built</dd></div>
            <div><dt>Context</dt><dd data-brief-context>why it matters</dd></div>
            <div><dt>Timeline</dt><dd data-brief-timeline>when you need it</dd></div>
          </dl>
        </div>
        <noscript>
          <p style="font-size: 13px;">When you write, include the scope, context / goal, and timeline.</p>
        </noscript>
      </div>

      <div style="margin-top: 24px;">
        <a href="mailto:ind4skylivey@proton.me" class="btn contact-send" data-contact-send aria-describedby="contact-send-hint">
          INITIATE TRANSMISSION
        </a>
        <p id="contact-send-hint" class="comms-send-hint" hidden>Opens your email app with a structured draft.</p>
        <p style="margin-top: 16px; font-size: 13px; color: var(--muted);">
          Or read the research notes first: <a href="/research/" style="color: var(--accent);">/research/</a>
        </p>
      </div>
    </div>

    <!-- Visual / Video -->
    <div class="card reveal contact-uplink" data-contact-uplink data-mode="analysis">
      {% include chamfer-frame.html %}
      <div class="uplink-frame" data-uplink-frame>
        <div class="uplink-head">
          <span>UPLINK · 0x51B</span>
          <span class="uplink-status"><span class="uplink-dot" aria-hidden="true"></span>ONLINE</span>
        </div>
        <div class="uplink-housing">
          <div class="uplink-view">
            <video id="contact-video" class="hover-video" muted loop playsinline preload="none" tabindex="0" width="1280" height="722" poster="/assets/media/contact-poster.webp" aria-label="Anime-style illustration of Livey in a dark hoodie at a keyboard, next to a glowing padlock shield">
              <source data-src="/assets/media/contact-loop.webm" type="video/webm">
              <source data-src="/assets/media/contact-loop.mp4" type="video/mp4">
            </video>
            <div class="uplink-overlay" aria-hidden="true">
              <div class="uplink-hex">
                <svg width="100%" height="100%" focusable="false">
                  <defs><pattern id="uplink-grid" width="24" height="41.569" patternUnits="userSpaceOnUse"><path d="M0.00 -13.86 L12.00 -6.93 L12.00 6.93 L0.00 13.86 L-12.00 6.93 L-12.00 -6.93 Z M24.00 -13.86 L36.00 -6.93 L36.00 6.93 L24.00 13.86 L12.00 6.93 L12.00 -6.93 Z M12.00 6.93 L24.00 13.86 L24.00 27.71 L12.00 34.64 L0.00 27.71 L0.00 13.86 Z M0.00 27.71 L12.00 34.64 L12.00 48.50 L0.00 55.43 L-12.00 48.50 L-12.00 34.64 Z M24.00 27.71 L36.00 34.64 L36.00 48.50 L24.00 55.43 L12.00 48.50 L12.00 34.64 Z M12.00 -34.64 L24.00 -27.71 L24.00 -13.86 L12.00 -6.93 L0.00 -13.86 L0.00 -27.71 Z" fill="none" stroke="currentColor" stroke-width="0.8" /></pattern></defs>
                  <rect width="100%" height="100%" fill="url(#uplink-grid)" />
                </svg>
              </div>
              <span class="uplink-sweep"></span>
              <span class="uplink-burst"></span>
              <span class="uplink-corner uplink-corner--tl"></span>
              <span class="uplink-corner uplink-corner--tr"></span>
              <span class="uplink-corner uplink-corner--bl"></span>
              <span class="uplink-corner uplink-corner--br"></span>
            </div>
          </div>
        </div>
        <div class="uplink-foot">
          <div class="uplink-controls" role="group" aria-label="Artwork display mode">
            <button type="button" data-uplink-mode="analysis" aria-pressed="true" disabled>MALWARE ANALYSIS</button>
            <button type="button" data-uplink-mode="redteam" aria-pressed="false" disabled>RED TEAM</button>
            <button type="button" data-uplink-mode="pentest" aria-pressed="false" disabled>PENTEST</button>
          </div>
          <button type="button" class="uplink-scan" data-uplink-scan aria-label="Scan artwork" disabled><span aria-hidden="true">⌖</span> SCAN</button>
        </div>
      </div>
      <blockquote class="contact-uplink-quote">
        "Every signal carries a story. Reach out — and step into the realm where code, identity, and consciousness intertwine."
      </blockquote>
    </div>

  </div>

  <!-- Interactive Uplink Terminal -->
  <div class="reveal contact-terminal-wrap">
    <section class="terminal-wrapper contact-terminal" data-contact-terminal aria-labelledby="contact-terminal-title">
      {% include chamfer-frame.html %}
      <div class="ct-head">
        <h2 id="contact-terminal-title"><span class="ct-dots" aria-hidden="true"><i></i><i></i><i></i></span>UPLINK TERMINAL</h2>
        <span class="ct-profile" data-contact-profile>MALWARE ANALYSIS</span>
      </div>
      <div class="ct-output" data-terminal-output role="log" aria-label="Uplink terminal output" aria-live="polite" aria-relevant="additions text" aria-atomic="false" tabindex="0">
        <div class="ct-line"><span class="ct-prompt">root@livey:~$</span> ./open_channel.sh --secure</div>
        <div class="ct-line">Establishing handshake... <span class="ct-ok">[OK]</span></div>
        <div class="ct-line">Encryption keys exchanged... <span class="ct-ok">[OK]</span></div>
        <div class="ct-line">Channel ready. Type <span class="ct-accent">help</span> or choose a command below.</div>
      </div>
      <div class="ct-interactive" data-terminal-interactive hidden>
        <div class="ct-commands" role="group" aria-label="Terminal quick commands">
          <button type="button" class="contact-control" data-terminal-command="whoami">whoami</button>
          <button type="button" class="contact-control" data-terminal-command="scope">scope</button>
          <button type="button" class="contact-control" data-terminal-command="links">links</button>
          <button type="button" class="contact-control" data-terminal-command="ping">ping</button>
          <button type="button" class="contact-control" data-terminal-command="help">help</button>
          <button type="button" class="contact-control" data-terminal-command="clear">clear</button>
        </div>
        <form class="ct-form" data-terminal-form autocomplete="off">
          <label class="ct-prompt" for="contact-terminal-input">root@livey:~$</label>
          <input id="contact-terminal-input" type="text" name="command" maxlength="120" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="type a command..." aria-describedby="contact-terminal-hint">
          <button type="submit" class="contact-control ct-run" aria-label="Run terminal command">RUN ↵</button>
        </form>
        <p class="contact-sr-only" id="contact-terminal-hint">Press Enter to run a command. Use the up and down arrow keys to browse previous commands.</p>
      </div>
    </section>
  </div>
</div>

<script src="/assets/js/contact-uplink.js?v=2" defer></script>
