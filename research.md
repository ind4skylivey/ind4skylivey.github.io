---
layout: default
title: "Research & Security"
permalink: /research/
---

<div class="section-header" style="margin-bottom: 32px;">
  <div>
    <h1 class="glitch-hover" data-text="Research">Research</h1>
    <p class="section-sub">Security research notes, deep dives, and field reports.</p>
  </div>
</div>

<div class="grid">
  {% assign sorted = site.research | sort: 'date' | reverse %}
  {% for r in sorted %}
  <div class="card reveal">
    {% include chamfer-frame.html %}
    <div style="margin-bottom: 12px;">
      <span class="pill" style="border-color: var(--accent-2); color: var(--accent-2);">LOG: {{ r.date | date: "%Y.%m.%d" }}</span>
    </div>

    <h2><a href="{{ r.url }}">{{ r.title }}</a></h2>
    <p>{{ r.description | strip_html | truncate: 120 }}</p>

    <div style="margin-top: 16px;">
      <a href="{{ r.url }}" class="hero-inline" style="font-size: 11px;">
        ACCESS FILE <span class="cursor"></span>
      </a>
    </div>
  </div>
  {% endfor %}
</div>
