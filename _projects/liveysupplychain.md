---
title: "Livey Supply Chain"
description: Composer supply chain security toolkit with LiveyScore v3 multi-vector scoring. Offline-first, YAML policies, threat detection (typosquatting, malicious scripts, binary payloads). CI/CD integration.
layout: project
repo: "https://github.com/ind4skylivey/LiveySupplyChain"
private: true
featured: false
status: active
tags:
  - Python
  - PHP
  - Composer
  - Security
  - Supply Chain
  - DevSecOps
  - Policy Engine
case_id: "CASE-004"
rank: 4
category: "supply chain"
problem: "composer install trusts every package and its install scripts by default."
approach: "An offline-first scanner with LiveyScore multi-vector scoring and YAML policies that flags typosquats, malicious scripts and binary payloads in CI."
evidence: "Research note on Laravel supply-chain defense. Private repos, demo on request."
evidence_links:
  - label: "Research note"
    url: "/research/laravel-supply-chain-defense/"
companion:
  title: "Laravel Secure Baseline"
  url: "/projects/laravel-secure-baseline/"
  note: "checks the app's own config before it ships"
thumb: "/assets/media/cases/case-supply-chain.webp"
thumb_alt: "Chain of packages with a verified seal and one broken magenta link"
case_tags: ["PHP", "Composer", "CI"]
---
