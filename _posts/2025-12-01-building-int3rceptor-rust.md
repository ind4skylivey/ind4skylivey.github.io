---
layout: default
title: "Building Int3rceptor: Why I Built My Own Proxy"
date: 2025-12-01 12:00:00 +0000
categories: [Rust, DevOps, Performance]
---

# Building Int3rceptor: Why I Built My Own Proxy

I wrote before that it started in the middle of an engagement: the proxy I was testing through kept getting in the way — heavy, slow, closed. This post is the other half of that sentence. Why build my own, when public and commercial proxies were already there?

Because the question stopped being "which proxy should I use?" and became "what would a proxy look like if quality were designed in from the first line?" I didn't want one more tool on a crowded shelf. I wanted to hold a proxy to a bar I couldn't get from the tools already on hand. This post is about that bar, and what it looks like in the code.

## What I mean by quality

For a proxy I depend on during an engagement, quality isn't a feature list. It's a set of promises the tool has to keep when things get ugly:

- Memory stays bounded, no matter how long the session runs or how noisy the target is.
- HTTPS and WebSockets are handled for real, not treated as edge cases.
- Captured traffic, which often carries credentials and tokens, is stored with care.
- Anything the proxy can start, it can stop cleanly.
- I can read what the tool does, and its own build process holds up.

Those are the things I went looking for, and the things I ended up building around.

## One path through the proxy

Quality starts with knowing exactly what happens to every request. In Int3rceptor, the path is short and explicit:

<div class="glass-panel reveal" style="padding: 24px; margin: 32px 0;">
<pre class="mermaid">
graph TD
    C[Client / browser] -->|TCP| A[Accept loop: one tokio task per connection]
    A --> H{CONNECT?}
    H -->|HTTP| F[forward_request]
    H -->|CONNECT, TLS MITM on| T[handle_tls_connect: DynamicCertResolver by SNI]
    H -->|CONNECT, no MITM| N[Raw tunnel: copy_bidirectional]
    T --> F
    F --> W{WebSocket upgrade?}
    W -->|yes| WS[forward_websocket via http1_client, ws_proxy relay]
    W -->|no| S{In scope?}
    S -->|no| P[Forward without capture]
    S -->|yes| R[Buffer body, apply request rules]
    R --> I{Intercept queue enabled?}
    I -->|forward / edit| U[Upstream via ConnectionPool]
    I -->|drop| D[403 Forbidden]
    U --> RR[Response rules and passive scan]
    RR --> CAP[capture.push: in-memory ring + encrypted SQLite]
</pre>
</div>

Each accepted connection gets its own Tokio task, and each request carries a tracing span with an id, method and URI, so a problem in the logs can be traced back to the exact request. Shutdown is a first-class path too: the accept loop sits in a `tokio::select!` waiting on a `oneshot` channel, so stopping the proxy is an explicit signal, not a process kill.

If the request is a `CONNECT` and TLS interception is on, the proxy terminates TLS itself. `DynamicCertResolver` picks the certificate from the SNI in the client hello, or falls back to the host from the `CONNECT` line when the client doesn't send one. `CertManager::generate_cert` keeps minted certificates in a `DashMap` keyed by domain, so a host is signed once and reused afterwards. The CA itself is created atomically and refuses mismatched key/cert pairs instead of silently regenerating them. The server offers ALPN `h2` and `http/1.1`, preferring HTTP/2.

## WebSockets are not an afterthought

A WebSocket upgrade needs HTTP/1.1. If the upstream connection negotiates HTTP/2, the `101 Switching Protocols` never happens. So `ConnectionPool` keeps two clients: one that speaks HTTP/1 and HTTP/2, and `http1_client`, which speaks only HTTP/1.1 and is the one used for upgrades.

Once the tunnel is up, `ws_proxy::relay` forwards frames in both directions, and the bytes written to the peer are the original frame. Capture has hard limits: `WsCapture` enforces a maximum payload size, a per-connection frame limit and a global frame limit, evicting the oldest frames FIFO when a limit is reached. A chatty WebSocket can't grow memory without bound.

## The trade-offs I'd rather say out loud

Quality isn't pretending there are no compromises. Two of mine are visible in the code.

The first is buffering. Request and response bodies are collected in full before they're forwarded, so rules, the intercept queue and capture can work on the complete payload. That's why `ProxyBody` is `Full<Bytes>`. It's simple and predictable for inspection and rewriting, but it isn't streaming, and a very large body costs memory. The limit on body size that the configuration exposes applies to the API, not to the proxy path, so this is a boundary I keep in mind.

The second is persistence. `RequestCapture::push` keeps the latest entries in a `VecDeque` capped at 10,000, notifies the live view through a `broadcast` channel, and then writes the entry to SQLite synchronously, with headers and bodies encrypted using AES-256-GCM. Encryption at rest matters for a proxy, because captures hold sensitive data. Doing that write on the request path is a real cost, and it's exactly the kind of thing a benchmark should measure rather than assume.

On plugins, the rule is containment: WASM plugins run in Wasmtime with fuel metering enabled and a budget of 1,000,000 instructions, so a plugin that loops can't hang the proxy.

## A release build with a purpose

The release profile is a deliberate choice:

```toml
[profile.release]
strip = true
opt-level = "z"
lto = true
codegen-units = 1
panic = "abort"
```

`opt-level = "z"` optimizes for size, not raw speed, and the comment in the file says why: smaller binaries, and inlining that makes reverse engineering harder. For a security tool, that's part of quality too. I'd rather be upfront that this profile trades some speed for size than pretend every flag is about going faster.

## Quality is also how the tool is built

A proxy can be well written and still be shipped carelessly. The CI story here is a good example. For a while, the workflows lived in a nested `.github/` directory, and GitHub only runs workflows from the repository root, so they never ran. PR #34 moved CI to the root and got it green. Today the pipeline runs `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, the workspace tests, the frontend tests, type-check and build, and `cargo audit`.

Packaging follows the same idea. The `Dockerfile` is multi-stage, builds the Rust binary and the Vue frontend separately, and runs as a non-root user with a health check on `/health`. And the CLI refuses to expose the API outside loopback unless a token is set, through `check_api_exposure`. A tool that inspects other people's traffic shouldn't quietly open its own control plane to the network.

## What I won't claim

The repository README lists benchmark numbers comparing Int3rceptor with other proxies. I won't repeat them here. There is no `benches/` suite behind them, several of the scripts the benchmark docs mention don't exist, and the throughput script goes out to `httpbin.org` instead of staying on loopback. Until I run a measurement I can reproduce and publish with its method, I won't put a number on it. Being honest about performance is part of the quality I was after.

## Where this leaves me

Building my own proxy didn't mean starting from zero on features. It meant deciding, piece by piece, what "good enough" was allowed to mean: bounded memory, real TLS and WebSocket handling, encrypted captures, clean shutdown, and a build I can trust and inspect.

If you want to see how a session with it actually goes, I wrote about that in [Int3rceptor: What It Is Today, and Where It's Going](/security/rust/proxy/tools/int3rceptor-what-it-is-today-and-where-its-going/). For install and usage, see the [project page](/projects/int3rceptor/).
