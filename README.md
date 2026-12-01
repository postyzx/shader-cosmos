# Shader Cosmos

> Real-time WebGL2 / WebGL1 procedural GLSL fragment shader gallery and interactive uniform playground.

**Live Demo:** [https://harmfuldz-netizen.github.io/shader-cosmos/](https://harmfuldz-netizen.github.io/shader-cosmos/)

---

## Overview

**Shader Cosmos** is a zero-dependency, full-viewport procedural graphics studio crafted with an architectural deep-space glass HUD (`Syne` + `JetBrains Mono`). Every visual scene is synthesized purely in real-time GLSL fragment shaders on the GPU—no textures, no video loops, no build tools, and automatic WebGL2-to-WebGL1 compatibility so it runs smoothly across desktop and mobile browsers.

## Included Procedural Shaders

| # | Scene | Mathematical Model |
|---|-------|--------------------|
| **01** | **Event Horizon** | Raymarched Schwarzschild gravitational lensing, Einstein ring starfield deflection, Keplerian spiral fBM accretion disk, and relativistic Doppler beaming. |
| **02** | **Voronoi Plasma** | Dual-layer animated cellular distance fields (`F2 - F1` luminous membranes), thin-film spectral iridescence, and interactive electromagnetic pointer lensing. |
| **03** | **Liquid Mercury** | Nested domain-warped fractional Brownian motion (`fBM`) heightfield with finite-difference surface normals, HDR studio reflections, Fresnel dispersion, and interactive fluid ripples. |
| **04** | **Aurora Ribbons** | Volumetric stacked-plane magnetic field curtains with altitude-mapped emerald-to-violet emission, starfield sky dome, and glacial lake reflections. |

## Features

- **Hardware-Accelerated WebGL Pipeline** — Fullscreen triangle/quad renderer with automatic WebGL2 / WebGL1 fallback and DPR scaling toggle.
- **Interactive Pointer & Touch (`u_mouse`)** — Smooth damped inertial tracking lets you orbit the black hole, bend cellular plasma, ripple liquid chrome, or sway polar light curtains (plus an `Auto-Orbit` mode).
- **Live Uniform Controls** — Smoothly adjust `Speed`, `Scale / Zoom`, `Color Shift`, and `Intensity` with instant feedback and zero time-jump discontinuities.
- **1-Click 1080p PNG Snapshot Export** — Renders a dedicated true `1920×1080` off-scale GPU frame on demand and downloads a crisp PNG regardless of your current window size.
- **Live GLSL Inspector** — Inspect and copy the exact running fragment shader source directly inside the gallery.
- **Minimal Gallery Controls** — Real-time FPS counter, Pause/Play (`Space`), Shader Switch (`1`–`4`), Randomize (`R`), and Hide HUD (`H`) for distraction-free ambient display.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1` – `4` | Switch active shader scene |
| `Space` | Play / Pause simulation |
| `H` | Hide / Show glass HUD |
| `S` | Export 1080p PNG snapshot |
| `R` | Reset uniform parameters |
| `G` | Open / Close GLSL Source Inspector |

## Run Locally

Zero build step required. Clone the repository and open `index.html` in any modern browser, or serve statically:

```bash
git clone https://github.com/harmfuldz-netizen/shader-cosmos.git
cd shader-cosmos
npx serve .
```

## File Architecture

```text
shader-cosmos/
├── index.html   # Architectural glass HUD layout & semantic controls
├── styles.css   # Deep-space glassmorphism, typography, and responsive layout
├── shaders.js   # Vertex shader + 4 self-contained GLSL ES 1.00 fragment shaders
├── app.js       # WebGL2/WebGL1 engine, uniform loop, FPS telemetry & 1080p exporter
├── README.md    # Documentation
└── LICENSE      # MIT License
```

## License

MIT © 2026 [POSTYZX / harmfuldz-netizen](https://github.com/harmfuldz-netizen)
