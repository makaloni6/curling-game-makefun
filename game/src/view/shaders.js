// The light on the rink: solids, the ice with its paint and glass, the snow around it, the sky,
// sparks, and the last pass that adds bloom.

const LIGHT = `
uniform vec3 uSunDir, uSunColor, uSkyColor, uGroundColor, uFogColor, uEye, uLampColor;
uniform vec4 uLamps[12];
uniform float uFogFar;
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowMatrix;
float sunReach(vec3 p, float soft) {
  vec4 q = uShadowMatrix * vec4(p, 1.0);
  vec3 c = q.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float s = 0.0;
  for (int i = 0; i < 9; i++) s += texture(uShadow, vec3(c.xy + (vec2(float(i % 3), float(i / 3)) - 1.0) * soft, c.z - 0.0012));
  return s / 9.0;
}
vec3 lampLight(vec3 p, vec3 n) {
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    vec3 d = uLamps[i].xyz - p;
    float r2 = dot(d, d);
    sum += uLamps[i].w * (0.35 + 0.65 * max(dot(n, d) / sqrt(r2 + 0.01), 0.0)) / (1.0 + r2 * 0.55);
  }
  return uLampColor * sum;
}
vec3 fogged(vec3 c, vec3 p) {
  float d = length(p - uEye);
  float f = smoothstep(uFogFar * 0.25, uFogFar, d);
  return mix(c, uFogColor, f * 0.92);
}`;

export const SOLID_VERTEX = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aColor;
layout(location=3) in float aGlow; layout(location=4) in vec2 aSway;
uniform mat4 uView, uModel; uniform float uTime, uCheer;
out vec3 vPos, vNormal, vColor; out float vGlow;
void main() {
  vec4 p = uModel * vec4(aPos, 1.0);
  float beat = sin(uTime * (1.6 + fract(aSway.x) * 1.4) + aSway.x);
  float jump = abs(sin(uTime * 5.2 + aSway.x * 3.0)) * uCheer;
  p.x += beat * aSway.y * 0.35;
  p.z += (beat * 0.12 + jump * 1.3) * aSway.y;
  vPos = p.xyz; vNormal = mat3(uModel) * aNormal; vColor = aColor; vGlow = aGlow;
  gl_Position = uView * p;
}`;

export const SOLID_FRAGMENT = `${LIGHT}
in vec3 vPos, vNormal, vColor; in float vGlow; uniform float uClip, uGloss; out vec4 color;
void main() {
  if (vPos.z < uClip) discard;
  vec3 n = normalize(vNormal), v = normalize(uEye - vPos);
  if (dot(n, v) < 0.0 && vGlow < 0.5) n = -n;
  float sun = max(dot(n, uSunDir), 0.0) * sunReach(vPos + n * 0.02, 0.0009);
  vec3 sky = mix(uGroundColor, uSkyColor, n.z * 0.5 + 0.5);
  float foot = 0.42 + 0.58 * smoothstep(0.0, 0.35, vPos.z);
  vec3 c = vColor * (sky * foot + uSunColor * sun + lampLight(vPos, n));
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  c += uSkyColor * rim * 0.22 * foot;
  vec3 h = normalize(uSunDir + v);
  float spec = pow(max(dot(n, h), 0.0), 60.0) * uGloss;
  c += uSunColor * spec * 0.9 + uLampColor * pow(max(reflect(-v, n).z, 0.0), 24.0) * uGloss * 0.14;
  c = mix(c, vColor * 1.25, clamp(vGlow, 0.0, 1.0));
  color = vec4(fogged(c, vPos), vGlow);
}`;

export const SHADOW_FRAGMENT = `in vec3 vPos, vNormal, vColor; in float vGlow; void main() { if (vGlow > 0.5) discard; }`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float drift(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.7 + 3.1) * 0.22; }`;

export const FLAT_VERTEX = `
layout(location=0) in vec3 aPos; uniform mat4 uView; out vec3 vPos;
void main() { vPos = aPos; gl_Position = uView * vec4(aPos, 1.0); }`;

