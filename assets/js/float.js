// "In the dark" (the Look tab's choice with Side light in the hand pictures): something living in the side away from the
// lamp. Nothing is cut out or masked: what is there is seen by the light that reaches it, and fades into the dark as that
// light falls off. Three choices:
//   mist    "Rising mist": a fine, pale, luminous haze hanging low over the keys and drifting slowly (thinning out fast
//           with height, never climbing the picture); it glows where the lamp still reaches, carries the light of the
//           glowing notes and lit keys round it, and each key's burst lights the haze just above that key in the hand's
//           colour; the louder onsets and chords send up small, slow swells of it.
//   river   "Music river": the music just played flows into the dark: each note lets its light go from its key as a
//           stream of fine powder and soft ink in its hand's colour, drifting away from the lamp, rising and curling
//           into a slowly turning pool in the dark side where both hands' colours meet and marble, then dimming and
//           sinking away after 8-15 s (a melody leaves a thread, a chord a puff, a fast run a braid). It is drawn as a
//           fluid: the grains are drawn out along the flow into continuous wisps and marbled veils, like ink in water.
// Amount: 0 nothing (mist and river), then evenly more to the eye up to rich at 1.
//   bubbles "Rising bubbles": tiny bubbles of water rising from round and behind the keys through the dark, as in deep
//           water: mostly minute specks, some small, a rare slightly bigger one; the small ones slow, the bigger ones
//           faster and wobblier (a gentle zigzag, a slight drift); each a thin bright rim and a glint on the lamp's side
//           round a nearly clear middle, catching the keys' bursts in their hands' colours; each struck key lets a
//           small stream of them go above it (more for louder notes and chords).
//   mistbubbles "Mist with bubbles": the two together, the bubbles rising through the mist.
//   flakes  "Gold flakes": a slow swirl of many tiny flakes of gold leaf and mica, tumbling; each flashes briefly as it
//           turns toward the lamp, denser and faster with the music's loudness.
//
// They move with the music's rhythm: each onset (the notes of a chord, of both hands, as one) swells them with a soft
// attack and a longer decay, stronger for louder notes and chords (pulse); each swell also pushes the flow on a little
// (kick, the pulse's running total, so the flow surges on a beat and never jumps); busy, loud passages flow faster,
// quiet slow ones calmly (drive, and its running total). All are tables over the piece, read with a smooth spline, and
// every grain of the river is placed by its own age, so everything is drawn from the music time t alone (no state
// carried from frame to frame) and a video export, which draws its frames out of order, shows what playback shows.
import * as THREE from '../vendor/three.min.js?v=7';

export const FLOAT_KINDS = ['none', 'mist', 'bubbles', 'mistbubbles', 'river', 'flakes'];
// the choices that are gone (Silk ribbon, Glass drops) and what an old save of them becomes
export const FLOAT_OLD = { ribbon: 'river', drops: 'mist', smoke: 'mist', marble: 'river', pour: 'river', swirl: 'river' };

// fov: the flakes' own camera; region: where the flakes float, across the picture from the lamp's edge (0) to the far
// edge (1), [from, to] per shape, and up from the keyboard's line of light (gap: share of the height kept clear above
// it) to `top`; lamp: the lamp's direction (seen from the flakes, lamp on the left) and colour; gain: the flakes' per
// picture (linear light: "Keys + hands" is tone mapped, "Sheet music + hands" is not); reach, base, protect: where the
// flakes may show (their dark side: as a share of the fade's darkness at the far edge, [start, full] at amount 0 and
// at amount 1, comb: moved on in "Sheet music + hands"; their lower edge above the keys; what stands in front of them).
// mist: res, its own picture's height (px, at most); per picture, how strongly it scatters the lamp's light (lamp), the
// picture's own light (scene) and the bursts (burst), and its gain; strength: [no fade, complete black] (the less dark
// the far side, the less of it). river: life, how long a grain lives at most (s); per note, how many grains [at the
// softest, at the loudest]; pool: where the pool turns (share of the width from the lamp's edge per shape, and of the
// height between the keys and the top) and its radius (picture heights, at amount 0 and 1); gain per picture; res, the
// fluid's own picture's height (px, at most), fieldRes, its flow's; step, how far each of the flow's taps reaches (share
// of the height); fine, the sharp grains on top; amount, its light (k a^pow); lmax, the light it is softly limited to
// [at amount 0, at 1]; busy, how busy passages are evened out (notes a second within win s, against ref; pow; min, the
// fewest grains kept). mist amount: its light (k a^pow), how high it hangs (hs: share of the space above the keys, [at
// 0, at 1]) and how many threads rise from it (wisps).
export const FLOAT = {
  fov: 30, region: { keys: { wide: [0.64, 0.975], tall: [0.56, 0.975] }, comb: { wide: [0.74, 0.985], tall: [0.66, 0.985] }, gap: 0.07, top: 0.95 },
  lamp: { dir: [-1, 0.3, 0.42], color: '#ffd8b0' },
  gain: { keys: 1.25, comb: 0.9 },
  reach: { a0: [0.45, 1.0], a1: [0.08, 0.95], comb: 0.1 }, base: [0.0, 0.07], protect: { keys: [0.05, 0.3], comb: [0.95, 1.4] },
  mist: { res: 600, keys: { lamp: 0.16, scene: 0.9, burst: 1.6, gain: 1 }, comb: { lamp: 0.12, scene: 0.35, burst: 1.2, gain: 0.8 }, strength: [0.5, 1],
    amount: { k: 1.75, pow: 0.9, hs: [0.08, 0.16], wisps: 3 } },
  river: { life: 15, grains: [24, 60], pool: { u: { wide: 0.8, tall: 0.74 }, h: 0.44, r: [0.12, 0.22] }, gain: { keys: 3.5, comb: 2.5 },
    res: 420, fieldRes: 96, step: 0.0048, fine: 0.6, amount: { k: 2.7, pow: 0.85 }, lmax: [0.25, 0.55],
    busy: { win: 3, ref: 3, pow: 0.6, min: 0.3 } },
  bubbles: { slots: 2400, gain: { keys: 1.6, comb: 1.1 }, perNote: [3, 16], busy: { win: 3, ref: 3, pow: 0.7, min: 0.25 }, lampFloor: 0.1 },
  flakes: { max: 5000, min: 1600, depth: 11, glint: 130, phase: [0.045, 0.16] },
};

// ---- shared GLSL: the fade's shape, and what stands in front of the layer
const COMMON = `
uniform sampler2D tScene; uniform vec2 uRes, uFrom; uniform float uRight, uGamma, uHot, uKeep, uDark, uDarkMax, uApply;
uniform float uLineY, uGain, uFade, uAspect, uTanH, uInk; uniform vec2 uProt, uReach, uBase;
uniform vec3 uL, uLampCol;
uniform vec4 uFl[5]; uniform vec3 uFlC[5];
const float TAU = 6.2831853;
float lampU(vec2 uv) { return uRight > 0.5 ? 1.0 - uv.x : uv.x; }
// the fade at complete black (0 lit, 1 black) as it looks, as stage.js SIDE_FADE_FRAG
float darkAt(float u) { return smoothstep(uFrom.x, uFrom.y, u); }   // (to the eye: the fade is even to the eye)
// the picture seen there after the fade
vec3 seen(vec2 uv) {
  vec3 c = texture2D(tScene, uv).rgb;
  float e = 1.0 - smoothstep(uFrom.x, uFrom.y, lampU(uv));
  if (uDark < 1.0) e = 1.0 - uDark * (1.0 - e);
  float g = pow(e, uGamma), m = max(max(c.r, c.g), c.b);
  return c * mix(1.0, mix(g, 1.0, uKeep * max(m - uHot, 0.0) / max(m, 1e-4)), uApply);   // (uApply 0: already faded in the scene)
}
// the dark side: 0 on the lit side, 1 deep in the dark, from the keys' back edge up
float darkSide(vec2 uv) {
  float d = smoothstep(uReach.x, uReach.y, darkAt(lampU(uv)) / uDarkMax) * smoothstep(uLineY + uBase.x, uLineY + uBase.y, uv.y);
  // on the paper, only where it has really gone dark (with the far side not fully dark, the paper keeps its light)
  if (uInk > 0.5) { float e = 1.0 - smoothstep(uFrom.x, uFrom.y, lampU(uv)); e = 1.0 - uDark * (1.0 - e); d *= smoothstep(0.6, 0.97, 1.0 - pow(e, uGamma)); }
  return d;
}
// what stands in front: "Keys + hands", whatever is bright in the faded picture (the falling notes, the flashes); on the
// paper, what is brighter than the lit paper (the glowing notes, a flash), and the printed music where it still shows
float inFront(vec2 uv) {
  if (uInk < 0.5) { vec3 s = seen(uv); return smoothstep(uProt.x, uProt.y, max(max(s.r, s.g), s.b)); }
  vec3 c = texture2D(tScene, uv).rgb;
  float pre = max(max(c.r, c.g), c.b), lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float e = 1.0 - smoothstep(uFrom.x, uFrom.y, lampU(uv));
  if (uDark < 1.0) e = 1.0 - uDark * (1.0 - e);
  float ink = (1.0 - smoothstep(0.08, 0.3, lum)) * smoothstep(0.004, 0.06, pow(e, uGamma));
  return max(smoothstep(uProt.x, uProt.y, pre), ink);
}
float maskAt(vec2 uv) { return darkSide(uv) * (1.0 - inFront(uv)) * uFade; }
vec2 toUV(vec3 p) { return vec2(p.x / (-p.z * uTanH * uAspect), p.y / (-p.z * uTanH)) * 0.5 + 0.5; }`;

