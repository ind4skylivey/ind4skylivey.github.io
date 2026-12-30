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

{% assign toolbox = site.projects | where: "section", "toolbox" | sort: "title" %}
{% if toolbox.size > 0 %}
<section class="work-section" aria-labelledby="toolbox-title">
  <div class="section-rule">
    <h2 id="toolbox-title">Toolbox</h2>
    <span class="rule" aria-hidden="true"></span>
  </div>
  <p class="section-sub">Smaller tools from the same work: recon, hardening and lab utilities. Offensive tools are meant for authorized labs and engagements.</p>
  <div class="cases">
  {% for p in toolbox %}
    {% include tool-card.html project=p %}
  {% endfor %}
  </div>
</section>
{% endif %}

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
      {% include chamfer-frame.html %}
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

{% assign sidequests = site.projects | where: "section", "sidequest" | sort: "title" %}
{% if sidequests.size > 0 %}
<section class="work-section" aria-labelledby="side-quests-title">
  <div class="section-rule">
    <h2 id="side-quests-title">Side quests</h2>
    <span class="rule" aria-hidden="true"></span>
  </div>
  <p class="section-sub">Gaming, themes and desktop utilities I build for fun.</p>
<div class="grid">
{% for p in sidequests %}
  <div class="card">
    {% include chamfer-frame.html %}
    <h3><a href="{{ p.url }}">{{ p.title }}</a></h3>
    <p>{{ p.description }}</p>
    {% include project-badges.html project=p %}
    {% unless p.private %}{% if p.repo %}<p><a href="{{ p.repo }}" target="_blank" rel="noopener">Repository ↗</a></p>{% endif %}{% endunless %}
  </div>
{% endfor %}
</div>
</section>
{% endif %}
