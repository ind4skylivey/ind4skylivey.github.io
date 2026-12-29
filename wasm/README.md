# Signal field (Blood -> WebAssembly)

Interactive background for the site HUD. The simulation is written in Blood and
compiled to a small freestanding wasm32 module. The page loads
`assets/wasm/signal_field.wasm`, steps it once per frame and draws the result
with WebGL2 (Canvas 2D when WebGL2 is unavailable). If the module cannot load,
a light JavaScript version of the same simulation takes over.

## Rebuild

From this folder:

```sh
~/.local/bin/blood build . --target wasm32-unknown-unknown --emit cdylib --release --opt z -o ../assets/wasm/signal_field.wasm
~/.local/bin/blood test
```

The module has no host imports and exports its linear `memory`.

## Exports

| Export | Signature | Purpose |
| --- | --- | --- |
| `init` | `() -> ()` | Seed the particles and reset the header |
| `step` | `(dt, mx, my, active, intensity) -> ()` | Advance the field by `dt` seconds |
| `pulse` | `(px, py) -> ()` | Start a radial pulse at a normalized point |
| `ptr` | `() -> u32` | Byte offset of the shared buffer (`65536`) |
| `count` | `() -> u32` | Particle count (`180`) |
| `stride` | `() -> u32` | Floats per particle (`6`) |
| `header` | `() -> u32` | Floats in the header (`6`) |

`mx`, `my`, `px` and `py` are normalized to `[0, 1]`. `active` is `1` while the
pointer is over the page. `intensity` is `0.5` in `fx low` and `1.2` in `fx neon`.

## Buffer layout

All values are little-endian `f32`, starting at byte `65536`.

Header (6 floats):

| Index | Field | Meaning |
| --- | --- | --- |
| 0 | `time` | Simulation time in seconds |
| 1 | `pulse_x` | Last pulse origin, x |
| 2 | `pulse_y` | Last pulse origin, y |
| 3 | `pulse_age` | Seconds since the last pulse, `-1` when idle |
| 4 | `pulse_strength` | Strength of the active pulse |
| 5 | `intensity` | Last intensity passed to `step` |

Then `count` particles of `stride` floats each:

| Offset | Field | Meaning |
| --- | --- | --- |
| 0 | `x` | Position, `[0, 1)` |
| 1 | `y` | Position, `[0, 1)` |
| 2 | `vx` | Velocity, normalized units per second |
| 3 | `vy` | Velocity, normalized units per second |
| 4 | `energy` | Pulse/pointer energy, `0` to `1.5` |
| 5 | `kind` | `0` cyan, `1` magenta, `2` red |

The stack starts at 1 MiB and grows down, so the buffer at 64 KiB does not
overlap it.