// ---- noise: 2D simplex noise (Ashima Arts / Stefan Gustavson, MIT licence) and sums of it
const NOISE = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 10.0) * x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy)), x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0, h = abs(x) - 0.5, ox = floor(x + 0.5), a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * snoise(p); p = ROT * p * 2.03 + 17.1; a *= 0.5; } return s; }
float fbm3(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * snoise(p); p = ROT * p * 2.03 + 17.1; a *= 0.5; } return s; }
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }`;

// ---- the fluids, drawn into their own picture: P is the place in the picture measured from the lamp's edge (x, in
// picture heights) and up (y); premultiplied colour and cover; the music: uPh (the flow's phase: time, drive and the
// beats' pushes), uPulse (the swell of the latest onsets, 0 .. about 1), uDrive (loud and busy, 0 .. 1), uBeat (the
// latest onsets: age, strength)
// ---- shared by the two: the curl of a slowly changing noise (a flow that only turns)
const FLOW = `
vec2 curl(vec2 p, float ph) {
  const float e = 0.03;
  vec2 o = vec2(0.11 * ph, -0.05 * ph);
  float n1 = snoise(p + vec2(0.0, e) + o), n2 = snoise(p - vec2(0.0, e) + o), n3 = snoise(p + vec2(e, 0.0) + o), n4 = snoise(p - vec2(e, 0.0) + o);
  return vec2(n1 - n2, n4 - n3) / (2.0 * e);
}`;

// ---- the rising mist: a fine, luminous haze hanging low over the keys and drifting (rising only a little, thinning
// out fast with height), seen only by the light it scatters: the lamp's (falling off across the picture as the
// picture's own light does), the picture's own light round it (tLight: the faded picture, small and blurred: the glowing
// notes, the lit keys and hands, a burst), and each key's burst as a coloured glow in the haze just above its key.
// Nothing is masked: where no light reaches it, it is not seen. P: the place from the lamp's edge (x, picture heights)
// and up (y). uHs: how high it hangs (share of the space above the keys); uWisps: how many fine threads rise from it.
const MIST_FRAG = `${COMMON}${NOISE}${FLOW}
uniform sampler2D tLight; uniform vec2 uLightPx;
uniform float uT, uPh, uPulse, uDrive, uAmt, uStr, uRise, uHs, uWisps, uLampK, uSceneK, uBurstK; uniform vec4 uBeat[6];
varying vec2 vUv;
// a wisp of it: a few thin sheets, close together low down, drifting apart, folding and thinning as they rise
float wisp(vec2 p, float x0, float seed, float h) {
  float y = p.y - uRise;
  float sway = (0.02 + 0.05 * h) * h * snoise(vec2(seed, 0.9 * y));
  float x = p.x - x0 - sway;
  float sig = 0.004 + 0.03 * h + 0.05 * h * h;
  float F = x / sig, d = 0.0;
  for (int j = 0; j < 3; j++) {
    float fj = float(j), c = -1.0 + fj + (0.25 + 0.6 * h) * snoise(vec2(seed * 3.0 + fj * 5.3, 2.2 * y));
    float along = mix(1.0, smoothstep(-0.35, 0.45, snoise(vec2(seed * 1.7 + fj * 3.1, 3.2 * y))), smoothstep(0.0, 0.15, h));
    float th = 0.2 + 0.1 * h;
    d += (0.55 + 0.45 * sin(seed + fj * 2.1)) * along * exp(-(F - c) * (F - c) / (th * th));
  }
  return d / (1.0 + 2.0 * h);
}
vec3 lightTap(vec2 uv) { return texture2D(tLight, clamp(uv, vec2(0.002), vec2(0.998))).rgb; }
void main() {
  vec2 uv = vUv;
  float y = uv.y - uLineY;
  if (y < -0.03) { gl_FragColor = vec4(0.0); return; }
  vec2 P = vec2(lampU(uv) * uAspect, uv.y);
  float h = max(y, 0.0) / max(0.95 - uLineY, 0.1);
  // how high it hangs: thinning fast with height, and gone well before the top (it never climbs the picture)
  float env = exp(-h / uHs) * (1.0 - smoothstep(2.2 * uHs, 4.0 * uHs, h)) * smoothstep(-0.03, 0.015, y);
  if (env < 0.002) { gl_FragColor = vec4(0.0); return; }
  // the body: soft layers lying along the keys (stretched sideways), drifting slowly away from the lamp, and fine
  // bright veils where the layers fold (the ridges of the noise): a luminous haze, not a fog
  vec2 q = vec2(P.x * 1.1 - 0.012 * uT - 0.04 * uPh, (P.y - uRise) * 3.4);
  vec2 wq = vec2(fbm3(q * 0.7 + vec2(0.0, 0.06 * uPh)), fbm3(q * 0.7 + vec2(3.7, -0.05 * uPh)));
  float n = fbm(q + 1.4 * wq + vec2(0.03 * uPh, 0.0));
  float body = smoothstep(-0.35, 0.8, n);
  float veil = pow(smoothstep(0.62, 1.0, 1.0 - abs(n - 0.12)), 2.0) * smoothstep(-0.25, 0.45, snoise(q * vec2(0.9, 0.6) + vec2(5.2, 0.02 * uPh)));   // (broken into arcs: no closed rings)
  // a few fine threads rising from it, carried along a turning flow the more the higher they have risen
  vec2 p = P;
  float k = (0.0015 + 0.014 * h * h) * (0.85 + 0.3 * uDrive + 0.2 * uPulse);
  for (int i = 0; i < 3; i++) p -= 1.6 * k * curl(vec2(p.x * 2.4, (p.y - 0.6 * uRise) * 2.4), uPh);
  float wsum = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uWisps) break;
    float fi = float(i), x0 = uAspect * (0.12 + 0.86 * fract(0.618 * fi + 0.31)) + 0.05 * sin(0.013 * uT + fi * 2.0);
    wsum += wisp(p, x0, 3.7 * fi + 1.3, h) * clamp(uWisps - fi, 0.0, 1.0);
  }
  wsum *= smoothstep(0.0, 0.02, h) * exp(-h / (1.4 * uHs)) * (1.0 - smoothstep(2.5 * uHs, 4.0 * uHs, h));
  // up-wellings: each louder onset or chord sends up a small, slow swell of haze just above its keys
  float up = 0.0;
  for (int i = 0; i < 6; i++) {
    if (uBeat[i].y <= 0.0) continue;
    float a = uBeat[i].x;
    vec2 c = vec2(uBeat[i].z * uAspect + 0.02 * sin(a * 0.9 + float(i)), uLineY + 0.012 + 0.045 * pow(a, 0.8));
    float r = 0.03 + 0.03 * a;
    vec2 d = (P - c) / vec2(r * 1.5, r);
    up += uBeat[i].y * exp(-a / 2.2) * smoothstep(0.0, 0.35, a) * exp(-dot(d, d)) * (0.5 + 0.5 * smoothstep(-0.4, 0.6, n));
  }
  float D = env * (0.3 * body + 0.75 * veil) + 0.5 * wsum + 0.45 * up;
  // the light it scatters: the lamp's, pale (fine droplets scatter it nearly white), thinning upward as the lamp is low
  float e = 1.0 - smoothstep(uFrom.x, uFrom.y, lampU(uv)); e = 1.0 - uDark * (1.0 - e);
  vec3 lampC = mix(uLampCol, vec3(1.0, 0.97, 0.93), 0.65);
  vec3 L = lampC * pow(e, 1.5) * exp(-1.5 * h) * uLampK;
  vec2 o1 = vec2(0.05 / uAspect, 0.05), o2 = vec2(0.12 / uAspect, 0.12);
  vec3 sc = 0.2 * lightTap(uv) + 0.1 * (lightTap(uv + vec2(o1.x, 0.0)) + lightTap(uv - vec2(o1.x, 0.0)) + lightTap(uv + vec2(0.0, o1.y)) + lightTap(uv - vec2(0.0, o1.y)))
          + 0.1 * (lightTap(uv + o2) + lightTap(uv - o2) + lightTap(uv + vec2(o2.x, -o2.y)) + lightTap(uv + vec2(-o2.x, o2.y)));
  float sl = dot(sc, vec3(0.3, 0.5, 0.2));
  L += mix(sc, vec3(sl), 0.3) * uSceneK;   // (a little paler than what lights it: a haze, not a coloured fog)
  // the bursts: light in the hand's colour, glowing and spreading through the haze just above the key as it dies away
  vec3 Lb = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    if (uFl[i].w <= 0.0) continue;
    float w = uFl[i].w, s = 1.0 - min(w, 1.0);
    vec2 F = vec2(lampU(uFl[i].xy) * uAspect, uFl[i].y), c = F + vec2(0.0, 0.035 + 0.08 * s);
    float r = 0.05 + 0.1 * s;
    vec2 d = (P - c) / vec2(r * 1.2, r);
    Lb += mix(uFlC[i], vec3(1.0), 0.15) * w * exp(-dot(d, d)) * uBurstK;
  }
  L += Lb / (1.0 + 0.45 * dot(Lb, vec3(0.3, 0.5, 0.2)));   // (several bursts together: softly limited, never blown out)
  vec3 col = D * L * (0.85 + 0.3 * uPulse) * uStr;
  col /= 1.0 + 0.3 * dot(col, vec3(0.3, 0.5, 0.2));
  gl_FragColor = vec4(col, 0.0);   // (light only: no veil darkening what is behind it)
}`;
// the picture's own light, small: the faded picture averaged over 8 x 8 pixels
const LIGHT_FRAG = `${COMMON}
uniform vec2 uSrcPx; varying vec2 vUv;
void main() {
  vec3 c = vec3(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) c += seen(vUv + (vec2(float(i), float(j)) * 2.0 - 3.0) * uSrcPx);
  gl_FragColor = vec4(min(c / 16.0, vec3(4.0)), 1.0);
}`;
// laid over the picture as it is (premultiplied: mostly light added, a faint veil), a dither of one 8-bit level
const LAY_FRAG = `${COMMON}
uniform sampler2D tFluid;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 f = texture2D(tFluid, uv);
  if (f.a < 0.0005 && max(max(f.r, f.g), f.b) < 0.0003) discard;
  vec3 c = f.rgb * uGain * uFade;
  float n = (ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(47.0, 17.0)) - 1.0) / 255.0;
  c = pow(max(pow(max(c, 0.0), vec3(1.0 / 2.2)) + n, 0.0), vec3(2.2));
  gl_FragColor = vec4(c, f.a * uFade);
}`;

// ---- the music river: every played note lets its light go as a stream of fine powder and soft ink from its key, in
// its hand's colour; the stream drifts away from the lamp, rising and curling (an approach spiralling in toward the pool:
// long, low arcs from far keys), into a slowly turning pool in the dark side where the two hands' colours meet and marble,
// then dims and sinks away after 8-15 s. Each grain's place is a function of its age (t - when it left the key) alone.
// It is drawn as a fluid: the grains are first laid as soft specks into a smaller picture of their own (uMode 0), which
// is then drawn out along the flow (RIVER_FIELD: the pool's turning, the pull in toward it, the rise off the keys and a
// slowly changing curl) twice over (RIVER_LIC), so they run together into continuous wisps and marbled veils, as ink
// does in water; laid over the picture with a soft glow (RIVER_LAY); and a few of the finest grains are drawn sharp
// on top (uMode 1), a fine glitter in the ink.
// aE: when it leaves (s), pitch, hand (0 right, 1 left), velocity; aS: its own seeds (x, y, z) and its note's (w).
const RIVER_VERT = `${COMMON}${NOISE}
attribute vec4 aE, aS;
uniform float uT, uKick, uPulse, uAmt, uPx, uPoolR, uLife, uRGain, uMode; uniform vec2 uPool; uniform vec4 uKeyU[32]; uniform vec3 uHandC[2];
varying vec3 vCol; varying float vSoft;
void main() {
  float a = uT - aE.x;
  int pi = int(aE.y + 0.5);
  float ku = uKeyU[pi / 4][pi - 4 * (pi / 4)];
  float life = uLife * (0.55 + 0.45 * fract(aS.w * 7.13 + aS.y * 0.3));
  bool soft = aS.x < 0.2;
  bool off = a < 0.0 || a > life || aS.z > 0.25 + 0.75 * uAmt || ku < -0.5 || (uMode > 0.5 && (soft || aS.y > 0.3 || fract(aS.x * 13.7) > 0.5));
  vec2 S = vec2(ku * uAspect, uLineY + 0.012), C = uPool, d0 = S - C;
  float r0 = length(d0), th0 = atan(d0.y, d0.x);
  // the approach: in about 2-4 s (further from far keys), sweeping clockwise up over the near side into the pool
  float T1 = 1.8 + 2.4 * clamp(r0 / 1.3, 0.0, 1.0) + 0.9 * fract(aS.w * 3.1);
  float k = 1.0 - pow(1.0 - clamp(a / T1, 0.0, 1.0), 2.0);
  float rp = uPoolR * (0.05 + 0.95 * fract(aS.w * 5.7 + 0.08 * aS.x));
  float r = mix(r0, rp, k) * (1.0 - 0.3 * smoothstep(T1, life, a));
  float sweep = 1.5 + 0.7 * fract(aS.w * 2.3);
  float om = (0.3 + 0.25 * fract(aS.w * 9.1)) / (0.35 + 4.0 * r);           // (the pool turns faster within)
  float th = th0 - sweep * k - (om * max(a - 0.5 * T1, 0.0) + 0.3 * uKick) * k;
  vec2 pc = vec2(cos(th), sin(th)) * r;
  pc.y *= mix(1.0, mix(clamp(0.3 / max(r0, 0.01), 0.22, 1.0), 0.75, k), sin(3.14159 * min(k, 1.0)) * 0.8 + 0.2 * k);   // (long arcs kept low; the pool a little flattened)
  vec2 p = C + pc;
  // the stream's own wandering (shared by the note's grains: a thread), and each grain's spread about it (wider with age)
  float wa = a * 0.3;
  p += (0.008 + 0.018 * min(a / 4.0, 1.0)) * vec2(snoise(vec2(aS.w * 40.0, wa)), snoise(vec2(aS.w * 40.0 + 17.0, wa)));
  p += (0.002 + 0.012 * min(a / 5.0, 1.0)) * vec2(snoise(vec2(aS.x * 60.0, a * 0.5)), snoise(vec2(aS.y * 60.0, a * 0.5)));
  // the end: sinking away, toward the bottom
  float ts = life - 4.0;
  p.y -= 0.012 * max(a - ts, 0.0) * max(a - ts, 0.0);
  float I = aE.w * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(life - 3.5, life, a)) * (0.22 + 1.1 * exp(-a / 2.2));
  I *= smoothstep(uLineY - 0.01, uLineY + 0.03, p.y) * (0.8 + 0.4 * uPulse);
  vec3 hc = uHandC[int(aE.z + 0.5)];
  vCol = mix(hc, vec3(1.0), 0.55 * exp(-a / 0.7)) * I * uRGain;
  // in the fluid: a soft speck for each grain, and one in five a wide, faint puff of coloured ink (widening with age);
  // on top: the finest grains, sharp and faint
  vSoft = soft ? 1.0 : 0.0;
  float px = uMode < 0.5 ? (soft ? (22.0 + 30.0 * aS.y) * (0.7 + 0.6 * min(a / 6.0, 1.0)) : 6.0 + 5.0 * aS.y) : 1.6 + 1.6 * aS.y;
  px *= uPx;
  if (soft) vCol *= 0.1; else if (px < 1.6) { vCol *= px * px / 2.56; px = 1.6; }
  gl_PointSize = off ? 0.0 : px;
  vec2 uv = vec2(p.x / uAspect, p.y);
  if (uRight > 0.5) uv.x = 1.0 - uv.x;
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
const RIVER_FRAG = `
varying vec3 vCol; varying float vSoft;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float g = vSoft > 0.5 ? exp(-d2 * 2.5) * (1.0 - d2) : exp(-d2 * 3.0) * (1.0 - d2);
  gl_FragColor = vec4(vCol * g, 0.0);
}`;
// the flow the ink is drawn out along (a small picture of directions, in the picture's own measure): round the pool
// (clockwise, as the grains turn), drawn in toward it from further off, rising off the keys, and a slowly changing curl
// that folds it into marbling
const RIVER_FIELD = `${COMMON}${NOISE}${FLOW}
uniform vec2 uPool; uniform float uPoolR, uPh; varying vec2 vUv;
void main() {
  vec2 P = vec2(lampU(vUv) * uAspect, vUv.y);
  vec2 d = P - uPool; d.y /= 0.8;   // (the pool a little flattened)
  float r = max(length(d), 1e-4), R = uPoolR;
  vec2 v = vec2(d.y, -d.x) / r * (0.3 + 0.7 * smoothstep(0.0, 0.4 * R, r));
  v -= d / r * 0.45 * smoothstep(0.5 * R, 1.8 * R, r);
  v += (0.3 + 0.25 * exp(-r / R)) * curl(P * 2.6, uPh);   // (folding it, most in the pool: marbling, not rings)
  v = mix(v, vec2(0.35, 1.0), 0.7 * exp(-max(P.y - uLineY, 0.0) / 0.05));   // (rising off the keys)
  float m = length(v);
  v = v / max(m, 1e-4) * clamp(m, 0.35, 1.0);
  gl_FragColor = vec4(v.x / uAspect * (uRight > 0.5 ? -1.0 : 1.0), v.y, 0.0, 1.0);
}`;
// drawn out along the flow: an average along the stream line through each point, both ways (a line integral convolution)
const RIVER_LIC = `
uniform sampler2D tSrc, tField; uniform float uStep, uSeed; varying vec2 vUv;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 acc = texture2D(tSrc, vUv).rgb; float ws = 1.0;
  // (each point's first step a different share of a step: no beads along the lines, just a fine grain)
  float j = ign(gl_FragCoord.xy + uSeed);
  vec2 pf = vUv + texture2D(tField, vUv).xy * uStep * (j - 1.0), pb = vUv - texture2D(tField, vUv).xy * uStep * (j - 1.0);
  for (int i = 1; i <= 11; i++) {
    float w = exp(-float(i * i) / 50.0);
    pf += texture2D(tField, pf).xy * uStep; pb -= texture2D(tField, pb).xy * uStep;
    acc += (texture2D(tSrc, pf).rgb + texture2D(tSrc, pb).rgb) * w; ws += 2.0 * w;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}`;
