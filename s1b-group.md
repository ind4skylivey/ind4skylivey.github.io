---
layout: default
title: "S1b Gr0up"
permalink: /s1b-group/
---

{%- comment -%} Banner art: change this one name to swap it (expects NAME.webp, NAME-1200.webp and NAME.jpg in assets/media). {%- endcomment -%}
{%- assign banner = "s1b-banner-v4" %}
<div class="reveal">
  <picture>
    <source type="image/webp" srcset="/assets/media/{{ banner }}-1200.webp 1200w, /assets/media/{{ banner }}.webp 2400w" sizes="(max-width: 1136px) 100vw, 1072px">
    <img src="/assets/media/{{ banner }}.jpg" width="2400" height="800" alt="S1BGr0up.inc" decoding="async" style="display: block; width: 100%; height: auto; border-radius: 18px; border: 1px solid var(--border); box-shadow: 0 0 40px rgba(255, 0, 85, 0.15); margin-bottom: 40px;">
  </picture>
</div>

<section class="hero hero--synth reveal">
  <div class="hero-kicker">S1BGr0up.inc · Hidden Operations Division</div>
  <h1 class="glitch-hover" data-text="We operate where the code ends.">We operate where the code ends.</h1>
  <p class="hero-sub">
    S1b Gr0up is an ethical intelligence collective dedicated to securing the unseen. We build offensive tools to strengthen defensive realities.
  </p>
  <div class="hero-inline">
    <span>// authorized access only</span>
    <span class="cursor"></span>
  </div>
</section>

<section class="section reveal">
  <div class="section-header">
    <div>
      <h2 style="color: var(--red-team);">Mission & Ethics</h2>
      <p class="section-sub">Why we do what we do.</p>
    </div>
    <span class="pill">Ethical Hacking · Zero Trust</span>
  </div>
  <div class="grid">
    <div class="card glass-panel">
      {% include chamfer-frame.html %}
      <h3>The Mission</h3>
      <p>To demystify the "black box" of modern infrastructure. We believe that true security comes from understanding the attack surface better than the adversary.</p>
    </div>
    <div class="card glass-panel">
      {% include chamfer-frame.html %}
      <h3>Our Ethics</h3>
      <p><strong>Knowledge is neutral; intent is everything.</strong> We operate strictly within authorized boundaries, using advanced offensive techniques solely to expose vulnerabilities before they can be exploited maliciously.</p>
    </div>
  </div>
</section>

<section class="section reveal">
  <div class="section-header">
    <div>
      <h2>Classified Tooling</h2>
      <p class="section-sub">Advanced weaponry for authorized engagements only.</p>
    </div>
  </div>

  <div class="card glass-panel" style="border-color: rgba(0, 242, 195, 0.4);">
      {% include chamfer-frame.html %}
    <div class="feature-content">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 class="glitch-hover" data-text="Int3rceptor" style="margin: 0; font-size: 24px; color: var(--accent-2);">Int3rceptor</h3>
        <span class="pill" style="border-color: var(--accent-2); color: var(--accent-2);">PUBLIC RELEASE</span>
      </div>
      <p style="margin-bottom: 24px;">
        <strong>Int3rceptor</strong> is a Rust-powered HTTP/HTTPS intercepting proxy designed for penetration testing. It serves as a modern, performance-focused alternative to traditional tools, featuring a Vue.js UI for real-time traffic analysis.
      </p>
      <div class="grid" style="margin-top: 0; margin-bottom: 24px;">
        <div>
           <strong style="color: var(--text);">Core Engine</strong>
           <p style="font-size: 13px;">High-performance Rust backend (Tokio, Hyper, Axum).</p>
        </div>
        <div>
           <strong style="color: var(--text);">Interface</strong>
           <p style="font-size: 13px;">Modern Vue.js + TypeScript frontend.</p>
        </div>
      </div>
      <a class="btn btn-outline" href="https://github.com/S1b-Team/int3rceptor" target="_blank">Access Repository</a>
    </div>
  </div>

  <div class="card" style="margin-top: 24px; opacity: 0.7;">
      {% include chamfer-frame.html %}
    <h3>Other Private Assets</h3>
    <p>
      We maintain a suite of specialized tools kept private to prevent misuse. These include advanced fuzzers, custom exploit kits, and OSINT aggregators designed for high-value target analysis.
    </p>
    <p style="margin-top: 12px; font-style: italic; color: var(--red-team);">"Some doors are best left locked until you have the right key."</p>
  </div>
</section>
