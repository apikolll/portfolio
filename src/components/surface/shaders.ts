export type ShaderName = "sky" | "material" | "copper" | "letters";

export const vertex = /* glsl */ `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = vec2(uv.x, 1.0 - uv.y); // y runs down the page
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const common = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;

const vec3 INK = vec3(0.030, 0.016, 0.030);

float hash(vec2 p) {
  vec2 q = fract(p * vec2(123.34, 456.21));
  q += dot(q, q + 45.32);
  return fract(q.x * q.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1)
       + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.9);
}
vec3 tone(vec3 c, float exposure) {
  return pow(1.0 - exp(-c * exposure), vec3(0.86));
}
// Height of the dark shore above the horizon. x and the result are in scene heights.
float shore(float x) {
  return 0.010 + 0.016 * fbm(vec2(x * 3.2, 4.0)) + 0.007 * noise(vec2(x * 90.0, 1.0));
}
float grain() { return (hash(vUv * uRes + fract(uTime)) - 0.5) * 0.03; }
`;

// The headline's moving, grainy blend: Bleed's "Grain Gradient" at 135 degrees,
// grain 0.22, softness 0.65, speed 0.25, in colours from the aurora. All three are
// light, so one dark sky suits every letter. A dark colour here would be lost in
// it. q runs 0 to 1 over the text, size is in CSS pixels. Text wider than the
// design's is scaled to show the same colours.
const letterColor = /* glsl */ `
const float GRAIN = 1.4;
const vec3 CREAM = vec3(0.9647, 0.8941, 0.7843);
const vec3 LIME = vec3(0.80, 0.96, 0.58);
const vec3 CORAL = vec3(1.0, 0.62, 0.56);

float blend(vec2 q, vec2 size) {
  vec2 p = (q - 0.5) * size / min(size.x, size.y);
  p *= min(1.0, 2.52 * size.y / size.x);
  float t = uTime * 0.25;
  float warp = (noise(p * 1.8 + vec2(t * 0.2, -t * 0.16) + 4.0) * 2.0 - 1.0) * 0.22;
  return 0.5 + (warp - 0.7071 * (p.x + p.y)) / 1.1375;
}
vec3 letterColor(float u, float speck) {
  u = clamp(u + speck * 0.6775, 0.0, 1.0);
  vec3 c = mix(mix(CREAM, LIME, smoothstep(0.0, 0.52, u)), CORAL, smoothstep(0.48, 1.0, u));
  // Light colours hide grain, so it is stronger here than in Bleed, and mostly darkens.
  return clamp(c + speck * GRAIN - abs(speck) * GRAIN * 0.5, 0.0, 1.0);
}
`;

// Fills the headline. The engine cuts it to the shape of the letters.
const letters = /* glsl */ `${common}${letterColor}
uniform vec2 uSize;
uniform float uHorizon;
uniform vec3 uPlace; // left and top in the scene, and the scene's height, in pixels
void main() {
  float speck = (hash(floor(vUv * uSize)) - 0.5) * 0.22;
  vec3 col = letterColor(blend(vUv, uSize), speck);
  // Below the shoreline the letters take its colour, so they sink behind it.
  vec2 at = (uPlace.xy + vUv * uSize) / uPlace.z;
  float ridge = shore(at.x);
  col = mix(tone(INK, 1.5), col, smoothstep(ridge - 0.0015, ridge + 0.0015, uHorizon - at.y));
  fragColor = vec4(col, 1.0);
}`;

