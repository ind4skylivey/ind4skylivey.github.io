---
title: "Livey Supply Chain Deep Dive: Scanning Composer Installs Offline-First"
description: "Research notes on Livey Supply Chain, the offline-first scanner that scores packages with LiveyScore and flags typosquats, malicious scripts and binary payloads in CI."
permalink: /research/liveysupplychain-deep-dive/
date: 2026-12-06
tags: [php, composer, supply-chain, ci]
status: draft
published: false
---

# Livey Supply Chain Deep Dive
## Scanning Composer Installs Offline-First

---

<div class="card" style="margin-bottom: 2rem; border-color: rgba(0, 242, 195, 0.3);">
  <div class="tags" style="margin-bottom: 12px;">
    <span class="pill" style="color: #00f2c3; border-color: rgba(0, 242, 195, 0.5);">STATUS: DRAFT</span>
    <span class="pill">PHP</span>
    <span class="pill">Composer</span>
    <span class="pill">Supply Chain</span>
    <span class="pill">CI</span>
  </div>
</div>

> This note is a skeleton. It is not published yet and does not show up in the research index.

## TL;DR

TBD

## Outline

- [ ] Problem space: `composer install` trusts every package and its install scripts by default
- [ ] Offline-first scanning: what we can check without network access
- [ ] LiveyScore multi-vector scoring
- [ ] Detecting typosquats, malicious install scripts and binary payloads
- [ ] YAML policies and CI integration
- [ ] Lessons learned

## Notes

TBD
