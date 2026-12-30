---
layout: default
title: "Contact"
permalink: /contact/
---

<div>

  <!-- Header -->
  <div class="section-header reveal" style="margin-bottom: 40px;">
    <div>
      <h1 class="glitch-hover" data-text="Establish Uplink">Establish Uplink</h1>
      <p class="section-sub">Encrypted channels open. Signal strength: 100%.</p>
    </div>
  </div>

  <div class="grid">

    <!-- Contact Card -->
    <div class="card reveal" style="grid-column: span 2;">
      {% include chamfer-frame.html %}
      <h2 style="color: var(--accent-2);">Direct Comms</h2>
      <p style="margin-bottom: 24px;">
        Step into a space where development, security, and creative engineering blend together.
        Reach out for collaborations, security audits, or just to share ideas.
      </p>

      <div class="list-dots">
        <div style="margin-bottom: 12px;">
          <strong style="color: var(--text);">Email:</strong>
          <a href="mailto:ind4skylivey@proton.me" style="color: var(--accent); margin-left: 8px;">ind4skylivey@proton.me</a>
        </div>
        <div style="margin-bottom: 12px;">
          <strong style="color: var(--text);">GitHub:</strong>
          <a href="https://github.com/ind4skylivey" target="_blank" style="color: var(--accent); margin-left: 8px;">github.com/ind4skylivey</a>
        </div>
        <div style="margin-bottom: 12px;">
          <strong style="color: var(--text);">Organization:</strong>
          <a href="https://github.com/S1b-Team" target="_blank" style="color: var(--accent); margin-left: 8px;">S1b Gr0up</a>
        </div>
      </div>

      <div style="margin-top: 32px;">
        <a href="mailto:ind4skylivey@proton.me" class="btn">
          INITIATE TRANSMISSION
        </a>
      </div>

      <div style="margin-top: 24px;">
        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); margin-bottom: 4px;">When you write, include:</p>
        <ul class="list-dots" style="font-size: 14px; margin-top: 4px;">
          <li>Scope: what you want looked at or built</li>
          <li>Context / goal: why it matters</li>
          <li>Timeline: when you need it</li>
        </ul>
        <p style="margin-top: 16px; font-size: 13px; color: var(--muted);">
          Or read the research notes first: <a href="/research/" style="color: var(--accent);">/research/</a>
        </p>
      </div>
    </div>

    <!-- Visual / Video -->
    <div class="glass-panel reveal" style="padding: 12px; border-radius: 18px; display: flex; flex-direction: column; justify-content: center; align-items: center; overflow: hidden;">
      <video id="contact-video" class="hover-video" muted loop playsinline preload="none" tabindex="0" width="1280" height="722" poster="/assets/media/contact-poster.webp" aria-label="Anime-style illustration of Livey in a dark hoodie at a keyboard, next to a glowing padlock shield" style="width: 100%; height: auto; border-radius: 12px; box-shadow: 0 0 20px rgba(255, 0, 85, 0.2);">
        <source data-src="/assets/media/contact-loop.webm" type="video/webm">
        <source data-src="/assets/media/contact-loop.mp4" type="video/mp4">
      </video>
      <blockquote style="font-style: italic; color: var(--muted); border-left: none; padding: 16px 0 0 0; font-size: 13px;">
        "Every signal carries a story. Reach out — and step into the realm where code, identity, and consciousness intertwine."
      </blockquote>
    </div>

  </div>

  <!-- Terminal Decor -->
  <div class="reveal" style="margin-top: 60px;">
    <div class="terminal-wrapper">
      <div class="term-line"><span class="term-cmd">root@livey:~$</span> ./open_channel.sh --secure</div>
      <div class="term-line">Establishing handshake... <span style="color: #0f0;">[OK]</span></div>
      <div class="term-line">Encryption keys exchanged... <span style="color: #0f0;">[OK]</span></div>
      <div class="term-line">Channel ready. Waiting for input...</div>
      <div class="term-line"><span class="cursor">_</span></div>
    </div>
  </div>

</div>