// Aurora over a dark shore, with water below the horizon. With flutes set, the
// whole scene is seen through ribbed glass. uWord holds the headline as drawn
// on the page, so the water always reflects the real text.
const sky = /* glsl */ `${common}${letterColor}
uniform float uHorizon;
uniform float uFlutes;
uniform float uGlow;
uniform float uVeil;
uniform float uBacklight;
uniform float uSunk;
uniform float uDrift; // moves the sky against the page, so it seems further away
uniform float uHasWord;
uniform sampler2D uWord;
uniform vec4 uWordBox; // left, top, width and height of the text, 0 to 1

// 1 behind the headline, fading out above it. The sky is dimmed there, because
// light letters vanish against the glow.
float night(float y) {
  float down = (uHorizon - y - uSunk - uWordBox.y) / uWordBox.w;
  return uHasWord * smoothstep(-0.32, 0.02, down);
}
float wave(float x, float d, float t) {
  float k = 1.0 / (d + 0.045);
  vec2 q = vec2(x * 1.6 * k, d * k * 30.0 + t * 0.4);
  return 0.62 * noise(q) + 0.38 * noise(q * 2.03 + 7.1) - 0.5;
}
const float NIGHT = 0.22; // the brightest the sky gets behind the headline
vec3 stars(float x, float y) {
  vec2 sp = vec2(x, y) * 70.0;
  vec2 c = floor(sp);
  vec2 o = vec2(hash(c + 5.0), hash(c + 9.0)) * 0.6 + 0.2;
  float dotShape = 1.0 - smoothstep(0.0, 0.11, length(fract(sp) - o));
  return vec3(1.0, 0.93, 0.88) * step(0.965, hash(c)) * dotShape * (0.2 + 0.8 * hash(c + 3.0));
}
vec3 aurora(float x, float y, float t, float cx, float g) {
  vec3 col = mix(vec3(0.20, 0.07, 0.13), vec3(0.055, 0.04, 0.085), smoothstep(0.0, 0.6, y));
  col += vec3(1.05, 0.40, 0.36) * (1.0 - smoothstep(g * 0.55, g * 1.5, y))
       * (0.9 + 0.25 * noise(vec2(x * 1.5 + t * 0.06, 2.0)));
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    float xx = cx + (x - cx) / (1.0 + 0.75 * y);
    float w = xx + 0.30 * fbm(vec2(xx * 1.4 + f * 7.0, t * 0.05 + f));
    float hem = g + 0.02 + 0.105 * f + 0.10 * sin(xx * 2.1 + f * 2.3 + t * 0.12)
              + 0.15 * (noise(vec2(xx * 2.8 - t * 0.09, f * 11.0)) - 0.5);
    float d = y - hem;
    float rays = 1.5 * pow(noise(vec2(w * 26.0, t * 0.3 + f * 5.0)), 2.2)
               + 0.5 * noise(vec2(w * 80.0, t * 0.5 + f));
    float gate = smoothstep(0.2, 0.62, noise(vec2(xx * 1.15 + f * 3.3 + t * 0.05, f * 1.7 + t * 0.04)));
    float len = 0.10 + 0.42 * pow(noise(vec2(w * 8.0, f * 2.0 + t * 0.12)), 1.3);
    float body = smoothstep(-0.014, 0.022, d) * exp(-max(d, 0.0) / len);
    vec3 c = mix(vec3(0.80, 1.0, 0.55), vec3(1.0, 0.38, 0.40), smoothstep(0.015, 0.15, d));
    c = mix(c, vec3(0.85, 0.07, 0.24), smoothstep(0.12, 0.42, d));
    col += c * body * (0.30 + rays) * gate * (1.75 - 0.25 * f);
    col += vec3(1.0, 0.32, 0.45) * exp(-abs(d + 0.004) * 70.0) * gate * 0.4;
  }
  // Dusk light behind dark text, only where the sky would be too dark to read it.
  float behind = 1.0 - smoothstep(uBacklight, uBacklight + 0.12, y);
  float dark = 1.0 - smoothstep(0.10, 0.50, dot(col, vec3(0.30, 0.50, 0.20)));
  float shade = night(y - uDrift);
  col += vec3(0.56, 0.19, 0.20) * (uFlutes > 0.5 ? 1.5 : 1.0) * behind * dark * step(0.001, uBacklight) * (1.0 - shade);
  float lum = dot(col, vec3(0.30, 0.50, 0.20));
  return mix(col, col * vec3(1.0, 0.86, 1.15) * NIGHT / (NIGHT + lum), shade);
}
void main() {
  vec2 uv = vUv;
  float t = uTime;
  float a = uRes.x / uRes.y;
  float x = uv.x * a;
  float cx = a * 0.42;
  float rib = 1.0;
  float edge = 0.0;
  if (uFlutes > 0.5) {
    float q = fract(uv.x * uFlutes) * 2.0 - 1.0;
    x += q * abs(q) * 0.085;
    rib = 0.62 + 0.38 * sqrt(max(1.0 - q * q, 0.0));
    edge = smoothstep(0.80, 0.90, q) * (1.0 - smoothstep(0.92, 0.99, q));
  }
  float y = uHorizon - uv.y;
  float ridge = shore(x);
  vec3 col;
  if (y > 0.0) {
    float far = y + uDrift;
    col = aurora(x, far, t, cx, uGlow) + stars(x, far) * smoothstep(uGlow, uGlow + 0.2, far);
    col = mix(INK, col, smoothstep(ridge - 0.0015, ridge + 0.0015, y));
  } else {
    float d = -y;
    float r = wave(x, d, t);
    float rx = x + r * 0.17 * smoothstep(0.0, 0.25, d) + r * 0.010;
    float ry = d * 1.7 + r * 0.07 * smoothstep(0.0, 0.06, d);
    col = aurora(rx, max(ry, 0.0) + uDrift, t, cx, uGlow) * 0.62;
    col = mix(INK, col, smoothstep(ridge, ridge + 0.02, ry));
    if (uHasWord > 0.5) {
      float m = 0.0;
      vec3 lit = vec3(0.0);
      for (int j = 0; j < 4; j++) {
        vec2 o = (vec2(float(j % 2), float(j / 2)) - 0.5) * 0.0016;
        float d2 = max(d + o.y, 0.0);
        float r2 = wave(x + o.x, d2, t);
        float sx = x + o.x + r2 * 0.17 * smoothstep(0.0, 0.25, d2) + r2 * 0.010;
        float sy = d2 * 1.7 + r2 * 0.07 * smoothstep(0.0, 0.06, d2);
        vec2 at = vec2(sx / a, uHorizon - sy - uSunk);
        // The shore hides the foot of the letters in the water too.
        float ink = texture(uWord, at).r * smoothstep(ridge, ridge + 0.008, sy);
        m += ink;
        vec2 q = (at - uWordBox.xy) / uWordBox.zw;
        lit += ink * letterColor(blend(q, uWordBox.zw * vec2(a, 1.0)), 0.0);
      }
      // Undo tone(), so the colours come out as they are on the letters, but dimmer.
      lit = min(lit / max(m, 0.001), 0.97);
      lit = -log(1.0 - pow(lit, vec3(1.0 / 0.86))) / 1.5;
      col = mix(col, lit * 0.5, 0.96 * m / 4.0);
    }
    col = mix(col, INK, smoothstep(0.05, 0.19, d));
  }
  col = tone(col, 1.5);
  col = col * rib + vec3(1.0, 0.8, 0.78) * edge * 0.10 * smoothstep(-0.12, 0.0, y);
  col += grain();
  col = mix(col, vec3(0.067, 0.039, 0.067), (1.0 - smoothstep(0.0, 0.26, uv.y)) * uVeil);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

// uKind: 0 engraved metal, 1 grooved glass, 2 cracked stone, 3 racket strings,
// 4 stacked layers, 5 folded silk.
const material = /* glsl */ `${common}
uniform float uKind;
uniform vec2 uFade; // where the dark behind the title starts and ends
uniform float uPan; // slides the material; the dark fade behind the title stays put

