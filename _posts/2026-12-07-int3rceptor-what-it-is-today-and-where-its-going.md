---
layout: default
title: "Int3rceptor: What It Is Today, and Where It's Going"
date: 2026-12-07 03:00:00 -0300
categories: [Security, Rust, Proxy, Tools]
published: true
---

# Int3rceptor: What It Is Today, and Where It's Going

It started in the middle of an engagement. I was testing through the proxy I had and it kept getting in the way — heavy, slow, closed. At some point I stopped fighting it and decided to build the one I actually wanted. That's what Int3rceptor is: the proxy I wished I had that day.

## A session with it

Today, on main, this is how a session actually goes. You start the proxy, point your browser at it, and the traffic view fills up in real time — requests and responses as they happen, decoded for you, WebSockets included, frames and all. That live view alone changes how you work, because you stop guessing what the app is doing.

When something looks interesting, you send it to the Intruder — Sniper for one parameter at a time, Battering Ram, Pitchfork, Cluster Bomb when you want several positions at once. This is the part I use the most: pick a request, pick a payload list, and let it run while the responses roll in.

For the fiddly stuff, the Repeater: tweak one header, replay, look at the response, tweak again. And when the target is noisy, scope filters and rules keep the view clean — only what you care about, with match/replace policies when you need to rewrite traffic on the fly. Sometimes you don't want to automate at all: the intercept queue lets you forward, drop, or edit each request by hand.

The short version of what works today:

- TLS MITM with dynamically generated certificates
- Live HTTP/HTTPS traffic view with automatic decoding
- WebSocket frame capture, bidirectional
- Intruder with Sniper / Battering Ram / Pitchfork / Cluster Bomb
- Repeater
- Rules and scope
- Intercept queue (forward / drop / edit)
- Live stats over REST and WebSocket

## Under the hood

Three public crates: `interceptor-core` (proxy, TLS/CA, capture, rules, scope, intruder, WebSocket proxy, WASM plugins, metrics), `interceptor-api` (Axum REST + `/ws`), and `interceptor-cli` (the entrypoint: API on 127.0.0.1:3000, proxy on 127.0.0.1:8080). Underneath: Axum on Hyper, rustls + rcgen for the certificates, SQLite via rusqlite, Wasmtime for plugins. The Vue 3 UI talks to the backend over `/api/*` and `/ws`.

The decision I'd defend in any code review is the public/pro split. The rule: the public repo is a fully working product on its own — Intruder, UI, API, live stats — and everything premium lives outside it. It costs real work: Intruder exposes `PayloadSource` and `AttackStrategy` seams behind a `pro` cargo feature, and CI runs two pipelines so a community PR can't silently break them. But it buys the thing I actually care about: the public build never depends on anything closed, and no key material ever touches the public tree.

On licensing: the source is public so you can read it, audit it, and contribute via PRs, but it's a proprietary license — no copying, modifying, distributing, or commercial use without explicit written permission ([LICENSE](https://github.com/S1b-Team/int3rceptor/blob/main/int3rceptor/LICENSE)).

## Stopping is the hard part

The bug that taught me the most wasn't in starting an attack — it was in stopping one.

I cancelled an Intruder run mid-flight and the UI said "stopped", but the engine disagreed. The running state was stuck on after stop. Requests were hanging with no timeout, so they sat there forever. There was a race in the stop path that left state half-updated. And on top of all that, a shutdown delay meant you couldn't restart the attack right away — you'd wait, wondering whether it was actually dead.

Starting is easy. Stopping cleanly is where the real engineering is. Cancellation has to be a first-class path through the engine, not a flag someone checks; every in-flight request has to be accounted for; and shutdown has to be fast enough that "stop and restart" feels instant. That's the bar I now hold every new feature to: anything the proxy can start, it has to be able to stop cleanly.

## Where it's going

- **A desktop app** — a Tauri shell that starts the proxy by itself as a sidecar, with CA onboarding and an updater.
- **The scanner in the UI** — so findings show up without leaving the proxy.
- **The Pro tier** — premium payload packs and attack strategies behind the extension seam, so the project stays sustainable.

For install and usage, see the [project page](/projects/int3rceptor/). For why I built my own proxy and what quality looks like under the hood, read [Building Int3rceptor: Why I Built My Own Proxy](/rust/devops/performance/building-int3rceptor-rust/).

The goal underneath all of it: a serious intercepting proxy with a source-available core and a sustainable Pro tier — and because S1B is my team, I want it to be the front door of the ecosystem. The proxy is where all the traffic goes through. I'd rather that door be ours.