export const ICE_FRAGMENT = `${LIGHT}${NOISE}
in vec3 vPos; out vec4 color;
uniform sampler2D uGlass, uMirror, uDecal;
uniform vec4 uGlassArea, uDecalArea;
uniform vec2 uScreen;
uniform vec3 uIceColor, uIceDeep, uRingOuter, uRingInner, uLineColor, uRimYou, uRimRival;
uniform float uTime, uShine;
float inside(float d, float r) { float w = fwidth(d) * 0.9 + 0.002; return 1.0 - smoothstep(r - w, r + w, d); }
float stripe(float d, float half_) { float w = fwidth(d) + 0.001; return 1.0 - smoothstep(half_ - w * 0.5, half_ + w, abs(d)); }
void main() {
  vec2 p = vPos.xy;
  float d = length(p);
  float cloud = drift(p * vec2(1.1, 0.45));
  vec3 c = mix(uIceDeep, uIceColor, 0.42 + cloud * 0.75);
  float grain = noise(p * 34.0);
  c *= 0.965 + grain * 0.06;
  // Paint under the ice: rings cut with a wave pattern, lines, and the rink's own decal.
  float a = atan(p.y, p.x);
  float wave = 0.5 + 0.5 * sin(a * 36.0 + sin(d * 26.0) * 1.2);
  vec3 outer = uRingOuter * (0.9 + 0.2 * smoothstep(0.35, 0.65, wave) * inside(d, 1.70) * (1.0 - inside(d, 1.35)));
  vec3 inner = uRingInner * (0.94 + 0.14 * step(0.5, fract(a * 16.0 / 6.28318)));
  float ringPaint = 0.93;
  vec3 bare = c * 1.04 + 0.02;
  c = mix(c, outer, inside(d, 1.829) * ringPaint);
  c = mix(c, bare, inside(d, 1.219));
  c = mix(c, inner, inside(d, 0.61) * ringPaint);
  c = mix(c, vec3(0.96, 0.97, 0.98), inside(d, 0.17));
  c = mix(c, uLineColor * 0.35, stripe(d - 1.829, 0.012) * 0.6 + stripe(d - 1.219, 0.01) * 0.5 + stripe(d - 0.61, 0.01) * 0.5);
  float line = max(stripe(p.x, 0.012), max(stripe(p.y, 0.012), stripe(p.y - 1.829, 0.012)));
  c = mix(c, uLineColor * 0.45, line * 0.72);
  c = mix(c, uLineColor, max(stripe(p.y + 6.4, 0.055), stripe(p.y + 28.35, 0.055)) * 0.92);
  vec2 q = (p - uDecalArea.xy) / uDecalArea.zw;
  if (q.y > 0.0 && q.y < 1.0) { vec4 t = texture(uDecal, q); c = mix(c, t.rgb / max(t.a, 0.001), t.a * 0.8); }
  // Glass.
  vec2 g = (p - uGlassArea.xy) / uGlassArea.zw;
  vec2 lane = texture(uGlass, g).rg;
  float polish = lane.r;
  vec3 rimColor = mix(uRimYou, uRimRival, smoothstep(0.4, 0.6, lane.g));
  float on = smoothstep(0.1, 0.62, polish);
  // The owner's colour runs where glass meets pebble, however worn the glass is.
  vec4 round4 = vec4(texture(uGlass, g + vec2(0.024, 0.0) / uGlassArea.zw).r, texture(uGlass, g - vec2(0.024, 0.0) / uGlassArea.zw).r,
    texture(uGlass, g + vec2(0.0, 0.03) / uGlassArea.zw).r, texture(uGlass, g - vec2(0.0, 0.03) / uGlassArea.zw).r);
  float hi = max(max(round4.x, round4.y), max(round4.z, round4.w));
  float lo = min(min(round4.x, round4.y), min(round4.z, round4.w));
  float rim = smoothstep(0.08, 0.3, hi) * smoothstep(0.45, 0.85, (hi - lo) / max(hi, 0.001));
  vec2 px = gl_FragCoord.xy / uScreen;
  float shiver = (noise(p * 9.0) - 0.5) * (1.0 - on);
  vec3 soft = textureLod(uMirror, px + shiver * 0.03, 4.6).rgb;
  vec3 keen = textureLod(uMirror, px + (noise(p * vec2(26.0, 3.0)) - 0.5) * 0.004, 0.8).rgb;
  vec3 v = normalize(uEye - vPos);
  float fres = pow(1.0 - max(v.z, 0.0), 3.0);
  float reach = sunReach(vPos, 0.0011);
  vec3 light = uSkyColor * 0.92 + uSunColor * uSunDir.z * reach + lampLight(vPos, vec3(0, 0, 1)) * 0.8;
  c *= light;
  c = mix(c, soft, 0.07 + fres * 0.35);
  vec3 wet = c * vec3(0.16, 0.56, 0.70) + vec3(0.0, 0.07, 0.10);
  vec3 glass = mix(wet, keen, 0.36 + fres * 0.4) + keen * keen * 0.9 * uShine;
  // Window light: slanted sheens that slide over the glass as the eye moves, a broad one and a thin one.
  float slant = fract((p.y + p.x * 0.9 - uEye.y * 0.55) / 1.7);
  float sheen = smoothstep(0.0, 0.03, slant) * (1.0 - smoothstep(0.19, 0.22, slant)) + 0.75 * smoothstep(0.27, 0.29, slant) * (1.0 - smoothstep(0.33, 0.35, slant));
  glass += (vec3(0.20, 0.32, 0.34) + light * 0.16) * sheen;
  c = mix(c, glass, on * 0.9);
  c = mix(c, rimColor, rim * 0.95);
  c += vec3(0.10, 0.20, 0.22) * smoothstep(0.62, 0.8, polish) * (1.0 - smoothstep(0.8, 0.96, polish));
  vec3 h = normalize(uSunDir + v);
  float glint = pow(max(h.z, 0.0), mix(60.0, 500.0, on)) * reach;
  c += uSunColor * glint * mix(0.12, 0.5, on);
  float twinkle = step(0.9965, hash(floor(p * 60.0))) * pow(0.5 + 0.5 * sin(uTime * 2.2 + hash(floor(p * 60.0) + 3.0) * 90.0), 6.0);
  c += twinkle * (0.25 + on * 0.6);
  color = vec4(fogged(c, vPos), rim * 0.12 + on * twinkle * 0.6);
}`;

