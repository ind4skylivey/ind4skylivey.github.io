---
layout: default
title: "Home"
permalink: /
home_cases: [CASE-001, CASE-004, CASE-002]
home_research: laravel-supply-chain-defense
---
{%- assign case_projects = site.projects | where_exp: "p", "p.case_id" -%}
{%- assign featured_note = site.research | where: "slug", page.home_research | first -%}

<section class="home-hero" aria-labelledby="home-title">
  <div class="home-hero-text">
    <p class="home-prompt" aria-hidden="true">root@s1b:~$ <span>whoami</span></p>
    <h1 id="home-title">Livey<span class="home-caret" aria-hidden="true">_</span></h1>
    <p class="home-roles"><span>Security Researcher</span><i aria-hidden="true">·</i><span class="sr-only">, </span><wbr><span>Open-Source Builder</span><i aria-hidden="true">·</i><span class="sr-only">, </span><wbr><span>Founder of S1B Gr0up</span></p>
    <p class="home-lead">I build security tooling and automation from an attacker's point of view: intercepting proxies, supply-chain scanners, honeypots and hardened baselines for the stacks I work in every day.</p>
    <div class="home-cta">
      <a class="home-btn home-btn--primary" href="/projects/">View case files</a>
      <a class="home-btn home-btn--ghost" href="/research/">Read research</a>
    </div>
    <div class="hero-master">
      <button type="button" role="switch" aria-checked="false" aria-label="Toggle sound and binary header effects" class="hero-master-switch" id="hero-master-switch" title="Toggle sound and binary header effects">
        <span class="hero-master-housing" aria-hidden="true">
          <span class="hero-master-track">
            <span class="hero-master-mark">I</span>
            <span class="hero-master-thumb"><i></i><i></i><i></i><i></i></span>
          </span>
        </span>
        <span class="hero-master-readout" aria-hidden="true">
          <span class="hero-master-led"></span>
          <span class="hero-master-label">PWR <span class="hero-master-sep">//</span> ♪ + 01</span>
          <span class="hero-master-state">OFF</span>
        </span>
      </button>
    </div>
  </div>
  <div class="home-art home-portrait" data-portrait>
    <picture class="portrait-picture">
      <source srcset="/assets/media/hero-portrait.webp" type="image/webp">
      <img src="/assets/media/hero-portrait.jpg" width="720" height="900" fetchpriority="high" decoding="async" alt="Illustrated portrait of Livey in a hoodie and headphones, holding a glowing padlock, with a magnifying glass over a bug and circuit lines around her">
    </picture>
    <div class="portrait-fx" aria-hidden="true">
      <span class="portrait-sheen"></span>
      <span class="portrait-lock-glow"></span>
      <span class="portrait-ring portrait-ring--one"></span>
      <span class="portrait-ring portrait-ring--two"></span>
      <span class="portrait-scan"></span>
    </div>
    <button type="button" class="portrait-hotspot portrait-hotspot--lock" data-hotspot="lock" aria-label="Lockdown mode: Defensive Labs" aria-controls="portrait-toast">
      <span class="portrait-badge" aria-hidden="true">LOCK</span>
    </button>
    <button type="button" class="portrait-hotspot portrait-hotspot--bug" data-hotspot="bug" aria-label="Trace bug: Wiretap burst and terminal trace" aria-controls="portrait-toast">
      <span class="portrait-badge" aria-hidden="true">TRACE</span>
    </button>
    <div class="portrait-toast-live">
      <div class="portrait-toast" id="portrait-toast" data-portrait-toast aria-live="polite" aria-atomic="true" hidden>
        <div class="portrait-toast-head">
          <span class="portrait-toast-text" data-portrait-message></span>
          <button type="button" class="portrait-toast-close" data-portrait-close aria-label="Dismiss message">&times;</button>
        </div>
        <button type="button" class="portrait-toast-action" data-portrait-action></button>
      </div>
    </div>
  </div>
</section>

<ul class="home-stats" aria-label="At a glance">
  <li class="home-stat">
    <span class="home-stat-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg></span>
    <span><b>{{ case_projects.size }}</b><small>flagship tools</small></span>
  </li>
  <li class="home-stat home-stat--alt">
    <span class="home-stat-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg></span>
    <span><b>{{ site.research.size }}</b><small>research notes</small></span>
  </li>
  <li class="home-stat">
    <span class="home-stat-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/></svg></span>
    <span><b>Rust<em aria-hidden="true">·</em>PHP<em aria-hidden="true">·</em>Py</b><small>main stacks</small></span>
  </li>
  <li class="home-stat home-stat--alt">
    <span class="home-stat-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v11L12 22l-8-4.5v-11z"/><path d="M12 22V12M20 6.5L12 12 4 6.5"/></svg></span>
    <span><b><a href="/s1b-group/">S1B Gr0up</a></b><small>open-source org</small></span>
  </li>
</ul>

{% include ships-marquee.html %}

{% include wiretap.html %}

{% include intent-explorer.html %}

{% include defense-machine.html %}

<section class="home-section" aria-labelledby="home-cases">
  <div class="section-rule">
    <h2 id="home-cases">Case files</h2><span class="rule" aria-hidden="true"></span>
    <a class="home-more" href="/projects/">all work <span aria-hidden="true">→</span></a>
  </div>
  <div class="cases">
    {%- for cid in page.home_cases %}
    {%- assign p = case_projects | where: "case_id", cid | first -%}
    {%- if p %}{% include case-card.html project=p %}{% endif -%}
    {%- endfor %}
  </div>
</section>

{% include ecosystem-radar.html %}

<section class="home-section" aria-labelledby="home-log">
  <h2 id="home-log" class="sr-only">Latest writing and research</h2>
  <ul class="home-log">
    {%- if featured_note %}
    <li><span class="home-log-d">featured</span><a href="{{ featured_note.url }}">{{ featured_note.title }}</a><span class="home-log-t">research</span></li>
    {%- endif %}
    {%- for post in site.posts limit: 2 %}
    <li><time class="home-log-d" datetime="{{ post.date | date: '%Y-%m-%d' }}">{{ post.date | date: "%Y.%m" }}</time><a href="{{ post.url }}">{{ post.title }}</a><span class="home-log-t">writing</span></li>
    {%- endfor %}
  </ul>
</section>
