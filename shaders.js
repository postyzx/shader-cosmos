/**
 * SHADER COSMOS — Procedural GLSL ES 1.00 Fragment Shaders
 * Compatible with both WebGL2 and WebGL1 contexts across desktop and mobile GPUs.
 */

(function (global) {
  'use strict';

  const VERTEX_SHADER_SOURCE = `
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`.trim();

  /* ------------------------------------------------------------------------
     01. EVENT HORIZON — Gravitational Lensing Black Hole & Accretion Disk
     ------------------------------------------------------------------------ */
  const EVENT_HORIZON_FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_speed;
uniform float u_scale;
uniform float u_hue;
uniform float u_intensity;

const float PI = 3.14159265359;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += amp * noise2(p);
    p = m * p * 2.03 + vec2(11.3, 7.7);
    amp *= 0.5;
  }
  return v;
}

vec3 hueShift(vec3 col, float shift) {
  float angle = shift * 6.2831853;
  vec3 k = vec3(0.57735027);
  float c = cos(angle);
  return col * c + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - c);
}

vec3 acesFilm(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 sampleDeepSpace(vec3 rd) {
  vec3 dir = normalize(rd);
  // Subtle galactic nebula band
  float band = exp(-abs(dir.y + dir.x * 0.25) * 4.2);
  float neb = fbm2(vec2(atan(dir.z, dir.x) * 2.0, dir.y * 5.0));
  vec3 bg = vec3(0.008, 0.012, 0.028) + band * neb * vec3(0.055, 0.035, 0.095);

  // Crisp multi-scale procedural starfield mapped on spherical cells
  vec3 stars = vec3(0.0);
  vec3 cellA = floor(dir * 135.0);
  float rndA = hash13(cellA);
  if (rndA > 0.986) {
    vec3 center = normalize(cellA + 0.5);
    float d = length(dir - center) * 135.0;
    float spark = smoothstep(0.45, 0.0, d) * pow(max((rndA - 0.986) / 0.014, 0.0001), 1.5);
    vec3 tint = mix(vec3(0.68, 0.82, 1.0), vec3(1.0, 0.86, 0.68), hash13(cellA + 7.1));
    stars += tint * spark * 1.9;
  }

  vec3 cellB = floor(dir * 72.0);
  float rndB = hash13(cellB + 19.3);
  if (rndB > 0.992) {
    vec3 center = normalize(cellB + 0.5);
    float d = length(dir - center) * 72.0;
    float spark = smoothstep(0.32, 0.0, d);
    stars += vec3(0.95, 0.97, 1.0) * spark * 1.4;
  }

  return bg + stars;
}

vec3 blackbodyPalette(float temp) {
  // Smooth fiery astrophysical accretion ramp (deep ember -> gold -> white-blue)
  vec3 c1 = vec3(0.36, 0.05, 0.02);
  vec3 c2 = vec3(0.98, 0.34, 0.06);
  vec3 c3 = vec3(1.00, 0.78, 0.38);
  vec3 c4 = vec3(0.94, 0.97, 1.00);
  vec3 col = mix(c1, c2, smoothstep(0.0, 0.35, temp));
  col = mix(col, c3, smoothstep(0.32, 0.72, temp));
  col = mix(col, c4, smoothstep(0.68, 1.0, temp));
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

  // Interactive orbital camera driven by u_mouse
  vec2 m = (u_mouse - 0.5) * 2.0;
  float yaw = m.x * 1.55 + u_time * 0.06;
  float pitch = clamp(0.24 + m.y * 0.68, -0.82, 0.88);
  float camDist = 6.6 / clamp(u_scale, 0.45, 2.6);

  vec3 ro = vec3(
    camDist * cos(pitch) * sin(yaw),
    camDist * sin(pitch),
    camDist * cos(pitch) * cos(yaw)
  );

  vec3 forward = normalize(-ro);
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);

  // Subtle Dutch roll for cinematic gravity framing
  vec2 ruv = rot2(-0.14 + m.x * 0.08) * uv;
  vec3 rd = normalize(forward * 1.65 + right * ruv.x + up * ruv.y);

  vec3 p = ro;
  vec3 accum = vec3(0.0);
  float transmittance = 1.0;
  bool escaped = true;
  float minRadius = 100.0;

  // Null geodesic ray integration around Schwarzschild singularity (r_s = 1.0)
  for (int i = 0; i < 88; i++) {
    float r2 = dot(p, p);
    float r = sqrt(r2);
    minRadius = min(minRadius, r);

    if (r < 0.98) {
      escaped = false;
      break;
    }
    if (r > 18.0) {
      break;
    }

    // Adaptive step shrinks near the accretion plane and photon sphere
    float st = clamp(r * 0.075, 0.045, 0.42);
    if (abs(p.y) < 0.55 && r < 6.0) {
      st = min(st, 0.065);
    }

    // Exact GR light bending term proportional to L^2 / r^5
    vec3 angMom = cross(p, rd);
    float h2 = dot(angMom, angMom);
    float invR5 = 1.0 / max(r2 * r2 * r, 0.001);
    rd = normalize(rd - 1.52 * h2 * p * invR5 * st);

    vec3 nextP = p + rd * st;

    // Volumetric relativistic accretion disk around y = 0
    if (r > 1.42 && r < 5.7) {
      float diskHalfH = 0.065 + 0.042 * (r - 1.42);
      float vertical = exp(-pow(max(abs(p.y) / diskHalfH, 0.0001), 1.7));

      if (vertical > 0.006) {
        // Seamless Keplerian spiral rotation (zero branch-cut seam)
        float omega = 1.35 / pow(max(r, 0.5), 0.72);
        float twist = 2.6 / sqrt(max(r, 0.5)) - u_time * omega;
        vec2 swirlXZ = rot2(twist) * p.xz;

        float n1 = fbm2(swirlXZ * 1.15);
        float n2 = fbm2(swirlXZ * 2.55 - vec2(u_time * 0.25, -u_time * 0.18));
        float rings = 0.55 + 0.45 * sin(r * 7.5 - n1 * 4.2 - u_time * 0.7);
        float radialFade = smoothstep(1.42, 1.78, r) * (1.0 - smoothstep(3.4, 5.65, r));

        float density = vertical * radialFade * rings * smoothstep(0.22, 0.92, n1 * 0.65 + n2 * 0.45);

        // Relativistic Doppler beaming (approaching plasma glows hotter & brighter)
        vec3 tangent = normalize(vec3(-p.z, 0.0, p.x));
        float doppler = clamp(dot(tangent, -rd), -1.0, 1.0);
        float beaming = pow(max(1.0 + 0.44 * doppler, 0.2), 2.1);

        float temp = clamp(1.18 - (r - 1.45) * 0.22 + n2 * 0.24 + doppler * 0.22, 0.0, 1.0);
        vec3 emission = blackbodyPalette(temp) * beaming * (1.25 + 1.5 / max(r - 1.15, 0.25));

        accum += transmittance * emission * density * st * 3.1;
        transmittance *= exp(-density * st * 1.15);
        if (transmittance < 0.015) {
          break;
        }
      }
    }

    // Subtle glowing corona around photon sphere
    float corona = exp(-abs(r - 1.52) * 5.2) * 0.022 * st;
    accum += transmittance * vec3(1.0, 0.68, 0.34) * corona;

    p = nextP;
  }

  vec3 col = accum;

  if (escaped) {
    vec3 bg = sampleDeepSpace(rd);
    // Gravitational Einstein ring highlight for rays grazing the photon sphere
    float ringDelta = max(minRadius - 1.46, 0.0) * 6.5;
    float einsteinRing = exp(-(ringDelta * ringDelta)) * 0.55;
    col += transmittance * (bg + vec3(1.0, 0.84, 0.56) * einsteinRing);
  }

  // Apply interactive hue rotation & intensity exposure
  col = max(hueShift(col, u_hue), vec3(0.0));
  col *= u_intensity * 1.12;

  // Soft vignette & ACES filmic tone mapping
  float vig = 1.0 - dot(uv, uv) * 0.22;
  col *= clamp(vig, 0.45, 1.0);
  col = acesFilm(col);
  col = pow(max(col, vec3(0.0001)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
`.trim();

  /* ------------------------------------------------------------------------
     02. VORONOI PLASMA — Organic Iridescent Cellular Energy Lattice
     ------------------------------------------------------------------------ */
  const VORONOI_PLASMA_FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_speed;
uniform float u_scale;
uniform float u_hue;
uniform float u_intensity;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = m * p * 2.02 + vec2(3.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 spectralIridescence(float t) {
  return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.00, 0.33, 0.67)));
}

vec3 hueShift(vec3 col, float shift) {
  float angle = shift * 6.2831853;
  vec3 k = vec3(0.57735027);
  float c = cos(angle);
  return col * c + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - c);
}

vec3 acesFilm(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Returns vec4(nearestDist, borderDist, cellHash, secondDist)
vec4 voronoiField(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);

  vec2 mg = vec2(0.0);
  vec2 mr = vec2(0.0);
  float md = 8.0;
  float cellId = 0.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 rnd = hash22(n + g);
      vec2 o = 0.5 + 0.44 * sin(t * (0.75 + 0.5 * rnd.x) + 6.2831853 * rnd);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
        cellId = rnd.x;
      }
    }
  }

  // Exact Euclidean distance to Voronoi cell borders
  float edgeDist = 8.0;
  float secondDist = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 rnd = hash22(n + g);
      vec2 o = 0.5 + 0.44 * sin(t * (0.75 + 0.5 * rnd.x) + 6.2831853 * rnd);
      vec2 r = g + o - f;
      float diffSq = dot(mr - r, mr - r);
      if (diffSq > 0.00001) {
        edgeDist = min(edgeDist, dot(0.5 * (mr + r), normalize(r - mr)));
        secondDist = min(secondDist, length(r));
      }
    }
  }

  return vec4(sqrt(md), edgeDist, cellId, secondDist);
}

void main() {
  vec2 minDim = vec2(min(u_resolution.x, u_resolution.y));
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / minDim;
  vec2 mouseUv = (u_mouse * u_resolution - 0.5 * u_resolution.xy) / minDim;

  // Interactive electromagnetic lensing around pointer
  vec2 toMouse = uv - mouseUv;
  float mouseDist = length(toMouse);
  float lens = exp(-mouseDist * 2.8);
  vec2 warpedUv = uv + normalize(toMouse + vec2(0.0001)) * lens * 0.16 * sin(mouseDist * 10.0 - u_time * 3.0);

  // Subtle organic fluid domain distortion
  float t = u_time * 0.85;
  vec2 flow = vec2(
    fbm(warpedUv * 2.1 + vec2(t * 0.18, -t * 0.12)),
    fbm(warpedUv * 2.1 + vec2(-t * 0.14, t * 0.21) + 4.2)
  );
  vec2 p = (warpedUv + (flow - 0.5) * 0.34) * (3.6 * u_scale);

  // Dual-layer Voronoi lattice (primary energetic network + deep parallax layer)
  vec4 v1 = voronoiField(p, t);
  vec4 v2 = voronoiField(p * 1.95 + vec2(t * 0.15, -t * 0.11), t * 1.35);

  float edge1 = v1.y;
  float edge2 = v2.y;

  // Crisp glowing cellular plasma membranes
  float crispVein = exp(-edge1 * 24.0);
  float plasmaHalo = exp(-edge1 * 5.2);
  float subLattice = exp(-edge2 * 18.0) * 0.45;

  // Pulsing energy waves rippling across cell membranes
  float pulseWave = 0.65 + 0.35 * sin(v1.x * 12.0 - u_time * 2.6 + v1.z * 6.2831);
  float internalFlow = fbm(p * 1.8 - vec2(0.0, u_time * 0.35));

  // Deep obsidian-violet chamber interior with bioluminescent core
  float phase = v1.z * 0.65 + internalFlow * 0.45 + u_time * 0.06;
  vec3 iridA = spectralIridescence(phase + 0.12);
  vec3 iridB = spectralIridescence(phase + 0.48 + edge1 * 0.7);

  vec3 chamber = mix(vec3(0.02, 0.025, 0.06), iridA * 0.26, smoothstep(0.0, 0.85, 1.0 - v1.x));
  chamber += iridB * internalFlow * 0.18 * (0.4 + 0.6 * lens);

  // Luminous nucleus glow inside each Voronoi cell
  float nucleus = exp(-v1.x * 6.5) * (0.45 + 0.55 * sin(u_time * 1.8 + v1.z * 18.0));
  vec3 nucleusCol = mix(vec3(0.25, 0.85, 1.0), iridA, 0.55) * nucleus * 0.75;

  // Electric membrane filaments
  vec3 membraneCol = mix(vec3(0.18, 0.75, 1.0), vec3(0.95, 0.35, 0.92), 0.5 + 0.5 * sin(v1.z * 9.0 + u_time * 0.8));
  vec3 hotCore = vec3(0.95, 0.98, 1.0);

  vec3 col = chamber + nucleusCol;
  col += membraneCol * plasmaHalo * (0.95 + 0.85 * lens) * pulseWave;
  col += hotCore * crispVein * (1.25 + 1.1 * lens);
  col += iridB * subLattice * (0.5 + 0.5 * (1.0 - smoothstep(0.0, 0.25, edge1)));

  // Soft electromagnetic flare directly at pointer
  col += mix(vec3(0.4, 0.9, 1.0), iridA, 0.4) * exp(-mouseDist * 5.2) * 0.42;

  col = max(hueShift(col, u_hue), vec3(0.0));
  col *= u_intensity * 1.05;

  // Subtle architectural vignette & tone map
  float vig = 1.0 - dot(uv, uv) * 0.25;
  col *= clamp(vig, 0.42, 1.0);
  col = acesFilm(col);
  col = pow(max(col, vec3(0.0001)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
`.trim();

  /* ------------------------------------------------------------------------
     03. LIQUID MERCURY — Chrome Fluid Domain-Warped fBM Reflections
     ------------------------------------------------------------------------ */
  const LIQUID_MERCURY_FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_speed;
uniform float u_scale;
uniform float u_hue;
uniform float u_intensity;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.52;
  mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += amp * noise2(p);
    p = m * p * 2.02 + vec2(5.2, 1.3);
    amp *= 0.48;
  }
  return v;
}

vec3 hueShift(vec3 col, float shift) {
  float angle = shift * 6.2831853;
  vec3 k = vec3(0.57735027);
  float c = cos(angle);
  return col * c + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - c);
}