export const SNOW_FRAGMENT = `${LIGHT}${NOISE}
in vec3 vPos; out vec4 color; uniform vec3 uSnowColor, uSeaColor; uniform float uTime;
void main() {
  vec2 p = vPos.xy;
  float bank = drift(p * 0.35);
  float side = abs(p.x);
  float shore = smoothstep(9.0, 12.5, side + (bank - 0.5) * 5.0 + max(p.y - 6.0, 0.0) * 0.55);
  vec3 snow = uSnowColor * (0.84 + 0.22 * drift(p * 1.7));
  float crack = smoothstep(0.03, 0.0, abs(noise(p * 0.33) - 0.5)) + 0.6 * smoothstep(0.02, 0.0, abs(noise(p * 0.71 + 9.0) - 0.5));
  vec3 sea = uSeaColor * (0.8 + 0.5 * drift(p * 0.8)) + vec3(0.18, 0.26, 0.32) * crack;
  sea = mix(sea, uSnowColor * 0.8, smoothstep(0.58, 0.72, drift(p * 0.22 + 4.0)));
  vec3 c = mix(snow, sea, shore);
  float e = 0.06;
  float h0 = drift(p * 1.1);
  vec3 n = normalize(vec3(h0 - drift((p + vec2(e, 0)) * 1.1), h0 - drift((p + vec2(0, e)) * 1.1), 0.14));
  float sun = max(dot(n, uSunDir), 0.0) * sunReach(vPos, 0.0011);
  c *= uSkyColor * 0.95 + uSunColor * sun + lampLight(vPos, n) * 1.05;
  float spark = step(0.996, hash(floor(p * 38.0))) * pow(0.5 + 0.5 * sin(uTime * 1.7 + hash(floor(p * 38.0) + 1.0) * 70.0), 8.0);
  color = vec4(fogged(c + spark * 0.5 * (1.0 - shore), vPos), 0.0);
}`;

