---
layout: default
title: "About"
permalink: /about/
---

<div>

  <!-- Hero / Bio -->
  <div class="glass-panel reveal" style="padding: 32px; border-radius: 18px; margin-bottom: 40px; display: flex; flex-direction: column; gap: 24px;">
     <div style="border-left: 4px solid var(--red-team); padding-left: 24px;">
       <h1 class="glitch-hover" data-text="Livey // Operator" style="font-size: 36px; margin: 0 0 8px 0;">Livey // Operator</h1>
       <p class="hero-sub" style="margin: 0; color: var(--accent-2); font-family: 'JetBrains Mono', monospace; font-size: 14px;">ARCHITECTING THE UNSEEN. BREAKING THE CLOSED.</p>
     </div>
     <p style="font-size: 16px; line-height: 1.6; max-width: 800px;">
       I am a <strong>security researcher</strong>, open-source builder and founder of S1B Gr0up, blending <span style="color: var(--accent);">offensive security</span>, <span style="color: var(--accent);">reverse engineering</span>, and <span style="color: var(--accent);">automation</span>. I design systems that break closed chains, unlock hardware potential, and give developers leverage in their daily work.
     </p>
  </div>

  <!-- Cross-links -->
  <div class="glass-panel reveal" style="padding: 24px 32px; border-radius: 18px; margin-bottom: 40px; display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between;">
    <p class="section-sub" style="margin: 0;">Research notes and writing live on the deck.</p>
    <div style="display: flex; gap: 24px;">
      <a href="/research/" class="hero-inline" style="font-size: 12px; margin-top: 0;">RESEARCH <span class="cursor"></span></a>
      <a href="/blog/" class="hero-inline" style="font-size: 12px; margin-top: 0;">WRITING <span class="cursor"></span></a>
    </div>
  </div>

  <!-- Stacks and proof -->
  <h2 class="reveal" style="margin-bottom: 8px;">Stacks &amp; proof</h2>
  <p class="section-sub reveal" style="margin-bottom: 24px;">Languages and tools I use in the work below. Each line links to its case file.</p>
  <div class="grid reveal">

     <!-- Offensive tooling -->
     <div class="card">
      {% include chamfer-frame.html %}
        <h3 style="color: var(--red-team);">Offensive tooling</h3>
        <ul class="proof-list">
          <li>
            <a href="/projects/int3rceptor/">Int3rceptor</a>
            <span class="proof-stack">Rust · Vue.js</span>
            <span class="proof-note">HTTP/HTTPS intercepting proxy with repeater and intruder.</span>
          </li>
          <li>
            <a href="/projects/kheprimaat/">KhepriMaat</a>
            <span class="proof-stack">Rust · Tokio</span>
            <span class="proof-note">Recon pipeline chaining Subfinder, HTTPX, Nuclei and SQLMap.</span>
          </li>
        </ul>
     </div>

     <!-- Detection and defense -->
     <div class="card">
      {% include chamfer-frame.html %}
        <h3 style="color: var(--accent);">Detection &amp; defense</h3>
        <ul class="proof-list">
          <li>
            <a href="/projects/winewarden/">WineWarden</a>
            <span class="proof-stack">Rust · Landlock · seccomp</span>
            <span class="proof-note">Sandbox for Windows games running under Wine and Proton.</span>
          </li>
          <li>
            <a href="/projects/mephala/">Mephala</a>
            <span class="proof-stack">Python · FastAPI · Vue.js</span>
            <span class="proof-note">Honeypot with Random Forest and Isolation Forest classifiers.</span>
          </li>
          <li>
            <a href="/projects/liveysupplychain/">Livey Supply Chain</a>
            <span class="proof-stack">Python · PHP · Composer</span>
            <span class="proof-note">Offline-first dependency scanner with YAML policies. <a href="/research/laravel-supply-chain-defense/">Research note</a>.</span>
          </li>
        </ul>
     </div>

     <!-- Community tools -->
     <div class="card">
      {% include chamfer-frame.html %}
        <h3 style="color: var(--accent-2);">Community tools</h3>
        <ul class="proof-list">
          {%- assign community = site.projects | where: "community", true | sort: "stars" | reverse %}
          {%- for p in community %}
          <li>
            <a href="{{ p.url }}">{{ p.title }}</a>
            <span class="proof-stack">{{ p.language }} · ★ {{ p.stars }}</span>
            <span class="proof-note">{{ p.description | truncatewords: 14 }}</span>
          </li>
          {%- endfor %}
        </ul>
        <p class="proof-more"><a href="/projects/">All work →</a></p>
     </div>

  </div>

  <!-- Core Directives -->
  <h2 class="reveal" style="margin-top: 60px; margin-bottom: 24px;">Core Directives</h2>
  <div class="grid reveal">
     <div class="card" style="border-color: rgba(255, 0, 85, 0.3);">
      {% include chamfer-frame.html %}
        <h3>Open Systems</h3>
        <p>Closed systems are a cage. I build tools that break locks and empower users to own their hardware.</p>
     </div>
     <div class="card" style="border-color: rgba(0, 242, 195, 0.3);">
      {% include chamfer-frame.html %}
        <h3>Automation as Amplification</h3>
        <p>Automation shouldn't replace thought; it should remove friction so thought can travel faster.</p>
     </div>
     <div class="card" style="border-color: rgba(217, 70, 239, 0.3);">
      {% include chamfer-frame.html %}
        <h3>Security as Craft</h3>
        <p>Security isn't a checkbox. It's a mindset of constant curiosity and rigorous testing.</p>
     </div>
  </div>

  <!-- Timeline -->
  <h2 class="reveal" style="margin-top: 60px;">Mission Log</h2>
  <div class="timeline reveal">

    <div class="timeline-item">
      <span class="timeline-date">ORIGINS</span>
      <h3 class="timeline-title">Security Research & Red Teaming</h3>
      <p class="timeline-desc">Deep dive into offensive security, reverse engineering, malware analysis, and vulnerability research. The foundation of everything that followed.</p>
    </div>

    <div class="timeline-item">
      <span class="timeline-date">EVOLUTION</span>
      <h3 class="timeline-title">Tool Development & Open Source</h3>
      <p class="timeline-desc">Building security tools, contributing to the community, and refining the craft. Every repo tells a chapter.</p>
    </div>

    <div class="timeline-item">
      <span class="timeline-date">2024 - PRESENT</span>
      <h3 class="timeline-title">Founder & Operator @ S1B Gr0up</h3>
      <p class="timeline-desc">Founded in 2024. Scaling tooling and operations since 2025. Still exploring beyond the barriers that security allows today.</p>
    </div>

    <div class="timeline-item">
      <span class="timeline-date">2026</span>
      <h3 class="timeline-title">Joined Bitflow</h3>
      <p class="timeline-desc">Joined Bitflow, a software company with over a decade of building custom software, real-time apps, SaaS platforms and mobile apps for businesses. Worked on the Laravel/PHP side, focused on application security: hardening authorization and input validation, triaging dependency and supply-chain findings, and adding quality gates to CI.</p>
    </div>

    <div class="timeline-item">
      <span class="timeline-date">ACTIVE FRONTS</span>
      <h3 class="timeline-title"><a href="/research/">Current Research</a></h3>
      <p class="timeline-desc">AI-driven vulnerability detection, hardware-level security bypasses, and next-gen offensive tooling.</p>
    </div>

  </div>

</div>