// laid over the picture: the ink, a soft glow round it, softly limited (never blown out), a dither of one 8-bit level
const RIVER_LAY = `${COMMON}
uniform sampler2D tFluid; uniform vec2 uFPx; uniform float uRK, uLmax;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 f = texture2D(tFluid, uv).rgb, g = vec3(0.0);
  for (int i = 0; i < 8; i++) { float an = float(i) * 0.785398 + 0.3; g += texture2D(tFluid, uv + vec2(cos(an), sin(an)) * uFPx * 4.0).rgb; }
  vec3 c = (f + 0.5 * g / 8.0) * uRK;
  float l = dot(c, vec3(0.3, 0.5, 0.2));
  c *= uLmax * (1.0 - exp(-l / uLmax)) / max(l, 1e-6) * uFade;   // (softly limited to uLmax: the colours kept, never blown out)
  if (max(max(c.r, c.g), c.b) < 0.0003) discard;
  float n = (ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(47.0, 17.0)) - 1.0) / 255.0;
  c = pow(max(pow(max(c, 0.0), vec3(1.0 / 2.2)) + n, 0.0), vec3(2.2));
  gl_FragColor = vec4(c, 0.0);
}`;

// ---- the rising bubbles: a point each, placed by its own age alone. Two kinds share the shader: those always rising
// (aE.y < 0: a slot each, rising again and again from a fresh place, so a steady sparse rise across the width) and
// those a note lets go above its key (aE: when it leaves, pitch, hand, velocity). aS: size (its 5th power: mostly
// minute), place, shown (below the amount), phase. In P: from the lamp's edge (x, picture heights) and up (y).
const BUB_VERT = `${COMMON}
attribute vec4 aE, aS;
uniform float uT, uAmt, uPx, uBK, uLampFloor; uniform vec4 uKeyU[32]; uniform vec3 uHandC[2];
varying vec3 vRim, vGlint; varying float vPx;
float h1(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float sz = pow(aS.x, 5.0);                                  // (0 a minute speck .. 1 the rare bigger one)
  float vy = 0.026 + 0.12 * sz + 0.012 * aS.w;                // (rising: picture heights a second, the bigger faster)
  float top = 0.95 - uLineY;
  float x0, a, hEnd, tint = 0.0, K0 = 1.0; vec3 hc = vec3(1.0);
  bool off = aS.z >= uAmt;
  if (aE.y < 0.0) {
    float P = top / vy * (1.1 + 0.9 * aS.y), f = uT / P + aS.w, k = floor(f);
    a = (f - k) * P;
    x0 = h1(k * 7.13 + aS.y * 313.1 + aS.x * 17.0) * uAspect;
    hEnd = 0.3 + 0.7 * h1(k * 3.71 + aS.w * 97.3);
  } else {
    a = uT - aE.x;
    int pi = int(aE.y + 0.5);
    float ku = uKeyU[pi / 4][pi - 4 * (pi / 4)];
    off = off || ku < -0.5;
    x0 = ku * uAspect + (aS.y - 0.5) * 0.014;
    hEnd = 0.25 + 0.6 * fract(aS.w * 7.7 + aS.y * 3.1);
    hc = uHandC[int(aE.z + 0.5)]; tint = exp(-a / 1.6); K0 = 1.4;   // (a note's own a little brighter: its stream reads)
  }
  float life = hEnd * top / vy;
  off = off || a < 0.0 || a > life;
  // rising, with a gentle zigzag (wider and quicker for the bigger ones) and a slight drift, mostly away from the lamp
  float y = uLineY - 0.004 + vy * a;
  float wf = 1.6 + 2.6 * aS.w + 3.0 * sz, ph = 6.2832 * fract(aS.y * 9.1 + aS.w * 3.3);
  float x = x0 + (0.0012 + 0.009 * sz) * sin(wf * a + ph) + 0.0008 * sin(2.3 * wf * a + 1.7 * ph) + (0.004 + 0.01 * (aS.y - 0.5)) * a;
  float hr = (y - uLineY) / max(hEnd * top, 0.01);
  float fade = smoothstep(0.0, 0.025, y - uLineY + 0.004) * (1.0 - smoothstep(0.7, 1.0, hr)) * (0.85 + 0.15 * cos(wf * a + ph));   // (as it turns on its spiral)
  vec2 uv = vec2(x / uAspect, y);
  if (uRight > 0.5) uv.x = 1.0 - uv.x;
  vec2 P = vec2(x, y);
  // the light it catches: the lamp's (falling off across the picture as the picture's own does; a glint even far
  // from it), the picture's own round it, and the bursts of the keys near it
  float e = 1.0 - smoothstep(uFrom.x, uFrom.y, lampU(uv)); e = 1.0 - uDark * (1.0 - e);
  if (uInk > 0.5) fade *= smoothstep(0.35, 0.9, 1.0 - pow(e, uGamma));   // (on the paper: only as it goes dark, not over the lit music)
  vec3 lampC = mix(uLampCol, vec3(1.0, 0.97, 0.93), 0.5) * (uLampFloor + (1.0 - uLampFloor) * pow(e, 1.3));
  vec3 sc = vec3(0.0);
  for (int i = 0; i < 5; i++) { float an = float(i) * 1.2566; sc += seen(clamp(uv + (i == 0 ? vec2(0.0) : vec2(cos(an) / uAspect, sin(an)) * 0.035), vec2(0.002), vec2(0.998))); }
  sc = min(sc / 5.0, vec3(3.0));
  vec3 Lb = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    if (uFl[i].w <= 0.0) continue;
    vec2 F = vec2(lampU(uFl[i].xy) * uAspect, uFl[i].y), d = (P - F) / vec2(0.07, 0.11);
    Lb += uFlC[i] * min(uFl[i].w, 1.2) * exp(-dot(d, d));
  }
  float K = uBK * K0 * fade * uFade;
  vRim = (0.7 * sc + 1.1 * Lb + 0.35 * lampC + 0.35 * tint * hc) * K;
  vGlint = (1.1 * lampC + 0.7 * Lb + 0.25 * sc) * K;
  float px = (1.5 + 14.0 * sz) * uPx;
  vPx = px;
  if (px < 1.6) { float k2 = px * px / 2.56; vRim *= k2; vGlint *= k2; px = 1.6; }
  gl_PointSize = off ? 0.0 : px;
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
// a bubble: a thin bright rim, a glint toward the lamp and above, a faint caustic opposite, a nearly clear middle (the
// minute ones a speck of light)
const BUB_FRAG = `
uniform float uRight; varying vec3 vRim, vGlint; varying float vPx;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  if (vPx < 3.2) { float g = exp(-r2 * 3.0) * (1.0 - r2); gl_FragColor = vec4((0.6 * vRim + 0.5 * vGlint) * g, 0.0); return; }
  float r = sqrt(r2), w = min(0.35, 1.5 / vPx);
  float rim = smoothstep(1.0 - 2.2 * w, 1.0 - 0.8 * w, r) * (1.0 - smoothstep(1.0 - 0.6 * w, 1.0, r));
  float sd = uRight > 0.5 ? 1.0 : -1.0;
  rim *= 0.55 + 0.45 * smoothstep(-0.6, 0.8, dot(q / max(r, 1e-3), normalize(vec2(sd, 0.8))));   // (brighter on the lamp's side)
  vec2 gp = q - vec2(0.36 * sd, 0.4), cp = q - vec2(-0.3 * sd, -0.45);
  float glint = exp(-dot(gp, gp) / (0.02 + 1.0 / (vPx * vPx)));
  float caustic = 0.3 * exp(-dot(cp, cp) / 0.06) * smoothstep(0.95, 0.5, r);
  float body = 0.05 * (1.0 - r2);
  gl_FragColor = vec4(vRim * (rim + caustic + body) + vGlint * glint * 1.4, 0.0);
}`;

// ---- the gold flakes: a quad per flake, turned as the flake is; a thick disc of them turning slowly, faster within;
// each onset swells the swirl a little and brightens it
const FLAKE_VERT = `${COMMON}
attribute vec4 aS0, aS1;
uniform float uT, uPh, uSpin, uDens, uMir, uHu, uSz, uPulse; uniform vec3 uC, uAx1, uAx2, uAxN;
varying vec3 vP, vN, vTint; varying vec2 vCo; varying float vW, vLit, vSeed;
void main() {
  float rr = 0.1 + 0.9 * sqrt(aS0.x), a0 = TAU * aS0.y;
  float dens = fract(aS0.x * 7.31 + aS0.y * 3.17 + aS1.z * 1.7), sr = fract(aS0.z * 5.13 + aS1.x * 2.71), tint = fract(aS0.w * 9.7 + aS1.y * 4.3);
  // two loose spiral arms, turning as one, the inner part a little ahead (never winding up)
  float ang = a0 + 0.42 * sin(2.0 * a0 - 6.0 * rr) + uPh + 0.35 * sin(0.25 * uPh + 3.0 * rr) / (0.4 + rr);
  float br = 1.0 + 0.07 * sin(uPh * 0.4 + a0 * 3.0) + 0.06 * uPulse * (0.4 + rr);
  vec3 c = uC + (uAx1 * cos(ang) + uAx2 * sin(ang)) * rr * br + uAxN * (aS0.z - 0.5) * 0.9 * (1.0 - 0.55 * rr);
  c += uHu * 0.025 * vec3(sin(uT * 0.21 + TAU * aS1.y), sin(uT * 0.17 + TAU * aS1.z) - 0.3 * fract(uT * 0.01 + aS1.w), sin(uT * 0.13 + TAU * aS0.w));
  // tumbling
  vec3 k = normalize(vec3(aS1.y - 0.5, aS1.z - 0.5, aS1.w - 0.5) + 1e-3), n0 = normalize(cross(k, vec3(0.3, 0.9, 0.2)));
  float spin = TAU * aS0.w + (0.4 + 1.6 * aS1.x) * uSpin;
  vec3 n = n0 * cos(spin) + cross(k, n0) * sin(spin);
  vec3 t1 = normalize(cross(n, k + vec3(0.0, 0.01, 0.0))), t2 = cross(n, t1);
  float sz = uHu * uSz * (0.4 + 1.0 * sr * sr * sr);
  vec3 p = c + (t1 * position.x + t2 * position.y * 0.75) * sz;
  p.x *= uMir; n.x *= uMir;
  vP = p; vN = n; vCo = position.xy; vSeed = tint;
  vTint = tint < 0.72 ? vec3(1.0, 0.74, 0.36) : (tint < 0.9 ? vec3(1.0, 0.86, 0.62) : vec3(0.85, 0.88, 0.92));
  // denser with the music: a flake shows when the music is busy enough for it; the swirl's edge thins out
  vW = smoothstep(dens - 0.1, dens, uDens) * smoothstep(1.0, 0.45, rr);
  vec2 uv = toUV(p); float u = uRight > 0.5 ? 1.0 - uv.x : uv.x;
  vLit = mix(1.0, 0.35, smoothstep(0.55, 1.0, u)) * (0.85 + 0.45 * uPulse);      // (nearer the lamp, more of its light; brighter on a beat)
  gl_Position = projectionMatrix * vec4(p, 1.0);
}`;
const FLAKE_FRAG = `${COMMON}
uniform float uGlint;
varying vec3 vP, vN, vTint; varying vec2 vCo; varying float vW, vLit, vSeed;
void main() {
  if (vW <= 0.002) discard;
  float an = atan(vCo.y, vCo.x), rim = 0.78 + 0.16 * sin(an * 3.0 + vSeed * 40.0) + 0.08 * sin(an * 5.0 + vSeed * 13.0);
  if (length(vCo) > rim) discard;                       // (a torn, uneven flake)
  vec2 uv = gl_FragCoord.xy / uRes;
  float m = maskAt(uv);
  if (m <= 0.002) discard;
  vec3 V = normalize(-vP), n = normalize(vN);
  if (dot(n, V) < 0.0) n = -n;
  float g = pow(max(dot(n, normalize(uL + V)), 0.0), uGlint);
  vec3 col = vTint * uLampCol * vLit * (0.015 + 0.045 * max(dot(n, uL), 0.0) + 9.0 * g);
  for (int i = 0; i < 5; i++) {
    if (uFl[i].w <= 0.0) continue;
    vec3 D = normalize(uFl[i].xyz - vP);
    col += vTint * uFlC[i] * uFl[i].w * 0.5 * pow(max(dot(n, normalize(D + V)), 0.0), uGlint * 2.0);
  }
  gl_FragColor = vec4(col * m * vW * uGain, 0.0);
}`;

// a repeatable sequence of random numbers (the same every time)
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// The music over time, once per piece, as tables (so a pure function of t):
//   drive: loudness (each note's velocity dying away over about a second) and how busy it is (notes begun over the last
//          two seconds), each scaled by its own 90th percentile, mixed and smoothed both ways in time; cum: its running
//          total;
//   beats: the onsets, those within 40 ms as one (a chord, or both hands together), each with a strength from its
//          notes' velocities (summed: a chord is stronger; scaled by the piece's 90th percentile, at most 1.3);
//   pulse: each beat's swell, PULSE.attack to rise (a smooth ease in) and PULSE.decay to die away, summed and softly
//          limited (busy passages swell more, never without bound); kick: its running total, the flow's push.
// Read with a Catmull-Rom spline between the table's points (FINE per second), so they are smooth to the eye.
const RATE = 30, FINE = 120;
const PULSE = { attack: 0.07, decay: 0.55, limit: 0.7 };
function musicTable(piece) {
  const notes = piece && piece.notes ? piece.notes : [];
  const t0 = -3, t1 = (piece && piece.duration ? piece.duration : notes.reduce((m, n) => Math.max(m, n.onset + n.dur), 0)) + 4;
  const n = Math.max(2, Math.ceil((t1 - t0) * RATE) + 1);
  const loud = new Float32Array(n), busy = new Float32Array(n);
  for (const nt of notes) {
    const v = nt.vel ?? 0.7, a = Math.max(0, Math.floor((nt.onset - t0) * RATE)), end = Math.min(n - 1, Math.ceil((nt.onset + nt.dur + 0.3 - t0) * RATE));
    for (let i = a; i <= end; i++) { const dt = t0 + i / RATE - nt.onset; if (dt >= 0) loud[i] += v * Math.exp(-dt / 1.1); }
    const b = Math.min(n - 1, Math.ceil((nt.onset + 2 - t0) * RATE));
    for (let i = a; i <= b; i++) { const dt = t0 + i / RATE - nt.onset; if (dt >= 0 && dt < 2) busy[i] += 0.5; }
  }
  const p90 = (arr) => { const s = Array.from(arr).filter((x) => x > 1e-4).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length * 0.9)] : 1; };
  const lq = p90(loud) || 1, bq = p90(busy) || 1;
  const drive = new Float32Array(n);
  for (let i = 0; i < n; i++) drive[i] = Math.min(1.2, 0.6 * loud[i] / lq + 0.4 * busy[i] / bq);
  const k = 1 - Math.exp(-1 / (RATE * 0.6));
  for (let i = 1; i < n; i++) drive[i] += (drive[i - 1] - drive[i]) * (1 - k);
  for (let i = n - 2; i >= 0; i--) drive[i] += (drive[i + 1] - drive[i]) * (1 - k);
  const cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + (drive[i - 1] + drive[i]) * 0.5 / RATE;
  const sorted = notes.slice().sort((x, y) => x.onset - y.onset), beats = [];
  for (const nt of sorted) { const last = beats[beats.length - 1]; if (last && nt.onset - last.t < 0.04) { last.s += nt.vel ?? 0.7; last.p += nt.pitch; last.n++; } else beats.push({ t: nt.onset, s: nt.vel ?? 0.7, p: nt.pitch, n: 1 }); }
  for (const b of beats) b.p /= b.n;   // (its keys' middle)
  const bs = beats.map((b) => b.s).sort((x, y) => x - y), bq9 = bs.length ? bs[Math.floor(bs.length * 0.9)] : 1;
  for (const b of beats) b.s = Math.min(1.3, b.s / bq9);
  // the pulse, on the fine grid: (1 - e^(-a/attack))^2 e^(-a/decay) for each beat, a seconds after it
  const nf = Math.max(2, Math.ceil((t1 - t0) * FINE) + 1), raw = new Float32Array(nf);
  const span = Math.ceil(PULSE.decay * 7 * FINE);
  for (const b of beats) {
    const i0 = Math.max(0, Math.ceil((b.t - t0) * FINE));
    for (let i = i0; i < Math.min(nf, i0 + span); i++) { const a = t0 + i / FINE - b.t; if (a < 0) continue; const r = 1 - Math.exp(-a / PULSE.attack); raw[i] += b.s * r * r * Math.exp(-a / PULSE.decay); }
  }
  const pulse = new Float32Array(nf), kick = new Float64Array(nf);
  for (let i = 0; i < nf; i++) pulse[i] = raw[i] / (1 + PULSE.limit * raw[i]);
  for (let i = 1; i < nf; i++) kick[i] = kick[i - 1] + (pulse[i - 1] + pulse[i]) * 0.5 / FINE;
  // Catmull-Rom between the points of a table (rate per second)
  const spline = (arr, rate, t) => {
    const len = arr.length, f = (t - t0) * rate;
    if (f <= 0) return arr[0];
    if (f >= len - 1) return arr[len - 1];
    const i = Math.floor(f), w = f - i, p0 = arr[Math.max(0, i - 1)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(len - 1, i + 2)];
    return p1 + 0.5 * w * (p2 - p0 + w * (2 * p0 - 5 * p1 + 4 * p2 - p3 + w * (3 * (p1 - p2) + p3 - p0)));
  };
  return {
    drive: (t) => (t < t0 || t > t1 ? 0 : Math.max(0, spline(drive, RATE, t))),
    cum: (t) => (t < t0 ? 0 : t > t1 ? cum[n - 1] : spline(cum, RATE, t)),
    pulse: (t) => (t < t0 || t > t1 ? 0 : Math.max(0, spline(pulse, FINE, t))),
    kick: (t) => (t < t0 ? 0 : t > t1 ? kick[nf - 1] : spline(kick, FINE, t)),
    // the beats from `back` seconds ago up to t: [age, strength, pitch (its keys' middle)], the latest first
    beats: (t, back) => {
      let a = 0, b = beats.length; while (a < b) { const m = (a + b) >> 1; if (beats[m].t <= t) a = m + 1; else b = m; }
      const out = [];
      for (let i = a - 1; i >= 0 && t - beats[i].t <= back; i--) out.push([t - beats[i].t, beats[i].s, beats[i].p]);
      return out;
    },
  };
}

export function createFloat() {
  const rand = mulberry32(0x0f10a7ed);
  const cam = new THREE.PerspectiveCamera(FLOAT.fov, 16 / 9, 0.5, 200);
  const tanH = Math.tan((FLOAT.fov / 2) * Math.PI / 180);
  const U = (v) => ({ value: v });
  // the uniforms every material shares (the same objects, so one update serves all)
  const shared = {
    tScene: U(null), uRes: U(new THREE.Vector2(1, 1)), uFrom: U(new THREE.Vector2(0.1, 0.95)), uRight: U(0), uGamma: U(2.2), uHot: U(1), uKeep: U(0.4), uDark: U(1), uDarkMax: U(1), uApply: U(1),
    uLineY: U(0), uGain: U(1), uFade: U(1), uAspect: U(16 / 9), uTanH: U(tanH), uInk: U(0), uProt: U(new THREE.Vector2(0.05, 0.3)), uReach: U(new THREE.Vector2(0.5, 0.9)), uBase: U(new THREE.Vector2(...FLOAT.base)),
    uL: U(new THREE.Vector3()), uLampCol: U(new THREE.Color(FLOAT.lamp.color)),
    uFl: U(Array.from({ length: 5 }, () => new THREE.Vector4())), uFlC: U(Array.from({ length: 5 }, () => new THREE.Color())),
  };
  const premul = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const additive = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const mat = (uniforms, vert, frag, blend, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, ...blend, ...o });
  const built = {};
  const quadVert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- the rising mist: its own smaller picture (soft, so this costs little), lit partly by the picture's own light
  // (made smaller still: lightRT), then laid over
  function buildMist() {
    const M = FLOAT.mist;
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    const lightRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    const quad = (m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); return sc; };
    const lm = new THREE.ShaderMaterial({ uniforms: { ...shared, uSrcPx: U(new THREE.Vector2()) }, vertexShader: quadVert, fragmentShader: LIGHT_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const mu = { tLight: U(lightRT.texture), uLightPx: U(new THREE.Vector2()), uT: U(0), uPh: U(0), uPulse: U(0), uDrive: U(0), uAmt: U(0.5), uStr: U(1), uRise: U(0), uHs: U(0.15), uWisps: U(2), uLampK: U(0.2), uSceneK: U(1), uBurstK: U(1), uBeat: U(Array.from({ length: 6 }, () => new THREE.Vector4())) };
    const mm = new THREE.ShaderMaterial({ uniforms: { ...shared, ...mu }, vertexShader: quadVert, fragmentShader: MIST_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const lay = mat({ tFluid: U(rt.texture) }, quadVert, LAY_FRAG, premul);
    const lightScene = quad(lm), mistScene = quad(mm), layScene = quad(lay);
    return {
      update(o, tb) {
        const { t } = o, u = mm.uniforms, v = M[o.view];
        const drive = Math.min(1, tb.drive(t)), cum = tb.cum(t), kick = tb.kick(t), pulse = tb.pulse(t);
        u.uT.value = t; u.uPh.value = 0.05 * t + 0.1 * cum + 0.35 * kick; u.uPulse.value = Math.min(1.2, pulse); u.uDrive.value = drive;
        u.uRise.value = 0.01 * t + 0.006 * cum + 0.015 * kick;   // (it hangs: a slow rise, mostly drifting)
        // the amount: 0 nothing, then a faint breath, gentle at 0.5, rich at 1, evenly to the eye (the light it adds,
        // M.amount.k * a^M.amount.pow; how high it hangs and how many threads rise from it grow with it too)
        const a = Math.max(0, Math.min(1, o.amount)), A = M.amount;
        u.uAmt.value = a; u.uHs.value = A.hs[0] + (A.hs[1] - A.hs[0]) * a; u.uWisps.value = A.wisps * a;
        u.uStr.value = (M.strength[0] + (M.strength[1] - M.strength[0]) * o.fade.dark) * A.k * Math.pow(a, A.pow);
        u.uLampK.value = v.lamp; u.uSceneK.value = v.scene; u.uBurstK.value = v.burst;
        const beats = tb.beats(t, 7);
        for (let i = 0; i < 6; i++) { const b = beats[i]; u.uBeat.value[i].set(b ? b[0] : 0, b ? b[1] : 0, b ? o.keyAt(b[2]) : 0, 0); }
        return 1;
      },
      draw(renderer, target, o) {
        const sz = (r, w, h) => { if (r.width !== w || r.height !== h) r.setSize(w, h); };
        sz(lightRT, Math.max(8, Math.round(o.W / 8)), Math.max(8, Math.round(o.H / 8)));
        lm.uniforms.uSrcPx.value.set(1 / o.W, 1 / o.H);
        renderer.setRenderTarget(lightRT); renderer.render(lightScene, ortho);
        const s = Math.min(1, M.res / o.H);
        sz(rt, Math.max(16, Math.round(o.W * s)), Math.max(16, Math.round(o.H * s)));
        renderer.setRenderTarget(rt); renderer.render(mistScene, ortho);
        shared.uGain.value = M[o.view].gain;
        renderer.setRenderTarget(target); renderer.render(layScene, ortho);
      },
      dispose() { rt.dispose(); lightRT.dispose(); lm.dispose(); mm.dispose(); lay.dispose(); },
    };
  }

  // ---- the music river: every grain of the piece made once (when the piece changes), sorted by when it leaves its
  // key; each frame draws those that left in the last `life` seconds
  function buildRiver() {
    const R = FLOAT.river;
    const ru = { uRGain: U(1), uT: U(0), uKick: U(0), uPulse: U(0), uAmt: U(0.5), uPx: U(1), uPoolR: U(0.15), uLife: U(R.life), uPool: U(new THREE.Vector2()),
      uKeyU: U(Array.from({ length: 32 }, () => new THREE.Vector4(-1, -1, -1, -1))), uHandC: U([new THREE.Color('#7fb0ff'), new THREE.Color('#5fe0c8')]) };
    const mInk = mat({ ...ru, uMode: U(0) }, RIVER_VERT, RIVER_FRAG, additive), mFine = mat({ ...ru, uMode: U(1), uPx: U(1), uRGain: U(1) }, RIVER_VERT, RIVER_FRAG, additive);
    const rt = () => new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    const inkRT = rt(), licRT = rt(), fieldRT = rt();
    const fm = new THREE.ShaderMaterial({ uniforms: { ...shared, uPool: ru.uPool, uPoolR: ru.uPoolR, uPh: U(0) }, vertexShader: quadVert, fragmentShader: RIVER_FIELD, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const lm = new THREE.ShaderMaterial({ uniforms: { tSrc: U(null), tField: U(fieldRT.texture), uStep: U(0.005), uSeed: U(0) }, vertexShader: quadVert, fragmentShader: RIVER_LIC, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const lay = mat({ tFluid: U(inkRT.texture), uFPx: U(new THREE.Vector2()), uRK: U(1), uLmax: U(0.5) }, quadVert, RIVER_LAY, additive);
    const quad = (mm) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mm); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); return sc; };
    const fieldScene = quad(fm), licScene = quad(lm), layScene = quad(lay);
    let g = null, inkPts = null, finePts = null, times = null, piece;
    const inkScene = new THREE.Scene(), fineScene = new THREE.Scene(), clear = new THREE.Color();
    function make(pc, handOf) {
      if (g) { inkScene.remove(inkPts); fineScene.remove(finePts); g.dispose(); }
      const notes = (pc && pc.notes ? pc.notes : []).slice().sort((x, y) => x.onset - y.onset), list = [];
      const rnd = mulberry32(0x5eed1e), B = R.busy;
      let lo = 0, hi = 0;
      for (const n of notes) {
        // how busy the music is round it (notes a second within B.win s): a busy passage lets each note go with less
        // light and fewer grains, so the pool fills to about the same light as a slow one (never blown out)
        while (notes[lo].onset < n.onset - B.win) lo++;
        while (hi < notes.length && notes[hi].onset <= n.onset + B.win) hi++;
        const f = Math.min(1, Math.pow(B.ref / ((hi - lo) / (2 * B.win)), B.pow)), kf = Math.max(B.min, f);
        const vel = n.vel ?? 0.7, k = Math.max(3, Math.round((R.grains[0] + (R.grains[1] - R.grains[0]) * Math.min(1, vel)) * kf)), ns = rnd(), hand = handOf ? handOf(n) : (n.pitch < 60 ? 1 : 0);
        const span = Math.min(n.dur || 0.3, 1.6) * 0.8;   // (a held note keeps letting its light go: a thread as long as it sounds)
        for (let i = 0; i < k; i++) { const sx = rnd(), sy = rnd(), sz = rnd(); list.push([n.onset + span * Math.pow(rnd(), 1.4), n.pitch, hand, (0.35 + 0.65 * Math.min(1, vel)) * f / kf, sx, sy, sz, ns]); }
      }
      list.sort((x, y) => x[0] - y[0]);
      const N = list.length, E = new Float32Array(N * 4), Sd = new Float32Array(N * 4);
      times = new Float32Array(N);
      list.forEach((r, i) => { E.set(r.slice(0, 4), i * 4); Sd.set(r.slice(4), i * 4); times[i] = r[0]; });
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setAttribute('aS', new THREE.BufferAttribute(Sd, 4));
      inkPts = new THREE.Points(g, mInk); inkPts.frustumCulled = false; inkScene.add(inkPts);
      finePts = new THREE.Points(g, mFine); finePts.frustumCulled = false; fineScene.add(finePts);
    }
    const lower = (x) => { let a = 0, b = times.length; while (a < b) { const c = (a + b) >> 1; if (times[c] < x) a = c + 1; else b = c; } return a; };
    return {
      update(o, tb) {
        if (piece !== o.piece || !g) { piece = o.piece; make(o.piece, o.handOf); }
        const { t, aspect, tall } = o, u = ru, am = Math.max(0, Math.min(1, o.amount)), A = R.amount;
        u.uT.value = t; u.uKick.value = tb.kick(t); u.uPulse.value = Math.min(1.2, tb.pulse(t)); u.uAmt.value = am;
        u.uLife.value = R.life; u.uRGain.value = R.gain[o.view];
        // the amount: 0 nothing, then more grains, a wider pool and more light, evenly to the eye
        lay.uniforms.uRK.value = A.k * Math.pow(am, A.pow); lay.uniforms.uLmax.value = R.lmax[0] + (R.lmax[1] - R.lmax[0]) * am;
        mFine.uniforms.uRGain.value = R.gain[o.view] * R.fine * Math.pow(am, A.pow);
        const top = 0.95, pu = (tall ? R.pool.u.tall : R.pool.u.wide) * aspect;
        u.uPool.value.set(pu + 0.035 * Math.sin(t / 37) * aspect, o.lineY + R.pool.h * (top - o.lineY) + 0.04 * Math.sin(t / 29 + 1));
        u.uPoolR.value = Math.min(R.pool.r[0] + (R.pool.r[1] - R.pool.r[0]) * am, (1 - pu / aspect) * aspect * 0.85 + 0.03);   // (kept within the picture: the ink is drawn out round it)
        fm.uniforms.uPh.value = 0.06 * t + 0.3 * tb.cum(t) + 0.4 * u.uKick.value;
        for (let i = 0; i < 32; i++) u.uKeyU.value[i].set(...[0, 1, 2, 3].map((j) => { const p = i * 4 + j; return p >= 21 && p <= 108 ? o.keyAt(p) : -1; }));
        if (o.handColors) for (let h = 0; h < 2; h++) if (o.handColors[h]) u.uHandC.value[h].copy(o.handColors[h]);
        const a = lower(t - R.life - 0.01), b = am > 0 ? lower(t + 1e-4) : a;
        g.setDrawRange(a, Math.max(0, b - a));
        return b - a;
      },
      draw(renderer, target, o) {
        if (!(o.amount > 0) || !g || g.drawRange.count <= 0) return;
        const sz = (r, w, h) => { if (r.width !== w || r.height !== h) r.setSize(w, h); };
        const s = Math.min(1, R.res / o.H), w = Math.max(16, Math.round(o.W * s)), h = Math.max(16, Math.round(o.H * s));
        sz(inkRT, w, h); sz(licRT, w, h); sz(fieldRT, Math.max(16, Math.round(R.fieldRes * o.W / o.H)), R.fieldRes);
        shared.uGain.value = 1;
        renderer.setRenderTarget(fieldRT); renderer.render(fieldScene, ortho);
        // the grains as soft specks, in their own smaller picture
        renderer.getClearColor(clear); const ca = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(inkRT); renderer.clear(true, false, false);
        renderer.setClearColor(clear, ca);
        mInk.uniforms.uPx.value = h / 1080;
        renderer.render(inkScene, ortho);
        // drawn out along the flow, twice (ink -> lic -> ink)
        lm.uniforms.uStep.value = R.step;
        lm.uniforms.tSrc.value = inkRT.texture; lm.uniforms.uSeed.value = 0; renderer.setRenderTarget(licRT); renderer.render(licScene, ortho);
        lm.uniforms.tSrc.value = licRT.texture; lm.uniforms.uSeed.value = 37; renderer.setRenderTarget(inkRT); renderer.render(licScene, ortho);
        // laid over, and the finest grains on top
        lay.uniforms.uFPx.value.set(1 / w, 1 / h);
        renderer.setRenderTarget(target); renderer.render(layScene, ortho);
        mFine.uniforms.uPx.value = o.H / 1080;
        renderer.render(fineScene, ortho);
      },
      dispose() { if (g) g.dispose(); mInk.dispose(); mFine.dispose(); fm.dispose(); lm.dispose(); lay.dispose(); inkRT.dispose(); licRT.dispose(); fieldRT.dispose(); },
    };
  }

  // ---- the rising bubbles: the slots always rising (made once), and the bubbles of the notes (made once per piece,
  // sorted by when they leave their keys; each frame draws those that left within the longest life)
  function buildBubbles() {
    const B = FLOAT.bubbles;
    const bu = { uT: U(0), uAmt: U(0.5), uPx: U(1), uBK: U(1), uLampFloor: U(B.lampFloor),
      uKeyU: U(Array.from({ length: 32 }, () => new THREE.Vector4(-1, -1, -1, -1))), uHandC: U([new THREE.Color('#7fb0ff'), new THREE.Color('#5fe0c8')]) };
    const m = mat(bu, BUB_VERT, BUB_FRAG, additive);
    const scene = new THREE.Scene();
    const geo = (E, Sd) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(E.length / 4 * 3), 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setAttribute('aS', new THREE.BufferAttribute(Sd, 4)); return g; };
    const pts = (g) => { const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p; };
    // the slots always rising
    const rA = mulberry32(0xb0bb1e), NA = B.slots, EA = new Float32Array(NA * 4), SA = new Float32Array(NA * 4);
    for (let i = 0; i < NA; i++) { EA.set([0, -1, 0, 1], i * 4); SA.set([rA(), rA(), rA(), rA()], i * 4); }
    const gA = geo(EA, SA); pts(gA);
    let gN = null, pN = null, times = null, piece, maxLife = 25;
    function make(pc, handOf) {
      if (gN) { scene.remove(pN); gN.dispose(); }
      const notes = (pc && pc.notes ? pc.notes : []).slice().sort((x, y) => x.onset - y.onset), list = [], Bz = B.busy;
      const rnd = mulberry32(0xb0b5eed);
      let lo = 0, hi = 0;
      for (const n of notes) {
        while (notes[lo].onset < n.onset - Bz.win) lo++;
        while (hi < notes.length && notes[hi].onset <= n.onset + Bz.win) hi++;
        const kf = Math.max(Bz.min, Math.min(1, Math.pow(Bz.ref / ((hi - lo) / (2 * Bz.win)), Bz.pow)));   // (busy passages: fewer from each note)
        const vel = Math.min(1, n.vel ?? 0.7), hand = handOf ? handOf(n) : (n.pitch < 60 ? 1 : 0);
        const k = Math.round((B.perNote[0] + (B.perNote[1] - B.perNote[0]) * Math.pow(vel, 1.5)) * kf + rnd() * 0.99);
        const span = 0.25 + Math.min(n.dur || 0.3, 1.5) * 0.6;   // (a small stream while it sounds)
        for (let i = 0; i < k; i++) list.push([n.onset + span * Math.pow(rnd(), 1.3), n.pitch, hand, vel, Math.pow(rnd(), 1.4), rnd(), rnd(), rnd()]);
      }
      list.sort((x, y) => x[0] - y[0]);
      const N = list.length, E = new Float32Array(Math.max(1, N) * 4), Sd = new Float32Array(Math.max(1, N) * 4);
      times = new Float32Array(N);
      list.forEach((r, i) => { E.set(r.slice(0, 4), i * 4); Sd.set(r.slice(4), i * 4); times[i] = r[0]; });
      gN = geo(E, Sd); pN = pts(gN);
    }
    const lower = (x) => { let a = 0, b = times.length; while (a < b) { const c = (a + b) >> 1; if (times[c] < x) a = c + 1; else b = c; } return a; };
    return {
      update(o) {
        if (piece !== o.piece || !gN) { piece = o.piece; make(o.piece, o.handOf); }
        const am = Math.max(0, Math.min(1, o.amount));
        bu.uT.value = o.t; bu.uAmt.value = am; bu.uPx.value = o.H / 1080; bu.uBK.value = B.gain[o.view];
        // the longest a bubble lives: from the keys to the top at the slowest rise
        maxLife = (0.95 - o.lineY) / 0.026 + 0.5;
        for (let i = 0; i < 32; i++) bu.uKeyU.value[i].set(...[0, 1, 2, 3].map((j) => { const p = i * 4 + j; return p >= 21 && p <= 108 ? o.keyAt(p) : -1; }));
        if (o.handColors) for (let h = 0; h < 2; h++) if (o.handColors[h]) bu.uHandC.value[h].copy(o.handColors[h]);
        const a = lower(o.t - maxLife), b = am > 0 ? lower(o.t + 1e-4) : a;
        gN.setDrawRange(a, Math.max(0, b - a));
        gA.setDrawRange(0, am > 0 ? NA : 0);
        return am > 0 ? Math.round(NA * am) + (b - a) : 0;
      },
      draw(renderer, target, o) {
        if (!(o.amount > 0)) return;
        renderer.setRenderTarget(target); renderer.render(scene, ortho);
      },
      dispose() { gA.dispose(); if (gN) gN.dispose(); m.dispose(); },
    };
  }

  // ---- the gold flakes
  function buildFlakes() {
    const R = FLOAT.flakes, N = R.max;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const s0 = new Float32Array(N * 4), s1 = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) { s0[i] = rand(); s1[i] = rand(); }
    g.setAttribute('aS0', new THREE.InstancedBufferAttribute(s0, 4)); g.setAttribute('aS1', new THREE.InstancedBufferAttribute(s1, 4));
    const fu = { uT: U(0), uPh: U(0), uSpin: U(0), uDens: U(1), uMir: U(1), uHu: U(1), uSz: U(0.0036), uPulse: U(0), uC: U(new THREE.Vector3()), uAx1: U(new THREE.Vector3()), uAx2: U(new THREE.Vector3()), uAxN: U(new THREE.Vector3()), uGlint: U(R.glint) };
    const m = mat(fu, FLAKE_VERT, FLAKE_FRAG, additive);
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(mesh);
    return {
      scene,
      update(o, tb, region) {
        const { t, aspect, y0, y1 } = o, [x0, x1] = region;
        const d = R.depth, hu = 2 * d * tanH, drive = Math.min(1, tb.drive(t)), cum = tb.cum(t), kick = tb.kick(t), pulse = tb.pulse(t);
        const cx = (x0 + x1) / 2, cy = y0 + 0.55 * (y1 - y0);
        const u = m.uniforms;
        // turning with the music: faster when it is loud and busy, pushed on by each beat (and tumbling with it)
        u.uT.value = t; u.uPh.value = R.phase[0] * t + R.phase[1] * cum + 0.12 * kick; u.uSpin.value = t + 0.8 * cum + 1.5 * kick;
        u.uDens.value = Math.min(1, 0.45 + 0.6 * drive); u.uPulse.value = Math.min(1.2, pulse);
        u.uMir.value = o.right ? -1 : 1; u.uHu.value = hu;
        u.uC.value.set((2 * cx - 1) * tanH * aspect * d, (2 * cy - 1) * tanH * d, -d);
        // the swirl's disc, tilted back a little (seen from just above), fitted to the region
        const rx = 0.5 * (x1 - x0) * aspect * hu * 0.95, ry = 0.5 * (y1 - y0) * hu * 0.95;
        u.uAx1.value.set(rx, 0, 0); u.uAx2.value.set(0, ry * 0.95, -ry * 0.3); u.uAxN.value.set(0, 0.6, 0.8).multiplyScalar(Math.min(rx, ry) * 0.35);
        const n = Math.round(R.min + (R.max - R.min) * o.amount);
        g.instanceCount = n;
        return n;
      },
      draw(renderer, target) {
        renderer.setRenderTarget(target);
        renderer.render(scene, cam);
      },
      dispose() { g.dispose(); m.dispose(); },
    };
  }

  let table = null, tablePiece;
  return {
    // o: { kind, t, amount (0..1), piece, W, H (the drawing's size in pixels), lineY (the keyboard's line of light,
    // share of the height from the bottom), right (the lamp on the right), view ('keys' or 'comb'), scene (the picture's
    // texture before the fade), fade: { from, gamma, hot, keep, dark }, flashes: [{ x, y (shares of the picture), heat,
    // color }], fadeAll (the whole picture's fade in and out, 0..1), keyU (each key's place across the picture, share of
    // the width, by pitch), handOf (a note's hand: 0 right, 1 left), handColors ([right, left]) }. Returns how many
    // things it drew.
    draw(renderer, target, o) {
      const kind = FLOAT_KINDS.includes(o.kind) && o.kind !== 'none' ? o.kind : null;
      if (!kind) return 0;
      // what is drawn: one look, or the mist with the bubbles rising through it
      const parts = kind === 'mistbubbles' ? ['mist', 'bubbles'] : [kind];
      for (const p of parts) if (!built[p]) built[p] = p === 'mist' ? buildMist() : p === 'river' ? buildRiver() : p === 'bubbles' ? buildBubbles() : buildFlakes();
      if (tablePiece !== o.piece) { table = musicTable(o.piece); tablePiece = o.piece; }
      const tall = o.W < o.H, aspect = o.W / o.H, fluid = kind !== 'flakes';
      cam.aspect = aspect; cam.updateProjectionMatrix();
      const s = shared;
      s.tScene.value = o.scene; s.uRes.value.set(o.W, o.H); s.uRight.value = o.right ? 1 : 0;
      s.uFrom.value.copy(o.fade.from); s.uGamma.value = o.fade.gamma; s.uHot.value = o.fade.hot; s.uKeep.value = o.fade.keep; s.uDark.value = o.fade.dark; s.uApply.value = o.fade.apply ?? 1;
      // the fade's darkness at the far edge (the dark side is measured against it, so a long fade still has one)
      const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
      s.uDarkMax.value = Math.max(0.05, sm(o.fade.from.x, o.fade.from.y, 1));
      const am = o.amount, R = FLOAT.reach;
      const rs = o.view === 'keys' ? 0 : R.comb;   // (on the paper, a little further into the dark: the paper stays light longer)
      s.uReach.value.set(R.a0[0] + (R.a1[0] - R.a0[0]) * am + rs, Math.min(1, R.a0[1] + (R.a1[1] - R.a0[1]) * am + rs * 0.5));
      s.uLineY.value = o.lineY; s.uAspect.value = aspect; s.uFade.value = o.fadeAll ?? 1;
      s.uProt.value.set(...(o.view === 'keys' ? FLOAT.protect.keys : FLOAT.protect.comb));
      s.uGain.value = (o.view === 'keys' ? FLOAT.gain.keys : FLOAT.gain.comb) * (0.7 + 0.6 * o.amount);
      const ld = FLOAT.lamp.dir; s.uL.value.set(o.right ? -ld[0] : ld[0], ld[1], ld[2]).normalize();
      // the key flashes: for the flakes, small lights at their keys a little in front of them; for the fluids, their
      // places in the picture
      for (let i = 0; i < 5; i++) {
        const f = o.flashes && o.flashes[i], dF = 8.5, w = f ? Math.min(1.5, f.heat) * (o.view === 'keys' ? 1 : 0.8) : 0;
        if (!f) s.uFl.value[i].set(0, 0, 0, 0);
        else if (fluid) s.uFl.value[i].set(f.x, f.y, 0, w);
        else s.uFl.value[i].set((2 * f.x - 1) * tanH * aspect * dF, (2 * f.y - 1) * tanH * dF + 0.3, -dF, w);
        if (f) s.uFlC.value[i].copy(f.color);
      }
      const rv = o.view === 'keys' ? FLOAT.region.keys : FLOAT.region.comb, reg = tall ? rv.tall : rv.wide;
      const y0 = o.lineY + FLOAT.region.gap, y1 = FLOAT.region.top;
      s.uInk.value = o.view === 'keys' ? 0 : 1;
      s.uBase.value.set(...FLOAT.base);
      // a key's place across the picture, from the lamp's edge (pitch, or a chord's middle: between its keys)
      const keyAt = (p) => { const k = o.keyU || [], i = Math.max(21, Math.min(108, Math.floor(p))), j = Math.min(108, i + 1), w = Math.max(0, Math.min(1, p - i)); const x = (k[i] ?? 0.5) * (1 - w) + (k[j] ?? 0.5) * w; return o.right ? 1 - x : x; };
      let count = 0;
      const keep = renderer.autoClear;
      renderer.autoClear = false;
      for (const p of parts) { count += built[p].update({ ...o, aspect, tall, y0, y1, keyAt }, table, reg); built[p].draw(renderer, target, { ...o, kind: p }); }
      renderer.autoClear = keep;
      return count;
    },
    dispose() { for (const k of Object.keys(built)) built[k].dispose(); },
  };
}
