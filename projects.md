---
layout: default
title: "Work"
permalink: /projects/
---

# Work

<p class="section-sub">Security tooling and automation I build and maintain. The case files are the ones worth a closer look.</p>

{% assign cases = site.projects | where_exp: "p", "p.case_id" | sort: "rank" %}
<section class="work-section" aria-labelledby="case-files-title">
  <div class="section-rule">
    <h2 id="case-files-title">Case files</h2>
    <span class="rule" aria-hidden="true"></span>
  </div>
  <div class="cases">
  {% for p in cases %}
    {% include case-card.html project=p %}
  {% endfor %}
  </div>
</section>

{% assign community = site.projects | where: "community", true | sort: "stars" | reverse %}
{% if community.size > 0 %}
<section class="work-section" aria-labelledby="community-title">
  <div class="section-rule">
    <h2 id="community-title">Community tools</h2>
    <span class="rule" aria-hidden="true"></span>
  </div>
  <div class="tools">
  {% for p in community %}
    <a class="tool" href="{{ p.url }}">
      <span class="tool-name">{{ p.title }}</span>
      <span class="tool-desc">{{ p.description | truncatewords: 14 }}</span>
      <span class="tool-meta">
        <span>{{ p.language }}</span>
        <span aria-label="{{ p.stars }} GitHub stars as of {{ p.stars_as_of }}" title="GitHub stars as of {{ p.stars_as_of }}">★ {{ p.stars }}</span>
      </span>
    </a>
  {% endfor %}
  </div>
</section>
{% endif %}

<section class="work-section" aria-labelledby="more-work-title">
  <div class="section-rule">
    <h2 id="more-work-title">More work</h2>
    <span class="rule" aria-hidden="true"></span>
  </div>
<div class="grid">
{% assign sorted = site.projects | sort: 'title' %}
{% for p in sorted %}
  {% unless p.case_id or p.community %}
  <div class="card">
    <h3><a href="{{ p.url }}">{{ p.title }}</a></h3>
    <p>{{ p.description }}</p>
    {% if p.private %}<p><span class="pill">Private repo · demo on request</span></p>{% elsif p.repo %}<p><a href="{{ p.repo }}" target="_blank" rel="noopener">Repository ↗</a></p>{% endif %}
  </div>
  {% endunless %}
{% endfor %}
</div>
</section>