float groove(vec2 p) {
  return p.x + 0.045 * sin(p.y * 5.0 + p.x * 4.0) + 0.09 * (fbm(p * vec2(2.0, 3.0)) - 0.5);
}
// Height of one string across x, going over and under the others along y.
float cord(float x, float y) {
  float d = (fract(x) - 0.5) / 0.24;
  float over = cos(3.14159 * (y + floor(x)));
  return sqrt(max(0.0, 1.0 - d * d)) * (0.62 + 0.38 * over);
}
float layers(vec2 p) {
  return fbm(p * vec2(2.1, 1.7) + 4.0) * 13.0;
}
// Loose threads at the top, gathered into even folds lower down.
float folds(vec2 p) {
  float loose = 1.0 - smoothstep(0.05, 0.75, p.y);
  return p.x * 7.0 + (fbm(p * vec2(1.6, 2.2) + 9.0) - 0.5) * 9.0 * loose + 0.5 * sin(p.y * 3.0);
}
float relief(vec2 p, float a) {
  if (uKind > 4.5) {
    float f = folds(p);
    return (0.5 + 0.5 * sin(f * 6.28318)) * 0.03 + (0.5 + 0.5 * sin(f * 15.0 + 1.0)) * 0.006 + noise(vec2(f * 60.0, p.y * 6.0)) * 0.0012;
  }
  if (uKind < 0.5) {
    vec2 q = p - vec2(a * 0.5, 0.33);
    float r = length(q);
    float th = atan(q.y, q.x);
    float l1 = sin((r + 0.024 * sin(th * 12.0) + 0.010 * sin(th * 36.0)) * 200.0);
    float l2 = sin((r - 0.024 * sin(th * 12.0)) * 200.0);
    float o = sin((p.y + 0.018 * sin(p.x * 24.0) + 0.009 * sin(p.x * 55.0 + 1.0)) * 230.0);
    float h = mix(max(l1, l2), o, smoothstep(0.285, 0.29, r));
    return smoothstep(0.1, 0.95, h) * 0.0042 + 0.01 * exp(-abs(r - 0.288) * 130.0);
  }
  if (uKind < 1.5) return (0.5 + 0.5 * cos(groove(p) * 150.0)) * 0.0085;
  if (uKind > 3.5) {
    float f = layers(p);
    return (floor(f) + smoothstep(0.0, 0.16, fract(f))) * 0.011 + noise(p * 150.0) * 0.0007;
  }
  if (uKind > 2.5) {
    vec2 q = p * 13.0;
    return max(cord(q.x, q.y), cord(q.y, q.x + 1.0)) * 0.022;
  }
  return fbm(p * vec2(7.0, 5.0)) * 0.075 + noise(p * 60.0) * 0.004 + noise(p * 140.0) * 0.0015;
}
void main() {
  float t = uTime;
  float a = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * a, vUv.y - uPan);
  float e = 0.0014;
  float h = relief(p, a);
  vec3 n = normalize(vec3((h - relief(p + vec2(e, 0.0), a)) / e, (h - relief(p + vec2(0.0, e), a)) / e, 1.0));
  vec3 l = normalize(vec3(0.8 * sin(t * 0.35 + p.y * 1.5 + uKind), -0.55, 0.6));
  float m = smoothstep(0.3, 0.7, noise(vec2(p.x * 1.8 + t * 0.11 + uKind * 3.7, p.y * 1.3 - t * 0.06 + uKind)));
  vec3 lc = mix(vec3(0.78, 1.0, 0.55), vec3(1.0, 0.30, 0.38), m);
  float cur = 0.35 + 1.5 * pow(noise(vec2((p.x + 0.12 * sin(p.y * 3.0 + t * 0.2)) * 5.0 - t * 0.1, t * 0.18 + uKind)), 1.6);
  vec3 base = uKind < 0.5 ? vec3(0.34, 0.045, 0.10) : uKind < 1.5 ? vec3(0.09, 0.13, 0.08) : uKind < 2.5 ? vec3(0.13, 0.105, 0.14)
            : uKind < 3.5 ? vec3(0.23, 0.21, 0.06) : uKind < 4.5 ? vec3(0.17, 0.08, 0.27) : vec3(0.50, 0.14, 0.17);
  float df = max(dot(n, l), 0.0);
  float sp = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 22.0);
  vec3 col = base * (0.30 + 0.9 * df) + base * lc * df * cur * 1.8 + lc * sp * cur * 0.42;
  if (uKind > 0.5 && uKind < 1.5) {
    float id = floor(groove(p) * 150.0 / 6.28318 + 0.5);
    float ph = fract(p.y * 0.8 - t * (0.08 + 0.10 * hash(vec2(id, 2.0))) + hash(vec2(id, 7.0)));
    col += lc * smoothstep(0.35, 0.96, ph) * (1.0 - smoothstep(0.98, 1.0, ph)) * step(0.45, hash(vec2(id, 4.0)))
         * pow(0.5 + 0.5 * cos(groove(p) * 150.0), 3.0) * 1.3;
  }
  if (uKind > 4.5) {
    float f = 0.5 + 0.5 * sin(folds(p) * 6.28318);
    col *= 0.30 + 0.70 * smoothstep(0.0, 0.6, f);
    col += lc * pow(f, 14.0) * 0.16 * cur;
  } else if (uKind > 3.5) {
    float f = layers(p);
    float k = fract(f);
    // Shade under each edge, and a light that travels from layer to layer.
    col *= 0.45 + 0.55 * smoothstep(1.0, 0.55, k);
    col += lc * (1.0 - smoothstep(0.0, 0.13, k)) * (0.12 + 0.9 * pow(0.5 + 0.5 * sin(floor(f) * 0.9 - t * 0.7), 4.0));
  } else if (uKind > 2.5) {
    vec2 q = p * 13.0;
    col *= 0.12 + 0.88 * smoothstep(0.0, 0.45, max(cord(q.x, q.y), cord(q.y, q.x + 1.0)));
  } else if (uKind > 1.5) {
    float cx = a * 0.5 + 0.20 * (fbm(vec2(p.y * 3.4, 2.0)) - 0.5) + 0.035 * (noise(vec2(p.y * 24.0, 5.0)) - 0.5)
             + 0.012 * (noise(vec2(p.y * 80.0, 8.0)) - 0.5);
    float dc = abs(p.x - cx);
    float wd = 0.004 + 0.020 * (1.0 - smoothstep(0.0, 0.75, p.y));
    vec3 gl = mix(vec3(0.85, 1.0, 0.6), vec3(1.0, 0.28, 0.36), smoothstep(0.2, 0.75, noise(vec2(p.y * 4.0 + t * 0.25, 1.0))));
    col += gl * exp(-dc * 20.0) * 0.30 * (0.6 + 0.8 * df);
    col = mix(col, gl * (1.2 + 0.7 * noise(vec2(p.y * 9.0 - t * 0.6, 3.0))), 1.0 - smoothstep(wd * 0.6, wd, dc));
  }
  col = mix(col, INK, 0.94 * smoothstep(uFade.x, uFade.y, vUv.y));
  fragColor = vec4(clamp(tone(col, 1.6) + grain(), 0.0, 1.0), 1.0);
}`;

const copper = /* glsl */ `${common}
uniform vec2 uFade;
uniform float uPan;