vec3 acesFilm(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

float mercuryHeight(vec2 p, vec2 mouseP, float t, out vec2 warpOut) {
  // Nested IQ-style domain warping for silky viscous liquid metal
  vec2 q = vec2(
    fbm(p + vec2(0.0, t * 0.22)),
    fbm(p + vec2(5.2, 1.3) - vec2(t * 0.18, 0.0))
  );

  vec2 r = vec2(
    fbm(p + 3.1 * q + vec2(1.7, 9.2) + 0.16 * t),
    fbm(p + 3.1 * q + vec2(8.3, 2.8) - 0.14 * t)
  );

  warpOut = r;
  float h = fbm(p + 2.4 * r);

  // Interactive fluid capillary ripples radiating from pointer
  float d = length(p - mouseP);
  float ripple = sin(d * 11.0 - t * 4.2) * exp(-d * 1.45) * 0.26;
  float dimple = exp(-d * 2.2) * 0.22;

  return h * 1.15 + ripple + dimple;
}

// Procedural HDR architectural studio environment map for realistic liquid chrome
vec3 sampleStudioEnv(vec3 refl, float t) {
  vec3 r = normalize(refl);
  float y = r.y;

  // Base dark obsidian gallery floor to silver-indigo ceiling gradient
  vec3 floorCol = vec3(0.03, 0.035, 0.055);
  vec3 horizonCol = vec3(0.24, 0.29, 0.38);
  vec3 skyCol = vec3(0.11, 0.14, 0.22);

  vec3 env = mix(floorCol, horizonCol, smoothstep(-0.25, 0.05, y));
  env = mix(env, skyCol, smoothstep(0.05, 0.65, y));

  // Crisp luminous studio softbox strips
  float strip1 = smoothstep(0.84, 0.985, sin(r.x * 3.2 + r.z * 2.1 + t * 0.25) * 0.5 + 0.5) * smoothstep(-0.1, 0.6, y);
  float strip2 = smoothstep(0.88, 0.992, cos(r.y * 5.0 - r.x * 2.6 - t * 0.18) * 0.5 + 0.5);
  float horizonGlow = exp(-abs(y - 0.04) * 14.0);

  env += vec3(0.96, 0.98, 1.00) * strip1 * 2.25;
  env += vec3(0.70, 0.86, 1.00) * strip2 * 1.35;
  env += vec3(0.88, 0.92, 0.98) * horizonGlow * 0.95;

  // Warm bronze counter-reflection accent
  float warmRim = smoothstep(0.4, 0.98, dot(r, normalize(vec3(-0.75, 0.32, 0.55))));
  env += vec3(0.95, 0.72, 0.54) * pow(max(warmRim, 0.0001), 5.0) * 1.2;

  return env;
}

void main() {
  vec2 minDim = vec2(min(u_resolution.x, u_resolution.y));
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / minDim;
  vec2 mouseUv = (u_mouse * u_resolution - 0.5 * u_resolution.xy) / minDim;

  float t = u_time * 0.72;
  float sc = 2.15 * u_scale;
  vec2 p = uv * sc;
  vec2 mouseP = mouseUv * sc;

  vec2 warp;
  float hC = mercuryHeight(p, mouseP, t, warp);

  // Finite-difference surface normal for crisp liquid specular optics
  float eps = 0.012;
  vec2 dummy;
  float hX = mercuryHeight(p + vec2(eps, 0.0), mouseP, t, dummy);
  float hY = mercuryHeight(p + vec2(0.0, eps), mouseP, t, dummy);

  vec3 N = normalize(vec3((hC - hX) / eps * 0.42, (hC - hY) / eps * 0.42, 1.0));
  vec3 V = normalize(vec3(-uv * 0.55, 1.0));
  vec3 R = reflect(-V, N);

  // Sample studio reflections with slight chromatic dispersion across grazing angles
  float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0001, 1.0), 3.6);
  vec3 envR = sampleStudioEnv(R + vec3(0.014, 0.0, 0.0), t);
  vec3 envG = sampleStudioEnv(R, t);
  vec3 envB = sampleStudioEnv(R - vec3(0.014, 0.008, 0.0), t);
  vec3 reflection = vec3(envR.r, envG.g, envB.b);

  // Interactive key light tracking mouse + slow orbit
  vec3 lightDir = normalize(vec3(mouseUv.x * 1.4 + sin(t * 0.5) * 0.4, mouseUv.y * 1.4 + 0.35, 0.9));
  vec3 H = normalize(lightDir + V);
  float specTight = pow(max(dot(N, H), 0.0001), 96.0);
  float specBroad = pow(max(dot(N, H), 0.0001), 14.0);

  // Subtle pearlescent liquid-metal iridescence on steep curvature
  float thinFilmPhase = dot(warp, vec2(1.4, 1.1)) + fresnel * 1.6 + hC * 0.8;
  vec3 irid = 0.5 + 0.5 * cos(6.2831853 * (thinFilmPhase + vec3(0.0, 0.18, 0.38)));

  // Metallic silver-platinum tint with deep shadows in troughs
  float cavity = smoothstep(0.18, 0.95, hC);
  vec3 metalBase = mix(vec3(0.05, 0.06, 0.09), vec3(0.86, 0.90, 0.96), cavity);
  vec3 col = reflection * mix(vec3(0.55, 0.62, 0.72), vec3(1.0), 0.35 + 0.65 * fresnel);
  col = mix(col, col * metalBase * 1.25, 0.32);

  // Subtle iridescent chrome sheen + razor specular glints
  col += irid * fresnel * 0.48;
  col += vec3(0.95, 0.98, 1.0) * (specTight * 1.45 + specBroad * 0.22);

  // Apply hue rotation & intensity
  col = max(hueShift(col, u_hue), vec3(0.0));
  col *= u_intensity * 1.02;

  // Vignette & filmic grade
  float vig = 1.0 - dot(uv, uv) * 0.24;
  col *= clamp(vig, 0.45, 1.0);
  col = acesFilm(col);
  col = pow(max(col, vec3(0.0001)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
`.trim();

  /* ------------------------------------------------------------------------
     04. AURORA RIBBONS — Volumetric Spectral Polar Light Curtains
     ------------------------------------------------------------------------ */
  const AURORA_RIBBONS_FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_speed;
uniform float u_scale;
uniform float u_hue;
uniform float u_intensity;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += amp * noise2(p);
    p = m * p * 2.04 + vec2(4.1, 2.7);
    amp *= 0.5;
  }
  return v;
}

vec3 hueShift(vec3 col, float shift) {
  float angle = shift * 6.2831853;
  vec3 k = vec3(0.57735027);
  float c = cos(angle);
  return col * c + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - c);
}

vec3 acesFilm(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Flowing geomagnetic ribbon density at horizontal sky plane coordinates
float auroraSheet(vec2 p, float t) {
  vec2 q = p;
  q.x += sin(q.y * 0.72 + t * 0.42) * 1.15;
  q.y += cos(q.x * 0.55 - t * 0.34) * 0.65;

  float waveA = sin(q.x * 1.15 + sin(q.y * 1.3 + t * 0.5) * 1.35 + t * 0.25);
  float waveB = sin(q.x * 0.62 - q.y * 0.85 - t * 0.32);

  float ribbonA = exp(-abs(waveA) * 5.8);
  float ribbonB = exp(-abs(waveB) * 4.6) * 0.72;

  // Fine vertical magnetic ray striations
  float rays = 0.55 + 0.45 * noise2(vec2(q.x * 7.5 + t * 0.3, q.y * 2.5));
  float wisps = fbm(q * 1.45 - vec2(t * 0.14, t * 0.08));

  return (ribbonA + ribbonB) * rays * smoothstep(0.18, 0.88, wisps);
}

vec3 renderSkyAndAurora(vec3 rd, float t, float sway) {
  // Arctic midnight sky dome gradient
  float elev = clamp(rd.y, 0.0, 1.0);
  vec3 zenith = vec3(0.008, 0.015, 0.042);
  vec3 horizon = vec3(0.025, 0.072, 0.125);
  vec3 sky = mix(horizon, zenith, pow(max(elev, 0.0001), 0.55));

  // Twinkling polar starfield
  vec2 starUv = rd.xz / (rd.y + 0.35) * 42.0;
  vec2 starCell = floor(starUv);
  vec2 starLocal = fract(starUv) - 0.5;
  float starRnd = hash12(starCell);
  if (starRnd > 0.962) {
    float twinkle = 0.55 + 0.45 * sin(t * 2.6 + starRnd * 80.0);
    float star = smoothstep(0.16, 0.0, length(starLocal)) * twinkle * smoothstep(0.02, 0.24, rd.y);
    sky += mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.8), fract(starRnd * 19.7)) * star * 1.35;
  }

  // Volumetric multi-altitude aurora ray accumulation
  vec3 aurora = vec3(0.0);
  float safeY = max(rd.y, 0.045);

  for (int i = 0; i < 24; i++) {
    float fi = float(i) / 23.0;
    float altitude = 1.25 + fi * 2.15;
    float dist = altitude / safeY;
    vec2 hit = rd.xz * dist * (0.36 * u_scale);
    hit.x += sway * 1.3 + fi * 0.22;
    hit.y -= t * 0.12;

    float dens = auroraSheet(hit, t + fi * 0.16);

    // Distance atmospheric fade so horizon blends softly
    float horizonFade = smoothstep(0.03, 0.19, rd.y) * exp(-dist * 0.055);

    // Authentic oxygen (emerald/cyan) to nitrogen (violet/magenta) vertical spectrum
    vec3 lowCol = vec3(0.08, 0.98, 0.58);
    vec3 midCol = vec3(0.10, 0.78, 0.98);
    vec3 highCol = vec3(0.64, 0.24, 0.96);

    vec3 bandCol = mix(lowCol, midCol, smoothstep(0.0, 0.52, fi));
    bandCol = mix(bandCol, highCol, smoothstep(0.45, 1.0, fi));

    float altProfile = smoothstep(0.0, 0.14, fi) * (1.0 - smoothstep(0.55, 1.0, fi));
    aurora += bandCol * dens * altProfile * horizonFade * 0.23;
  }

  return sky + aurora;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  vec2 m = (u_mouse - 0.5) * 2.0;

  float t = u_time * 0.78;
  float horizonY = -0.20 + m.y * 0.08;

  // Camera ray direction
  vec3 rd = normalize(vec3(uv.x, uv.y - horizonY, 1.15));
  rd.xz = rot2(m.x * 0.32) * rd.xz;

  // Silhouette mountain ridge along the arctic fjord horizon
  float ridgeX = uv.x * 2.4 + m.x * 0.45;
  float ridge = 0.028
    + 0.055 * fbm(vec2(ridgeX * 1.4, 1.7))
    + 0.025 * sin(ridgeX * 2.7 + 1.2) * sin(ridgeX * 0.9);

  vec3 col;
  float relY = uv.y - horizonY;

  if (relY > ridge) {
    // Upper sky & volumetric aurora ribbons
    col = renderSkyAndAurora(rd, t, m.x);
  } else if (relY > 0.0) {
    // Dark silhouetted glacial mountain peaks with subtle rim atmosphere
    vec3 peakBase = vec3(0.008, 0.014, 0.026);
    float rim = exp(-(ridge - relY) * 65.0) * 0.18;
    col = peakBase + vec3(0.08, 0.36, 0.38) * rim;
  } else {
    // Frozen fjord water reflection of the aurora sky
    float depth = max(-relY, 0.005);
    float rippleX = sin(uv.x * 22.0 + t * 1.8 + 1.4 / (depth + 0.08)) * 0.012;
    float rippleY = (noise2(vec2(uv.x * 16.0, 2.2 / (depth + 0.05) - t * 1.6)) - 0.5) * 0.035;

    vec3 reflRd = normalize(vec3(uv.x + rippleX, -relY + rippleY, 1.15));
    reflRd.xz = rot2(m.x * 0.32) * reflRd.xz;

    vec3 reflCol = renderSkyAndAurora(reflRd, t, m.x);
    float fresnel = mix(0.28, 0.74, exp(-depth * 4.5));
    col = mix(vec3(0.006, 0.014, 0.028), reflCol, fresnel);

    // Subtle waterline mist shimmer
    col += vec3(0.08, 0.25, 0.28) * exp(-depth * 32.0) * 0.35;
  }

  // Apply hue rotation & intensity
  col = max(hueShift(col, u_hue), vec3(0.0));
  col *= u_intensity * 1.08;

  // Vignette & filmic tone map
  float vig = 1.0 - dot(uv, uv) * 0.2;
  col *= clamp(vig, 0.5, 1.0);
  col = acesFilm(col);
  col = pow(max(col, vec3(0.0001)), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
`.trim();

  const SHADER_SCENES = [
    {
      id: 'event-horizon',
      index: '01',
      name: 'Event Horizon',
      shortTag: 'Schwarzschild Raymarch',
      swatch: 'linear-gradient(180deg, #fff3c4 0%, #f97316 52%, #3b0764 100%)',
      accent: '#fbbf24',
      description:
        'Null-geodesic gravitational lensing bending background starlight around a Schwarzschild singularity with a Keplerian Doppler-beamed accretion disk.',
      defaults: { speed: 1.0, scale: 1.0, hue: 0.0, intensity: 1.05 },
      fragment: EVENT_HORIZON_FRAG,
    },
    {
      id: 'voronoi-plasma',
      index: '02',
      name: 'Voronoi Plasma',
      shortTag: 'Cellular Lattice Field',
      swatch: 'linear-gradient(180deg, #38bdf8 0%, #c084fc 52%, #ec4899 100%)',
      accent: '#38bdf8',
      description:
        'Dual-scale Euclidean Voronoi distance lattice with luminous F2−F1 energy membranes, thin-film spectral iridescence, and interactive pointer lensing.',
      defaults: { speed: 1.0, scale: 1.0, hue: 0.0, intensity: 1.05 },
      fragment: VORONOI_PLASMA_FRAG,
    },
    {
      id: 'liquid-mercury',
      index: '03',
      name: 'Liquid Mercury',
      shortTag: 'Domain-Warped Chrome',
      swatch: 'linear-gradient(180deg, #f8fafc 0%, #94a3b8 50%, #334155 100%)',
      accent: '#cbd5e1',
      description:
        'Nested domain-warped fractional Brownian motion fluid with analytical surface normals, HDR softbox chrome reflections, Fresnel sheen, and interactive ripples.',
      defaults: { speed: 1.0, scale: 1.0, hue: 0.0, intensity: 1.05 },
      fragment: LIQUID_MERCURY_FRAG,
    },
    {
      id: 'aurora-ribbons',
      index: '04',
      name: 'Aurora Ribbons',
      shortTag: 'Volumetric Sky Curtains',
      swatch: 'linear-gradient(180deg, #a855f7 0%, #22d3ee 48%, #34d399 100%)',
      accent: '#34d399',
      description:
        'Twenty-four stacked volumetric geomagnetic curtains emitting altitude-mapped emerald and violet light above an arctic silhouette and rippled fjord reflection.',
      defaults: { speed: 1.0, scale: 1.0, hue: 0.0, intensity: 1.08 },
      fragment: AURORA_RIBBONS_FRAG,
    },
  ];

  global.SHADER_COSMOS_DATA = {
    VERTEX_SHADER_SOURCE,
    SHADER_SCENES,
  };
})(window);