export const SKY_VERTEX = `
layout(location=0) in vec2 aPos; out vec2 vClip; void main() { vClip = aPos; gl_Position = vec4(aPos, 0.99999, 1.0); }`;

export const SKY_FRAGMENT = `${NOISE}
in vec2 vClip; out vec4 color;
uniform mat3 uRays; uniform vec3 uSkyTop, uSkyLow, uAurora, uFogColor; uniform float uTime, uStars;
void main() {
  vec3 r = normalize(uRays * vec3(vClip, 1.0));
  float h = r.z;
  vec3 c = mix(uSkyLow, uSkyTop, smoothstep(0.0, 0.55, h));
  float a = atan(r.x, r.y);
  float fold = noise(vec2(a * 4.0 + uTime * 0.03, 1.0)) * 0.16 + noise(vec2(a * 9.0 - uTime * 0.05, 5.0)) * 0.06;
  float band = smoothstep(0.02, 0.07, h - fold - 0.04) * exp(-max(h - fold - 0.06, 0.0) * 7.0);
  float rays = 0.55 + 0.45 * noise(vec2(a * 46.0 + uTime * 0.2, h * 2.0));
  c += uAurora * band * rays;
  vec2 cell = floor(vec2(a * 170.0, h * 170.0));
  float star = step(0.994, hash(cell)) * smoothstep(0.03, 0.2, h) * uStars;
  c += star * (0.35 + 0.65 * hash(cell + 2.0));
  c = mix(uFogColor, c, smoothstep(-0.02, 0.06, h));
  color = vec4(c, star * 0.4);
}`;

export const SPARK_VERTEX = `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aColor; layout(location=2) in float aSize;
uniform mat4 uView; uniform float uPixels; out vec4 vColor;
void main() { gl_Position = uView * vec4(aPos, 1.0); gl_PointSize = max(1.0, aSize * uPixels / gl_Position.w); vColor = aColor; }`;

export const SPARK_FRAGMENT = `
in vec4 vColor; out vec4 color;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.35, d) * vColor.a; if (a < 0.01) discard; color = vec4(vColor.rgb, a); }`;

export const COPY_VERTEX = `layout(location=0) in vec2 aPos; out vec2 vUv; void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

export const BRIGHT_FRAGMENT = `
in vec2 vUv; out vec4 color; uniform sampler2D uImage;
void main() { vec4 t = texture(uImage, vUv); float l = max(t.r, max(t.g, t.b)); color = vec4(t.rgb * clamp(t.a + smoothstep(0.93, 1.25, l) * 0.35, 0.0, 1.0), 1.0); }`;

export const BLUR_FRAGMENT = `
in vec2 vUv; out vec4 color; uniform sampler2D uImage; uniform vec2 uStep;
void main() {
  vec3 s = texture(uImage, vUv).rgb * 0.2270;
  s += (texture(uImage, vUv + uStep * 1.385).rgb + texture(uImage, vUv - uStep * 1.385).rgb) * 0.3162;
  s += (texture(uImage, vUv + uStep * 3.231).rgb + texture(uImage, vUv - uStep * 3.231).rgb) * 0.0703;
  color = vec4(s, 1.0);
}`;

export const FINISH_FRAGMENT = `
in vec2 vUv; out vec4 color; uniform sampler2D uImage, uBloom; uniform float uFlash, uDim;
void main() {
  vec3 c = texture(uImage, vUv).rgb + texture(uBloom, vUv).rgb * 1.05;
  c = c / (1.0 + max(c - 0.82, 0.0) * 0.55);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(l), c, 1.14);
  c = c * 1.03 + (c - 0.5) * 0.05;
  float r = length((vUv - 0.5) * vec2(1.05, 0.9));
  c *= 1.0 - smoothstep(0.42, 0.85, r) * 0.42;
  c = mix(c, vec3(1.0, 0.97, 0.9), uFlash);
  color = vec4(c * (1.0 - uDim), 1.0);
}`;