float dent(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float m = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 r = g + vec2(hash(i + g + 3.1), hash(i + g + 8.7)) - f;
      m = min(m, dot(r, r));
    }
  }
  return m;
}
float relief(vec2 p, vec2 c) {
  float r = length(p - c);
  return min(dent(p * 30.0), 0.55) * 0.017 + sin(r * 62.0 - uTime * 1.3) * exp(-r * 1.8) * 0.0065
       + noise(vec2(p.x * 30.0, p.y * 420.0)) * 0.0004;
}
void main() {
  float t = uTime;
  float a = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * a, vUv.y - uPan);
  vec2 c = vec2(a * 0.5, 0.30);
  float e = 0.0012;
  float h = relief(p, c);
  vec3 n = normalize(vec3((h - relief(p + vec2(e, 0.0), c)) / e, (h - relief(p + vec2(0.0, e), c)) / e, 1.0));
  vec3 l = normalize(vec3(0.7 * sin(t * 0.35 + p.y * 1.5), -0.6, 0.55));
  float m = smoothstep(0.3, 0.7, noise(vec2(p.x * 2.4 + t * 0.11, p.y * 1.6 - t * 0.06)));
  vec3 lc = mix(vec3(0.85, 1.0, 0.55), vec3(1.0, 0.32, 0.36), m);
  float df = max(dot(n, l), 0.0);
  float sp = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 30.0);
  vec3 base = vec3(0.42, 0.15, 0.10);
  float r = length(p - c);
  float ring = pow(0.5 + 0.5 * sin(r * 62.0 - t * 1.3), 6.0) * exp(-r * 4.5);
  vec3 col = base * (0.18 + 0.95 * df) + base * lc * df * 1.1 + lc * sp * 0.55;
  col += vec3(0.95, 0.95, 0.55) * ring * 0.45 * (0.4 + df);
  col += vec3(0.85, 1.0, 0.6) * ((1.0 - smoothstep(0.014, 0.017, r)) + 0.4 * exp(-r * 24.0));
  col = mix(col, INK, 0.94 * smoothstep(uFade.x, uFade.y, vUv.y));
  fragColor = vec4(clamp(tone(col, 1.6) + grain(), 0.0, 1.0), 1.0);
}`;

export const fragments: Record<ShaderName, string> = { sky, material, copper, letters };
