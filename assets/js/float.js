// "In the dark" (the Look tab's choice with Side light in the hand pictures): something living in the side away from the
// lamp. Nothing is cut out or masked: what is there is seen by the light that reaches it, and fades into the dark as that
// light falls off. Three choices:
//   mist    "Rising mist": a fine, pale, luminous haze hanging low over the keys and drifting slowly (thinning out fast
//           with height, never climbing the picture); it glows where the lamp still reaches, carries the light of the
//           glowing notes and lit keys round it, and each key's burst lights the haze just above that key in the hand's
//           colour; the louder onsets and chords send up small, slow swells of it.
//   river   "Music river": the music just played flows into the dark: each note lets its light go from its key as a
//           stream of fine glowing dust in its hand's colour, thrown up a little off the key, then flowing low along
//           just above the keys away from the lamp into a slowly turning eddy low in the dark side, where both hands'
//           colours mix; the eddy rises and spreads as it turns, and the dust fades as it drifts up, after 8-15 s
//           (a melody leaves a thread, a chord a puff, a fast run a braid).
// Amount: 0 nothing (mist and river), then evenly more to the eye up to rich at 1.
//   riverrise "Rising river": the same dust and the same low eddy, but each burst of notes (a phrase, or at most a few
//           seconds of them) feeds an eddy of its own, which then lifts slowly up through the dark while widening, a
//           rising, opening vortex of dust; a fresh one forms low as the old one rises and fades near the top.
//   galaxy  "Dust galaxy": the dust flows from the keys to the middle of the dark side and settles into a slowly turning
//           spiral galaxy: a soft bright core, two arms of glowing dust in both hands' colours (each note's dust a
//           clump of brighter stars along an arm, spiralling in, the inner parts turning faster), fainter dust between
//           and a halo of fine grains; it grows and brightens with how much has been played recently, and the beats
//           brighten its core.
//   galaxies "Growing galaxy": one galaxy for the whole piece (29 Nov 2026: the user found several galaxies did not
//           look good). Every note's dust flows to it and stays, so it starts as a small glowing knot at the first
//           notes and grows, ring by ring, to its full size at the last note: each note's dust settles on the edge it
//           has then (the galaxy's radius follows how much has been played: its area the music so far), on two arms
//           spiralling round a warm core, fainter dust between and a halo of fine grains; the newest dust glows
//           brightest, the older settles to a steady glow. In the middle of the dark side with Side light; also in
//           Room light in "Keys + hands" (o.room), in the middle above the keys, dimmer near the lit keys.
//   bubbles "Rising bubbles": tiny bubbles of water rising from round and behind the keys through the dark, as in deep
//           water: mostly minute specks, some small, a rare slightly bigger one; the small ones slow, the bigger ones
//           faster and wobblier (a gentle zigzag, a slight drift); each a thin bright rim and a glint on the lamp's side
//           round a nearly clear middle, catching the keys' bursts in their hands' colours; each struck key lets a
//           small stream of them go above it (more for louder notes and chords).
//   mistbubbles "Mist with bubbles": the two together, the bubbles rising through the mist.
//   stars   "Stars behind" (30 Nov 2026, the user: "background floating universe with stars as background of galaxies ...
//           and maybe chosen for others"): a deep field of stars drifting slowly past (three depths, the nearer faster),
//           mostly faint specks, a few bright ones with a soft glow and fine glints, twinkling gently and swelling a
//           little on the beats, over a very faint haze of coloured nebula. Only where the picture is dark (never over
//           the keys, the hands, the falling notes or lit paper), above the keys, across the whole background. Shown behind the galaxies (o.stars 'galaxies', the default), behind every look ('all'), or not ('off').
//   shape   "Hidden shape" (30 Nov 2026, a test: the user's idea of a shape the music builds that the viewer only
//           recognises at the end): every note's dust flies to a point of a hidden picture (for now a black hole: a dark
//           shadow, a thin bright ring, the disk across it and the far side of the disk bent over the top and below),
//           each point also given a random depth. The cloud turns slowly in 3D, so while it is turned it is a shapeless
//           nebula; the turn eases back to face-on as the piece ends, and at the last notes every point falls into place
//           and the picture appears, with a soft flash. Like Growing galaxy, it also shows in Room light.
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
import { mozartPoint, MOZART } from './shape-mozart.js?v=1';

export const FLOAT_KINDS = ['none', 'mist', 'bubbles', 'mistbubbles', 'river', 'riverrise', 'galaxy', 'galaxies', 'shape', 'flakes'];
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
// height: its middle above the keys as a share of its radius, plus lift) and its radius (picture heights, at amount 0
// and 1); speed, how fast the dust flows along the keys (picture heights a second); spread and rise, how the eddy
// widens and lifts as it turns (per second); gain per picture; amount, its light (k a^pow, 1 at 0.5); busy, how busy
// passages are evened out (notes a second within win s, against ref; pow; min, the fewest grains kept). mist amount: its light (k a^pow), how high it hangs (hs: share of the space above the keys, [at
// 0, at 1]) and how many threads rise from it (wisps).
export const FLOAT = {
  fov: 30, region: { keys: { wide: [0.64, 0.975], tall: [0.56, 0.975] }, comb: { wide: [0.74, 0.985], tall: [0.66, 0.985] }, gap: 0.07, top: 0.95 },
  lamp: { dir: [-1, 0.3, 0.42], color: '#ffd8b0' },
  gain: { keys: 1.25, comb: 0.9 },
  reach: { a0: [0.45, 1.0], a1: [0.08, 0.95], comb: 0.1 }, base: [0.0, 0.07], protect: { keys: [0.05, 0.3], comb: [0.95, 1.4] },
  mist: { res: 600, keys: { lamp: 0.16, scene: 0.9, burst: 1.6, gain: 1 }, comb: { lamp: 0.12, scene: 0.35, burst: 1.2, gain: 0.8 }, strength: [0.5, 1],
    amount: { k: 1.75, pow: 0.9, hs: [0.08, 0.16], wisps: 3 } },
  river: { life: 15, grains: [24, 60], pool: { u: { wide: 0.8, tall: 0.74 }, h: 0.95, lift: 0.03, r: [0.1, 0.17] }, speed: 0.28, spread: 0.09, rise: 0.014,
    gain: { keys: 3.5, comb: 2.5 }, amount: { k: 3.4, pow: 0.45 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3 } },
  // the rising river: as the river, and gen (a new eddy after a pause of gap s, or every span s), grow (its radius per
  // second), lift (how fast it climbs: picture heights at age^pow), rmax (its largest radius, share of the space
  // above the keys)
  riverrise: { life: 18, grains: [24, 60], pool: { u: { wide: 0.8, tall: 0.72 }, h: 0.95, lift: 0.03, r: [0.06, 0.1] }, speed: 0.28,
    gen: { gap: 1.0, span: 5 }, grow: 0.11, climb: { k: 0.026, pow: 1.25, delay: 1.2 }, rmax: 0.32,
    gain: { keys: 3.5, comb: 2.5 }, amount: { k: 3.4, pow: 0.45 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3 } },
  // the dust galaxy: life (s), where its middle is (share of the width from the lamp's edge per shape; of the height
  // between the keys and the top), its radius (picture heights, [at amount 0, at 1], times 0.7 .. 1.16 with the recent
  // music: act, how long that remembers, s), arms, how fast its pattern turns (rad/s), how long dust takes to spiral
  // in (s), its tilt (how flat it is seen, and turned by)
  galaxy: { life: 24, grains: [24, 60], mid: { u: { wide: 0.8, tall: 0.74 }, h: 0.45 }, r: [0.16, 0.24], act: 9, arms: 2, omega: 0.07, inT: 11,
    tilt: { flat: 0.5, turn: -0.22 }, speed: 0.3,
    gain: { keys: 3.2, comb: 2.3 }, amount: { k: 3.4, pow: 0.45 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3 } },
  // the galaxies' size (the "Size of the galaxy" slider, o.galSize 0..1): times k[0] + (k[1] - k[0]) * slider, never
  // beyond the picture; the grains a little larger with it (times its pow) so a big one is not sparse
  galSize: { k: [0.7, 2.1], def: 0.5, px: 0.5 },
  // the growing galaxy: grains per note; mid: its middle (share of the width from the lamp's edge, Side light per
  // shape; Room light; share of the height between the keys and the top); r: its full radius (picture heights, [at
  // amount 0, at 1]), times lenK[0] .. 1 for a piece shorter than lenK[1] s; m0: its area at the first note (share of
  // the full); old: the settled dust's light (dens: the dust per area it is set for, pow: how far it is evened out,
  // min); inT: how long dust takes to settle into the arms (s)
  galaxies: { life: 1e5, grains: [36, 80], speed: 0.3, omega: 0.07, inT: 6, arms: 2, tilt: { flat: 0.5, turn: -0.22 },
    mid: { u: { wide: 0.78, tall: 0.6 }, room: 0.5, h: 0.5 }, r: [0.24, 0.36], lenK: [0.72, 150], m0: 0.04,
    old: { dens: 900, pow: 0.75, min: 0.1 },
    gain: { keys: 3.9, comb: 2.7 }, room: 0.85, amount: { k: 2.76, pow: 0.15 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3, max: 1.8 } },
  // Stars behind (o.stars): dens, stars per square picture height (the space above the keys); max, the most made; drift,
  // how fast the far stars drift (picture heights a second, x and y; the nearest 2 times as fast); gain per picture; neb,
  // the nebula haze's light per picture (0: none) and scale (its clouds' size, picture heights); show: the looks that
  // have them with 'galaxies'
  stars: { dens: 1300, max: 7000, drift: [-0.0045, 0.0016], gain: { keys: 1.0, comb: 0.8 }, neb: { keys: 0.06, comb: 0.045, scale: 0.55 }, show: ['galaxy', 'galaxies', 'shape'] },
  // the hidden shape: as the growing galaxy (grains, speed, light, busy); r: its size (picture heights for the shape's
  // unit, [at amount 0, at 1]); depth: how deep the points are scattered (units of the shape); turn: how far it is turned
  // at the start (deg, about two axes in the picture: the second turns turn[1] as much) and pow (how late it comes back:
  // at share u of the piece it is turned (1 - u^pow) of that); ax: the first axis's angle (rad) and how it sways;
  // settle: how still a grain becomes once in place (its drift kept, share); reveal: s after the last note when it is
  // face-on, and the flash then
  shape: { life: 1e5, grains: [40, 90], speed: 0.3, mid: { u: { wide: 0.78, tall: 0.6 }, room: 0.5, h: 0.5 }, r: [0.26, 0.34], depth: 1.25,
    turn: [140, 0.8], pow: 1.6, ax: [0.6, 0.35], settle: 0.06, reveal: { after: 2.2, flash: 0.9, decay: 2.2, mid: 0.55 },
    // (30 Nov, the user: "for shorts ... at least 80% at around 30 sec; for wide, it can be separated into phases")
    // tall: a tall picture (a Short) is face-on `at` s after the first note (recognisable by about 30 s), or at the end
    // if sooner, each note letting go `grains` times as much dust (a fine shape is sharp by then); wide: a piece of minLen s or more is built in phases, one part each (the ring,
    // then the disk, then the bent far side), cut at shares `at` of the piece (moved to the longest pause within snap of
    // it); each phase ends face-on (a smaller flash), holds `hold` s, then turns away over `away` s as the next begins;
    // each part's light evened to its share in the shape's design (SHAPES share, ^pow)
    tall: { at: 31, grains: 1.8 }, phases: { at: [0.34, 0.67], snap: 0.08, minLen: 90, hold: 3.5, away: 3.0, pow: 0.6 },
    old: { dens: 900, pow: 0.75, min: 0.15 }, gain: { keys: 3.9, comb: 2.7 }, room: 0.85, amount: { k: 2.76, pow: 0.15 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3, max: 1.8 } },
  // Notes "Dust" on their own: how long a grain lives at most (s), grains per note, light
  dustnotes: { life: 3.2, grains: [24, 56], speed: 0.3, gain: { keys: 4.5, comb: 3.4 }, amount: { k: 1, pow: 1 }, busy: { win: 3, ref: 3, pow: 0.6, min: 0.3 } },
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

// ---- the music river: every played note lets its light go as a stream of fine glowing dust from its key, in its
// hand's colour: thrown up a little off the key, it flows low along just above the keys away from the lamp and joins a
// slowly turning eddy low in the dark side (turning so that its bottom runs on the way the dust came: it is caught in
// it), which rises and spreads as it turns while the dust fades. Each grain's place is a function of its age (t - when
// it left the key) alone; its own ring in the eddy, size, brightness and drift (the air's gentle turbulence) make the
// eddy a cloud of swirling dust, not a neat spiral. In P: from the lamp's edge (x, picture heights) and up (y).
// aE: when it leaves (s), pitch, hand (0 right, 1 left), light (velocity, evened out in busy passages); aS: its own
// seeds (x, y, z) and its note's (w).
const RIVER_VERT = `${COMMON}${NOISE}
attribute vec4 aE, aS;
uniform float uT, uKick, uPulse, uAmt, uPx, uPoolR, uLife, uRGain, uSpeed, uSpread, uRise; uniform vec2 uPool; uniform vec4 uKeyU[32]; uniform vec3 uHandC[2];
varying vec3 vCol; varying float vSoft;
void main() {
  float a = uT - aE.x;
  int pi = int(aE.y + 0.5);
  float ku = uKeyU[pi / 4][pi - 4 * (pi / 4)];
  float life = uLife * (0.55 + 0.45 * fract(aS.w * 7.13 + aS.y * 0.3));
  bool soft = aS.x < 0.14;
  bool off = a < 0.0 || a > life || aS.z > 0.25 + 0.75 * uAmt || ku < -0.5;
  float g1 = fract(aS.w * 5.7 + 0.13 * aS.x), g2 = fract(aS.w * 3.1 + 0.37 * aS.y), g3 = fract(aS.x * 3.7 + aS.y * 1.3 + aS.w * 0.7);
  vec2 S = vec2(ku * uAspect, uLineY + 0.012), C = uPool;
  // its ring in the eddy (its note's, give or take: a note's dust turns as one curling arc), and where it joins it: at
  // the bottom (running on away from the lamp), or, from a key beyond the eddy, at the top (running back toward it)
  float rp = uPoolR * (0.2 + 0.8 * sqrt(fract(aS.w * 8.3 + 0.21))) * (0.8 + 0.4 * g3);
  float side = S.x <= C.x ? -1.0 : 1.0;
  vec2 E = C + vec2(0.0, 0.7 * rp * side);
  float T1 = clamp(abs(E.x - S.x) / (uSpeed * (0.85 + 0.3 * g2)), 0.5, 5.0) + 0.3 * g1;
#ifdef PLUME
  T1 += 0.9;   // (Notes "Dust": a little longer, rising first)
#endif
  float om = (0.45 + 0.35 * g1) / (0.35 + 5.0 * rp);          // (the eddy turns faster within)
  vec2 p;
  if (a < T1) {
    // the approach: low along the keys, after a little throw up off the key
    float u = a / T1;
    p.x = mix(S.x, E.x, 0.7 * u + 0.3 * u * u * (3.0 - 2.0 * u));
    float throwUp = (0.02 + 0.03 * g1) * sin(3.14159 * min(u * 2.2, 1.0)) * (1.0 - u);
    p.y = mix(S.y, E.y, smoothstep(0.35, 1.0, u)) + throwUp + 0.005 * sin(u * 8.0 + aS.w * 20.0);
#ifdef PLUME
    {
      // Notes "Dust": the dust rises from its key as a small plume first (higher for louder notes), then bends over
      // into where it joins
      float hp = (0.06 + 0.12 * aE.w) * (0.7 + 0.6 * g3), q = smoothstep(0.35, 1.0, u);
      p.x = mix(S.x + (g2 - 0.5) * (0.012 + 0.04 * smoothstep(0.0, 0.5, u)) + 0.008 * smoothstep(0.0, 0.5, u) * sin(u * 9.0 + aS.x * 30.0), E.x, q * q * (3.0 - 2.0 * q));
      p.y = mix(S.y + hp * smoothstep(0.0, 0.5, u), E.y, q);
    }
#endif
  } else {
    // in the eddy: turning (pushed on by the beats), spreading and rising
    float b = a - T1;
    float th = (side < 0.0 ? -1.5708 : 1.5708) + om * b + 0.25 * uKick * smoothstep(0.0, 2.0, b);
    float rr = rp * (1.0 + uSpread * b);
    vec2 cc = C + vec2(0.01 * b * (g2 - 0.4), uRise * b * (0.7 + 0.6 * g1));
    p = cc + vec2(cos(th), 0.7 * sin(th)) * rr;
  }
  // the air's gentle turbulence: the stream's own wandering (shared by the note's grains: a thread), each grain's own
  // drift (wider with age: dust), and slow gusts of the air at its place
  float wa = a * 0.3;
  p += (0.005 + 0.012 * min(a / 4.0, 1.0)) * vec2(snoise(vec2(aS.w * 40.0, wa)), snoise(vec2(aS.w * 40.0 + 17.0, wa)));
  p += (0.0015 + 0.007 * min(a / 5.0, 1.0)) * vec2(snoise(vec2(aS.x * 60.0, a * 0.45)), snoise(vec2(aS.y * 60.0, a * 0.45)));
  p += 0.01 * smoothstep(0.5, 3.0, a) * vec2(snoise(p * 4.5 + vec2(0.0, 0.05 * uT)), snoise(p * 4.5 + vec2(31.0, -0.04 * uT)));
  // its light: bright as it leaves, then a steady glow, fading as it drifts up and at the end; each grain its own
  // brightness and a slow shimmer
  float up = max(p.y - C.y, 0.0);
  float I = aE.w * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(life - 3.5, life, a)) * (0.25 + 1.0 * exp(-a / 2.4));
  I *= exp(-up / 0.3) * smoothstep(uLineY - 0.01, uLineY + 0.02, p.y) * (0.8 + 0.4 * uPulse);
  I *= (0.35 + 1.3 * pow(fract(aS.y * 7.3 + aS.z * 3.1), 2.5)) * (0.75 + 0.25 * sin(a * (1.5 + 3.0 * g2) + aS.x * 40.0));
  vec3 hc = uHandC[int(aE.z + 0.5)];
  vCol = mix(hc, vec3(1.0), 0.55 * exp(-a / 0.7)) * I * uRGain;
  // most are fine grains of light, of many sizes; one in seven a soft, wide, faint puff of coloured light
  vSoft = soft ? 1.0 : 0.0;
  float px = soft ? (12.0 + 20.0 * aS.y) * (0.7 + 0.6 * min(a / 6.0, 1.0)) : 1.3 + 3.4 * pow(fract(aS.y * 3.3 + aS.z * 5.1), 2.2);
  px *= uPx;
  if (soft) vCol *= 0.05; else if (px < 1.6) { vCol *= px * px / 2.56; px = 1.6; }
  gl_PointSize = off ? 0.0 : px;
  vec2 uv = vec2(p.x / uAspect, p.y);
  if (uRight > 0.5) uv.x = 1.0 - uv.x;
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
// the rising river and the dust galaxy: the river's dust, its turbulence, light, colour and sizes, with their own
// places (the river's motion swapped out); aG: the rising river's eddy (when it was born, its own seed)
const RIVER_MOTION = `  vec2 S = vec2(ku * uAspect, uLineY + 0.012), C = uPool;
  // its ring in the eddy`;
const RIVER_MOTION_END = `  // the air's gentle turbulence:`;
const RIVER_UP = `  float up = max(p.y - C.y, 0.0);
  float I = aE.w * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(life - 3.5, life, a)) * (0.25 + 1.0 * exp(-a / 2.4));
  I *= exp(-up / 0.3)`;
function riverVariant(head, motion, light) {
  const a = RIVER_VERT.indexOf(RIVER_MOTION), b = RIVER_VERT.indexOf(RIVER_MOTION_END);
  if (a < 0 || b < 0 || !RIVER_VERT.includes(RIVER_UP)) throw new Error('float.js: the river shader changed');
  return RIVER_VERT.slice(0, a).replace('varying vec3 vCol;', head + '\nvarying vec3 vCol;') + motion + RIVER_VERT.slice(b).replace(RIVER_UP, light);
}
const RISE_VERT = riverVariant(`attribute vec2 aG;
uniform float uGrow, uClimbK, uClimbP, uClimbD, uRMax, uTop;
// its eddy, v seconds after it was born: low at first, then lifting ever faster through the dark and widening
float vR(float v) { return min(uPoolR * (1.0 + uGrow * v), uRMax); }
vec2 vC(float v) { return vec2(uPool.x + (aG.y - 0.5) * 0.1 + 0.008 * v * (aG.y - 0.35), uLineY + 0.03 + 0.7 * vR(v) + uClimbK * pow(max(v - uClimbD, 0.0), uClimbP)); }`,
`  vec2 S = vec2(ku * uAspect, uLineY + 0.012);
  // its ring in its eddy (a share of the eddy's radius; its note's, give or take), and where it joins it, at the eddy's
  // age then: at the bottom (running on away from the lamp), or, from a key beyond it, at the top
  float rq = (0.2 + 0.8 * sqrt(fract(aS.w * 8.3 + 0.21))) * (0.8 + 0.4 * g3);
  float T1 = clamp(abs(vC(0.0).x - S.x) / (uSpeed * (0.85 + 0.3 * g2)), 0.5, 5.0) + 0.3 * g1;
#ifdef PLUME
  T1 += 0.9;   // (Notes "Dust": a little longer, rising first)
#endif
  float vA = aE.x + T1 - aG.x;
  vec2 CA = vC(vA);
  float side = S.x <= CA.x ? -1.0 : 1.0;
  vec2 E = CA + vec2(0.0, 0.7 * rq * vR(vA) * side);
  float om = (0.45 + 0.35 * g1) / (0.35 + 5.0 * rq * vR(vA));
  vec2 p;
  if (a < T1) {
    // the approach: low along the keys, after a little throw up off the key, then up into the eddy where it is now
    float u = a / T1;
    p.x = mix(S.x, E.x, 0.7 * u + 0.3 * u * u * (3.0 - 2.0 * u));
    float throwUp = (0.02 + 0.03 * g1) * sin(3.14159 * min(u * 2.2, 1.0)) * (1.0 - u);
    p.y = mix(S.y, E.y, smoothstep(0.35, 1.0, u)) + throwUp + 0.005 * sin(u * 8.0 + aS.w * 20.0);
#ifdef PLUME
    {
      // Notes "Dust": the dust rises from its key as a small plume first (higher for louder notes), then bends over
      // into where it joins
      float hp = (0.06 + 0.12 * aE.w) * (0.7 + 0.6 * g3), q = smoothstep(0.35, 1.0, u);
      p.x = mix(S.x + (g2 - 0.5) * (0.012 + 0.04 * smoothstep(0.0, 0.5, u)) + 0.008 * smoothstep(0.0, 0.5, u) * sin(u * 9.0 + aS.x * 30.0), E.x, q * q * (3.0 - 2.0 * q));
      p.y = mix(S.y + hp * smoothstep(0.0, 0.5, u), E.y, q);
    }
#endif
  } else {
    // in the eddy: turning (pushed on by the beats), the eddy widening and rising with it
    float b = a - T1, v = uT - aG.x;
    float th = (side < 0.0 ? -1.5708 : 1.5708) + om * b + 0.25 * uKick * smoothstep(0.0, 2.0, b);
    p = vC(v) + vec2(cos(th), 0.7 * sin(th)) * rq * vR(v);
  }
`,
`  float hv = (vC(uT - aG.x).y - uLineY) / max(uTop - uLineY, 0.1);   // (how far its eddy has risen)
  float I = aE.w * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(life - 3.5, life, a)) * (0.25 + 1.0 * exp(-a / 2.4));
  I *= (1.0 - smoothstep(0.55, 1.0, hv)) * (1.0 - 0.35 * smoothstep(0.1, 0.6, hv))`);
const GALAXY_VERT = riverVariant(`uniform float uArms, uOmP, uInT, uFlat, uTurn, uCore;
// a place in the galaxy (radius, angle) as seen: a disc tilted away, turned a little
vec2 gal(float r, float th) { vec2 q = vec2(cos(th), uFlat * sin(th)) * r; float c = cos(uTurn), s = sin(uTurn); return uPool + vec2(c * q.x - s * q.y, s * q.x + c * q.y); }`,
`  vec2 S = vec2(ku * uAspect, uLineY + 0.012);
  float Rg = uPoolR;
  // where it settles: most on an arm (its note's arm, mostly: a note's dust is a clump of brighter stars), some in the
  // dust between the arms, some in the halo, the soft puffs in the core and along the arms (a glow)
  float kind = fract(aS.z * 7.9 + aS.x * 1.7);
  bool halo = !soft && kind < 0.13, lane = !soft && kind >= 0.13 && kind < 0.3, bulge = soft ? g3 < 0.55 : (kind >= 0.3 && kind < 0.38);
  float arm = floor(fract(aS.w * 4.7 + (g3 < 0.25 ? aS.x * 3.1 : 0.0)) * uArms);
  float T1 = clamp(length(uPool - S) / (uSpeed * (0.85 + 0.3 * g2)), 0.6, 5.0) + 0.3 * g1;
#ifdef PLUME
  T1 += 0.9;   // (Notes "Dust": a little longer, rising first)
#endif
  float tA = aE.x + T1, b = max(a - T1, 0.0);
  float rIn = Rg * (0.3 + 0.8 * fract(aS.w * 8.3 + 0.21)) * (0.9 + 0.2 * g3);
  float rc = Rg * 0.05;
  float r, th;
  if (halo) {
    // the halo: fine grains all round, turning slowly with the arms, the inner ones a little faster (30 Nov: they whirled at
    // 0.35-0.9 rad/s round a nearly still spiral; now the whole galaxy turns together), after a short swirl as they settle
    r = Rg * (0.1 + 1.15 * sqrt(fract(aS.y * 5.3 + aS.x * 2.1)));
    th = 6.2832 * fract(aS.x * 9.1 + aS.w) + uOmP * (tA + b) * (1.0 + 0.5 * exp(-r / (0.3 * Rg))) + 0.5 * (1.0 - exp(-b / 3.0));
  } else if (bulge) {
    // the core: a dense, bright bulge
    r = Rg * (0.02 + 0.2 * pow(fract(aS.y * 3.7 + aS.x * 1.3), 1.5));
    th = 6.2832 * fract(aS.x * 5.3 + aS.w * 2.0) + uOmP * (tA + b) * 1.6 + 0.8 * (1.0 - exp(-b / 2.0));
  } else {
    // on an arm: a logarithmic spiral turning slowly as a whole, the dust spiralling in along it (so faster within)
    r = rc + (rIn - rc) * exp(-b / uInT);
    float wid = (lane ? 0.55 : 0.16) * (fract(aS.x * 13.1 + aS.y * 2.7) - 0.5) * (0.6 + 0.8 * r / Rg);
    th = arm * 6.2832 / uArms + log(r / Rg) / 0.42 + uOmP * (tA + b) + wid + (lane ? 1.4 : 0.0);
    r *= 1.0 + (lane ? 0.25 : 0.1) * (fract(aS.y * 11.3) - 0.5);
  }
  // (all at b, its time in the galaxy, 0 until it arrives: so on the way it heads for where it will join)
  vec2 E = gal(r, th), p;
  if (a < T1) {
    // the approach: low along the keys, after a little throw up off the key, then curving up into the galaxy
    float u = a / T1;
    p.x = mix(S.x, E.x, 0.7 * u + 0.3 * u * u * (3.0 - 2.0 * u));
    float throwUp = (0.02 + 0.03 * g1) * sin(3.14159 * min(u * 2.2, 1.0)) * (1.0 - u);
    p.y = mix(S.y, E.y, smoothstep(0.3, 1.0, u)) + throwUp + 0.005 * sin(u * 8.0 + aS.w * 20.0);
#ifdef PLUME
    {
      // Notes "Dust": the dust rises from its key as a small plume first (higher for louder notes), then bends over
      // into where it joins
      float hp = (0.06 + 0.12 * aE.w) * (0.7 + 0.6 * g3), q = smoothstep(0.35, 1.0, u);
      p.x = mix(S.x + (g2 - 0.5) * (0.012 + 0.04 * smoothstep(0.0, 0.5, u)) + 0.008 * smoothstep(0.0, 0.5, u) * sin(u * 9.0 + aS.x * 30.0), E.x, q * q * (3.0 - 2.0 * q));
      p.y = mix(S.y + hp * smoothstep(0.0, 0.5, u), E.y, q);
    }
#endif
  } else {
    p = gal(r, th);
  }
`,
`  float core = exp(-r / (0.12 * Rg));
  float I = aE.w * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(life - 6.0, life, a)) * (0.3 + 0.9 * exp(-a / 2.4));
  I *= (halo ? 0.45 : lane ? 0.55 : soft && !bulge ? 0.45 : 1.0) * (1.0 + uCore * core)`).replace('vCol = mix(hc, vec3(1.0), 0.55 * exp(-a / 0.7))',
  'vCol = mix(mix(hc, vec3(1.0, 0.93, 0.82), 0.6 * core), vec3(1.0), 0.55 * exp(-a / 0.7))');   // (the core a warm white)
if (!GALAXY_VERT.includes('vec3(1.0, 0.93, 0.82)')) throw new Error('float.js: the river shader changed');
// the growing galaxy: the same dust and the same kinds of place as Dust galaxy, but each grain settles where the
// galaxy's edge was when its note joined (aG.x: the share of the piece's music played by then; uPoolR the full radius,
// uRc the radius now, uM0 the share of the area at the first note), and stays
const GROW_VERT = riverVariant(`attribute vec2 aG;
uniform float uArms, uOmP, uInT, uFlat, uTurn, uCore, uRoom, uCen, uRc, uM0, uOld;
vec2 gal(float r, float th) { vec2 q = vec2(cos(th), uFlat * sin(th)) * r; float c = cos(uTurn), s = sin(uTurn); return uPool + vec2(c * q.x - s * q.y, s * q.x + c * q.y); }`,
`  vec2 S = vec2(ku * uAspect, uLineY + 0.012);
  float Rg = uPoolR, Rj = Rg * sqrt(uM0 + (1.0 - uM0) * aG.x);   // (its full radius; its radius when this note joined)
  float kind = fract(aS.z * 7.9 + aS.x * 1.7);
  bool halo = !soft && kind < 0.13, lane = !soft && kind >= 0.13 && kind < 0.3, bulge = soft ? g3 < 0.4 : (kind >= 0.3 && kind < 0.37);
  float arm = floor(fract(aS.w * 4.7 + (g3 < 0.25 ? aS.x * 3.1 : 0.0)) * uArms);
  float T1 = clamp(length(uPool - S) / (uSpeed * (0.85 + 0.3 * g2)), 0.6, 5.0) + 0.3 * g1;
#ifdef PLUME
  T1 += 0.9;   // (Notes "Dust": a little longer, rising first)
#endif
  float tA = aE.x + T1, b = max(a - T1, 0.0);
  // (mostly on the outer part of the galaxy as it was then: it grows ring by ring)
  float rIn = Rj * (0.45 + 0.65 * fract(aS.w * 8.3 + 0.21)) * (0.9 + 0.2 * g3), rEnd = rIn * (0.8 + 0.15 * g1);
  float r, th;
  if (halo) {
    r = Rj * (0.15 + 1.1 * sqrt(fract(aS.y * 5.3 + aS.x * 2.1)));
    th = 6.2832 * fract(aS.x * 9.1 + aS.w) + uOmP * (tA + b) * (1.0 + 0.5 * exp(-r / (0.3 * Rj))) + 0.5 * (1.0 - exp(-b / 3.0));
  } else if (bulge) {
    r = Rj * (0.02 + 0.2 * pow(fract(aS.y * 3.7 + aS.x * 1.3), 1.5));
    th = 6.2832 * fract(aS.x * 5.3 + aS.w * 2.0) + uOmP * (tA + b) * 1.6 + 0.8 * (1.0 - exp(-b / 2.0));
  } else {
    // on an arm (the same spiral for the whole piece: it only reaches further out): spiralling in, then keeping its
    // place in the arm as the galaxy turns
    r = rEnd + (rIn - rEnd) * exp(-b / uInT);
    float wid = (lane ? 0.55 : 0.16) * (fract(aS.x * 13.1 + aS.y * 2.7) - 0.5) * (0.6 + 0.8 * r / Rg);
    th = arm * 6.2832 / uArms + log(r / Rg) / 0.42 + uOmP * (tA + b) + wid + (lane ? 1.4 : 0.0);
    r *= 1.0 + (lane ? 0.25 : 0.1) * (fract(aS.y * 11.3) - 0.5);
  }
  vec2 E = gal(r, th), p;
  if (a < T1) {
    float u = a / T1;
    p.x = mix(S.x, E.x, 0.7 * u + 0.3 * u * u * (3.0 - 2.0 * u));
    float throwUp = (0.02 + 0.03 * g1) * sin(3.14159 * min(u * 2.2, 1.0)) * (1.0 - u);
    p.y = mix(S.y, E.y, smoothstep(0.3, 1.0, u)) + throwUp + 0.005 * sin(u * 8.0 + aS.w * 20.0);
#ifdef PLUME
    {
      // Notes "Dust": the dust rises from its key as a small plume first (higher for louder notes), then bends over
      // into where it joins
      float hp = (0.06 + 0.12 * aE.w) * (0.7 + 0.6 * g3), q = smoothstep(0.35, 1.0, u);
      p.x = mix(S.x + (g2 - 0.5) * (0.012 + 0.04 * smoothstep(0.0, 0.5, u)) + 0.008 * smoothstep(0.0, 0.5, u) * sin(u * 9.0 + aS.x * 30.0), E.x, q * q * (3.0 - 2.0 * q));
      p.y = mix(S.y + hp * smoothstep(0.0, 0.5, u), E.y, q);
    }
#endif
  } else {
    p = E;
  }
`,
`  float core = exp(-r / (0.12 * max(uRc, 0.01)));
  // (bright as it comes, the newest ring glowing for a while, then the steady glow of the settled dust, evened out
  // for how much there is: uOld)
  float I = aE.w * smoothstep(0.0, 0.12, a) * (0.3 * uOld + 0.2 * exp(-a / 14.0) + 0.9 * exp(-a / 2.4));
  if (uRoom > 0.5) I *= 0.35 + 0.65 * smoothstep(uLineY, uLineY + 0.12, p.y);   // (Room light: dimmer by the lit keys)
  if (uInk > 0.5 && uCen < 0.5) { float e = 1.0 - smoothstep(uFrom.x, uFrom.y, p.x / uAspect); e = 1.0 - uDark * (1.0 - e); I *= smoothstep(0.35, 0.9, 1.0 - pow(e, uGamma)); }   // (on the paper: only as it goes dark; in the middle, uCen, everywhere)
  I *= (halo ? 0.45 : lane ? 0.55 : soft && !bulge ? 0.2 : soft ? 0.5 : 1.0) * (1.0 + uCore * core)`).replace('vCol = mix(hc, vec3(1.0), 0.55 * exp(-a / 0.7))',
  'vCol = mix(mix(hc, vec3(1.0, 0.93, 0.82), 0.6 * core), vec3(1.0), 0.55 * exp(-a / 0.7))');
if (!GROW_VERT.includes('vec3(1.0, 0.93, 0.82)')) throw new Error('float.js: the river shader changed');
// Notes "Dust" on their own (with no In the dark look made of dust): each note's dust rises from its key as a small
// plume, higher for louder notes and longer while the note is held (its grains leave while it sounds), and fades
// the hidden shape: aT, its place in the picture (x, y in the shape's units, z its random depth) and its part and light
// (w: whole part 0 disk, 1 ring, 2 bent far side; fraction: its brightness). uPhi: how far the cloud is turned (about uAx
// and, uPhi2, the axis across it); the turbulence fades out as a grain settles (kTurb), so the picture is sharp
const SHAPE_VERT = riverVariant(`attribute vec4 aT;
uniform float uPhi, uPhi2, uAx, uFlash, uOld, uRoom, uCen, uSettle; uniform vec3 uPartK, uPartW, uPartB;
vec3 turn(vec3 q, vec3 n, float a) { float c = cos(a), s = sin(a); return q * c + cross(n, q) * s + n * dot(n, q) * (1.0 - c); }`,
`  vec2 S = vec2(ku * uAspect, uLineY + 0.012);
  float T1 = clamp(length(uPool - S) / (uSpeed * (0.85 + 0.3 * g2)), 0.6, 5.0) + 0.3 * g1;
#ifdef PLUME
  T1 += 0.9;   // (Notes "Dust": a little longer, rising first)
#endif
  // (each grain turned about its own axis, within 0.9 rad of the cloud's, and by its own share of the turn: turned, the
  // cloud swirls instead of showing a rigid tube or slab; face-on, all are in place at once)
  float axi = uAx + 0.9 * (fract(aS.y * 13.7 + aS.w * 3.3) - 0.5), ki = 0.75 + 0.5 * fract(aS.x * 17.1 + aS.z * 2.3);
  vec3 n1 = vec3(cos(axi), sin(axi), 0.0), n2 = vec3(-sin(axi), cos(axi), 0.0);
  vec3 q = turn(turn(aT.xyz, n1, uPhi * ki), n2, uPhi2 * ki);
  vec2 E = uPool + q.xy * uPoolR, p;
  float kTurb = 1.0 - (1.0 - uSettle) * smoothstep(T1, T1 + 2.5, a);
  if (a < T1) {
    float u = a / T1;
    p.x = mix(S.x, E.x, 0.7 * u + 0.3 * u * u * (3.0 - 2.0 * u));
    float throwUp = (0.02 + 0.03 * g1) * sin(3.14159 * min(u * 2.2, 1.0)) * (1.0 - u);
    p.y = mix(S.y, E.y, smoothstep(0.3, 1.0, u)) + throwUp + 0.005 * sin(u * 8.0 + aS.w * 20.0);
#ifdef PLUME
    {
      float hp = (0.06 + 0.12 * aE.w) * (0.7 + 0.6 * g3), qq = smoothstep(0.35, 1.0, u);
      p.x = mix(S.x + (g2 - 0.5) * (0.012 + 0.04 * smoothstep(0.0, 0.5, u)), E.x, qq * qq * (3.0 - 2.0 * qq));
      p.y = mix(S.y + hp * smoothstep(0.0, 0.5, u), E.y, qq);
    }
#endif
  } else {
    p = E;
  }
`,
`  float prt = floor(aT.w), br = fract(aT.w);
  vec3 sel = vec3(step(prt, 0.5), step(0.5, prt) * step(prt, 1.5), step(1.5, prt));   // (its part: the shape's own light, whiteness, boost)
  float wt = dot(sel, uPartW);
  float I = aE.w * smoothstep(0.0, 0.12, a) * (0.3 * uOld + 0.2 * exp(-a / 14.0) + 0.9 * exp(-a / 2.4));
  I *= (0.45 + 1.1 * br) * dot(sel, uPartB) * (1.0 + uFlash) * (1.0 + 0.12 * q.z) * dot(sel, uPartK);
  if (uRoom > 0.5) I *= 0.35 + 0.65 * smoothstep(uLineY, uLineY + 0.12, p.y);
  if (uInk > 0.5 && uCen < 0.5) { float e = 1.0 - smoothstep(uFrom.x, uFrom.y, p.x / uAspect); e = 1.0 - uDark * (1.0 - e); I *= smoothstep(0.35, 0.9, 1.0 - pow(e, uGamma)); }
  I *= 1.0`).replace('vCol = mix(hc, vec3(1.0), 0.55 * exp(-a / 0.7))', 'vCol = mix(mix(hc, vec3(1.0, 0.94, 0.86), wt), vec3(1.0), 0.55 * exp(-a / 0.7))')
  .replace(/\n  p \+= /g, '\n  p += kTurb * ');
if ((SHAPE_VERT.match(/p \+= kTurb \*/g) || []).length !== 3) throw new Error('float.js: the river turbulence changed');
// the black hole, as points (the shape's unit about its disk's half width / 1.6): [x, y, part + brightness]
function blackHolePoint(r, part = -1) {   // (part: only that part, 0 disk, 1 ring, 2 bent far side; -1 any)
  const g = () => (r() + r() + r() - 1.5) / 0.5;   // (roughly normal)
  const u = part === 1 ? 0.07 : part === 0 ? 0.14 + 0.46 * r() : part === 2 ? 0.6 + 0.4 * r() : r();
  if (u < 0.14) { const a = r() * 2 * Math.PI, R = 0.43 + 0.012 * g(); return [R * Math.cos(a), R * Math.sin(a), 1 + 0.9]; }
  if (u < 0.6) {   // the disk, seen nearly edge on, its far part hidden behind the shadow; the side coming toward us brighter
    for (;;) {
      const R = 0.55 * Math.pow(1.65 / 0.55, r()), a = r() * 2 * Math.PI, x = R * Math.cos(a), y = 0.13 * R * Math.sin(a) + 0.01 * g();
      if (Math.sin(a) > 0 && Math.abs(x) < 0.45) continue;
      return [x, y, 0 + Math.min(0.99, Math.max(0.05, (0.55 - 0.3 * x / 1.65) * (0.55 + 0.45 * 0.55 / R)))];
    }
  }
  if (u < 0.9) { const R = 0.455 + 0.26 * Math.pow(r(), 2.4), a = r() * Math.PI; return [R * Math.cos(a), 0.97 * R * Math.sin(a), 2 + Math.min(0.99, 0.9 * Math.pow(0.455 / R, 2))]; }
  const R = 0.455 + 0.12 * Math.pow(r(), 1.5), a = Math.PI + r() * Math.PI; return [R * Math.cos(a), 0.9 * R * Math.sin(a), 2 + 0.5];
}

// ---- the hidden shapes' library (30 Nov 2026). Each: point(r, part) -> [x, y, part + brightness] (part -1: any, by the
// design's shares); three parts, shown in that order in a wide picture's phases (order); share: each part's share of
// the light; white: how far each part's dust turns to warm white; boost: each part's light; ext: half width and half
// height (units); size: its scale against the black hole's.
const gauss = (r) => (r() + r() + r() - 1.5) / 0.5;
const bez = (c, s) => { const u = 1 - s, a = u * u * u, b = 3 * u * u * s, d = 3 * u * s * s, e = s * s * s; return [a * c[0] + b * c[2] + d * c[4] + e * c[6], a * c[1] + b * c[3] + d * c[5] + e * c[7]]; };
// a point on one of a set of cubic curves (each chosen by its length), spread across it by about th
function onCurves(r, set, th) {
  if (!set.len) { set.len = set.map((c) => { let L = 0, p = bez(c, 0); for (let i = 1; i <= 24; i++) { const q = bez(c, i / 24); L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return L; }); set.tot = set.len.reduce((x, y) => x + y, 0); }
  let k = r() * set.tot, i = 0; while (i < set.length - 1 && k > set.len[i]) { k -= set.len[i]; i++; }
  const s = r(), p = bez(set[i], s), q = bez(set[i], Math.min(1, s + 0.01)), p0 = bez(set[i], Math.max(0, s - 0.01));
  const tx = q[0] - p0[0], ty = q[1] - p0[1], tl = Math.hypot(tx, ty) || 1, g = gauss(r) * th;
  return [p[0] - (ty / tl) * g, p[1] + (tx / tl) * g];
}
const pickPart = (r, share) => { const u = r(); return u < share[0] ? 0 : u < share[0] + share[1] ? 1 : 2; };
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// the moon: a crescent lit from the left (its bright limb, part 1; its face with a few craters, brighter toward the limb,
// part 0) and the rest of the disk faintly lit by the earth (part 2)
const MOON = { R: 0.8, sc: [0.3, 0.12], sr: 0.74, craters: [[-0.58, 0.22, 0.09], [-0.64, -0.2, 0.07], [-0.42, -0.52, 0.08], [-0.71, 0.0, 0.045], [-0.33, 0.6, 0.06], [-0.18, -0.7, 0.05], [-0.5, 0.48, 0.04]] };
function moonPoint(r, part = -1) {
  const M = MOON, pt = part < 0 ? pickPart(r, [0.55, 0.15, 0.3]) : part, lit = (x, y) => Math.hypot(x - M.sc[0], y - M.sc[1]) > M.sr;
  if (pt === 1) for (;;) { const a = r() * 2 * Math.PI, x = M.R * Math.cos(a), y = M.R * Math.sin(a); if (!lit(x, y)) continue; const g = 1 + 0.015 * gauss(r); return [x * g, y * g, 1 + 0.85]; }
  for (;;) {
    const x = (2 * r() - 1) * M.R, y = (2 * r() - 1) * M.R;
    if (x * x + y * y > M.R * M.R) continue;
    if (pt === 2) { if (lit(x, y)) continue; return [x, y, 2 + 0.05 + 0.1 * r()]; }
    if (!lit(x, y)) continue;
    let br = 0.3 + 0.55 * sstep(0, 0.3, Math.hypot(x - M.sc[0], y - M.sc[1]) - M.sr), skip = false;
    for (const [cx, cy, cr] of M.craters) { const d = Math.hypot(x - cx, y - cy); if (d < 0.8 * cr && r() < 0.7) skip = true; else if (Math.abs(d - cr) < 0.018) br += 0.25; }
    if (skip) continue;
    return [x, y, Math.min(0.99, br)];
  }
}

// the rose, as glowing line art: its stem, thorns and two leaves (part 0, first), the outer petals' cup (part 1), then
// the inner petals, the bud's spiral and a soft fill of the bloom (part 2)
const ROSE = (() => {
  const L = (x0, y0, x1, y1, x2, y2, x3, y3) => [x0, y0, x1, y1, x2, y2, x3, y3], m = (c) => c.map((v, i) => (i % 2 ? v : -v));
  const leaf = (bx, by, tx, ty, w) => { const dx = tx - bx, dy = ty - by, nx = -dy * w, ny = dx * w;   // (its two edges and the midrib)
    return [L(bx, by, bx + 0.3 * dx + nx, by + 0.3 * dy + ny, bx + 0.75 * dx + 0.6 * nx, by + 0.75 * dy + 0.6 * ny, tx, ty), L(bx, by, bx + 0.3 * dx - nx, by + 0.3 * dy - ny, bx + 0.75 * dx - 0.6 * nx, by + 0.75 * dy - 0.6 * ny, tx, ty), L(bx, by, bx + 0.33 * dx, by + 0.33 * dy, bx + 0.66 * dx, by + 0.66 * dy, tx, ty)]; };
  const cupL = L(-0.42, 0.56, -0.4, 0.24, -0.15, 0.12, 0, 0.12), lipL = L(-0.42, 0.56, -0.22, 0.44, -0.08, 0.42, 0.02, 0.47), outL = L(-0.42, 0.56, -0.56, 0.66, -0.46, 0.84, -0.22, 0.78);
  return {
    stem: [L(0, 0.12, 0.07, -0.25, -0.06, -0.6, 0.03, -1.0), L(0.04, -0.12, 0.06, -0.11, 0.08, -0.1, 0.11, -0.08), L(-0.03, -0.76, -0.06, -0.75, -0.08, -0.74, -0.11, -0.72), L(0.0, -0.5, 0.03, -0.5, 0.05, -0.49, 0.08, -0.48)],
    leaves: [...leaf(0.02, -0.33, -0.42, -0.1, 0.32), ...leaf(0.0, -0.62, 0.4, -0.4, 0.3)],
    outer: [cupL, m(cupL), lipL, L(0.02, 0.47, 0.12, 0.42, 0.28, 0.44, 0.42, 0.56), outL, m(outL)],
    inner: [L(-0.22, 0.78, -0.16, 0.95, 0.14, 0.95, 0.22, 0.78), L(-0.22, 0.78, -0.08, 0.6, 0.08, 0.62, 0.17, 0.72), L(0.22, 0.78, 0.1, 0.84, -0.04, 0.8, -0.1, 0.7), L(-0.3, 0.52, -0.25, 0.68, -0.12, 0.74, -0.04, 0.7)],
  };
})();
function rosePoint(r, part = -1) {
  const pt = part < 0 ? pickPart(r, [0.33, 0.37, 0.3]) : part;
  let x, y, br;
  if (pt === 0) {
    if (r() < 0.45) [x, y] = onCurves(r, ROSE.stem, 0.012);
    else if (r() < 0.55) [x, y] = onCurves(r, ROSE.leaves, 0.01);
    else { const k = ROSE.leaves, i = 3 * Math.floor(r() * 2), s = r(), v = r(), a = bez(k[i], s), b = bez(k[i + 1], s); x = a[0] + (b[0] - a[0]) * v; y = a[1] + (b[1] - a[1]) * v; return [x, y + 0.03, 0.2 + 0.15 * r()]; }
    br = 0.75;
  } else if (pt === 1) { [x, y] = onCurves(r, ROSE.outer, 0.011); br = 0.85; }
  else {
    const u = r();
    if (u < 0.35) [x, y] = onCurves(r, ROSE.inner, 0.01);
    else if (u < 0.65) { const s = r(), th = s * 3.2 * Math.PI, rr = 0.03 + 0.14 * s; x = rr * Math.cos(th) + 0.012 * gauss(r); y = 0.66 + 0.6 * rr * Math.sin(th) + 0.012 * gauss(r); }
    else { for (;;) { x = (2 * r() - 1) * 0.42; y = 0.12 + r() * 0.8; if ((x / 0.42) ** 2 + ((y - 0.5) / 0.4) ** 2 < 1) break; } return [x, y + 0.03, 2 + 0.15 + 0.15 * r()]; }
    br = 0.9;
  }
  return [x, y + 0.03, pt + br];
}

// a point within a polygon [x0, y0, x1, y1, ...] (even-odd)
const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const xi = P[i], yi = P[i + 1], xj = P[j], yj = P[j + 1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

// the heart: its left half (part 1, first: a curve), its right half (part 0), then a soft fill and a small inner heart (part 2)
const HEART = (() => { const P = []; for (let i = 0; i < 240; i++) { const t = (i / 240) * 2 * Math.PI, x = Math.sin(t) ** 3, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.14; P.push(0.95 * x, 0.95 * y); } return P; })();
function heartPoint(r, part = -1) {
  const pt = part < 0 ? pickPart(r, [0.3, 0.3, 0.4]) : part;
  if (pt < 2) for (;;) {
    const t = r() * 2 * Math.PI, sx = Math.sin(t), x = 0.95 * sx ** 3, y = 0.95 * ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.14);
    if ((pt === 1) !== (sx < 0)) continue;
    return [x + 0.012 * gauss(r), y + 0.012 * gauss(r), pt + 0.85];
  }
  if (r() < 0.3) { const t = r() * 2 * Math.PI, k = 0.5; return [k * 0.95 * Math.sin(t) ** 3, k * 0.95 * ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.14) - 0.05, 2 + 0.75]; }
  for (;;) { const x = (2 * r() - 1) * 0.95, y = (2 * r() - 1) * 0.95; if (inPoly(HEART, x, y)) return [x, y, 2 + 0.2 + 0.25 * r()]; }
}

// the butterfly (Temple Fay's butterfly curve): its body and antennae (part 2, first), its left wings (part 1), its right
// wings (part 0)
function butterflyPoint(r, part = -1) {
  const pt = part < 0 ? pickPart(r, [0.42, 0.42, 0.16]) : part;
  if (pt === 2) {
    const u = r();
    if (u < 0.55) { const y = -0.55 + 1.05 * r(), w = 0.045 * Math.sqrt(Math.max(0, 1 - ((y - 0.0) / 0.6) ** 2)); return [w * (2 * r() - 1), y, 2 + 0.85]; }
    const sd = u < 0.775 ? -1 : 1, s = r(); const [x, y] = bez([0, 0.48, sd * 0.06, 0.7, sd * 0.16, 0.86, sd * 0.3, 0.92], s);
    return [x + 0.008 * gauss(r), y + 0.008 * gauss(r), 2 + 0.8];
  }
  for (;;) {
    const t = r() * 12 * Math.PI, rr = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.sin(t / 12) ** 5, x = Math.sin(t) * rr / 3.4, y = (Math.cos(t) * rr - 0.6) / 3.4 + 0.08;
    if (Math.abs(x) < 0.05 || (pt === 1) !== (x < 0)) continue;
    return [x + 0.01 * gauss(r), y + 0.01 * gauss(r), pt + 0.55 + 0.35 * r()];
  }
}

// two beamed eighth notes: their heads (part 1, first: two dots), their stems (part 0), the beam (part 2)
const NOTES = { heads: [[-0.42, -0.62], [0.46, -0.4]], rx: 0.26, ry: 0.18, tilt: -0.42, tops: [0.62, 0.84], beam: 0.15 };
function notesPoint(r, part = -1) {
  const N = NOTES, pt = part < 0 ? pickPart(r, [0.25, 0.45, 0.3]) : part, i = r() < 0.5 ? 0 : 1, [hx, hy] = N.heads[i], sx = hx + N.rx * 0.93;
  if (pt === 1) {
    const a = r() * 2 * Math.PI, rim = r() < 0.4, k = rim ? 1 + 0.03 * gauss(r) : Math.sqrt(r()), ex = N.rx * k * Math.cos(a), ey = N.ry * k * Math.sin(a), c = Math.cos(N.tilt), s2 = Math.sin(N.tilt);
    return [hx + ex * c - ey * s2, hy + ex * s2 + ey * c, 1 + (rim ? 0.9 : 0.55)];
  }
  if (pt === 0) { const y = hy + 0.06 + (N.tops[i] - hy - 0.06) * r(); return [sx + 0.012 * gauss(r), y, 0.85]; }
  const s = r(), v = r(), x0 = N.heads[0][0] + N.rx * 0.93, x1 = N.heads[1][0] + N.rx * 0.93, x = x0 + (x1 - x0) * s, y = N.tops[0] + (N.tops[1] - N.tops[0]) * s - N.beam * v;
  return [x, y, 2 + (v < 0.12 || v > 0.88 ? 0.9 : 0.6)];
}

// the hourglass: its sand (part 2, first: two mounds and a thread), its glass (part 1), its frame (part 0)
const HG = { h: 0.82, w: (y) => { const t = Math.min(1, Math.abs(y) / 0.82); return 0.05 + 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.78) / 2), 1.6) * (1 - 0.16 * Math.pow(Math.max(0, (t - 0.78) / 0.22), 2)); } };   // (round bulbs, a narrow neck)
function hourglassPoint(r, part = -1) {
  const pt = part < 0 ? pickPart(r, [0.3, 0.35, 0.35]) : part;
  if (pt === 1) { const y = (2 * r() - 1) * HG.h, sd = r() < 0.5 ? -1 : 1; return [sd * (HG.w(y) + 0.012 * gauss(r)), y, 1 + 0.8]; }
  if (pt === 0) {
    const u = r();
    if (u < 0.6) { const sd = r() < 0.5 ? -1 : 1, x = (2 * r() - 1) * 0.72, y = sd * (HG.h + 0.04 + 0.07 * r()); return [x, y, 0.75]; }
    const sd = r() < 0.5 ? -1 : 1; return [sd * (0.66 + 0.012 * gauss(r)), (2 * r() - 1) * (HG.h + 0.04), 0.7];
  }
  const u = r();
  if (u < 0.12) return [0.008 * gauss(r), -0.5 + 0.5 * r(), 2 + 0.9];   // (the falling thread)
  for (;;) {
    const top = u < 0.45, y = top ? 0.05 + 0.3 * r() : -HG.h + 0.4 * r(), x = (2 * r() - 1) * HG.w(y) * 0.95;
    if (top ? y > 0.05 + 0.28 * (Math.abs(x) / HG.w(y)) ** 0.5 + 0.02 : y < -HG.h + 0.38 * (1 - (x / 0.55) ** 2)) return [x, y, 2 + 0.35 + 0.3 * r()];
  }
}

// a tree: its trunk and boughs (part 0, first), its twigs (part 1), then its blossom (part 2); a fixed branching
const TREE = (() => {
  const rs = mulberry32(0x7ee5), seg = [], tips = [];
  const grow = (x, y, a, L, d) => {
    const x2 = x + L * Math.sin(a), y2 = y + L * Math.cos(a); seg.push([x, y, x2, y2, d]);
    if (d >= 7) { tips.push([x2, y2]); return; }
    const sp = 0.42 + 0.12 * rs();
    grow(x2, y2, a - sp + 0.08 * (rs() - 0.5), L * (0.7 + 0.08 * rs()), d + 1);
    grow(x2, y2, a + sp + 0.08 * (rs() - 0.5), L * (0.7 + 0.08 * rs()), d + 1);
  };
  grow(0, -0.98, 0, 0.5, 0);
  const pick = (lo, hi) => { const S = seg.filter((q) => q[4] >= lo && q[4] <= hi), w = S.map((q) => Math.hypot(q[2] - q[0], q[3] - q[1]) * (1.6 - 0.15 * q[4])); return { S, w, tot: w.reduce((a, b) => a + b, 0) }; };
  return { low: pick(0, 3), high: pick(4, 7), tips };
})();
function treePoint(r, part = -1) {
  const pt = part < 0 ? pickPart(r, [0.32, 0.28, 0.4]) : part;
  if (pt === 2) { const [tx, ty] = TREE.tips[Math.floor(r() * TREE.tips.length)], a = r() * 2 * Math.PI, d = 0.07 * Math.sqrt(r()); return [tx + d * Math.cos(a), ty + d * Math.sin(a), 2 + 0.45 + 0.5 * r()]; }
  const B = pt === 0 ? TREE.low : TREE.high; let k = r() * B.tot, i = 0; while (i < B.S.length - 1 && k > B.w[i]) { k -= B.w[i]; i++; }
  const [x0, y0, x1, y1, d] = B.S[i], s = r(), th = 0.032 * Math.pow(0.68, d), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, g = gauss(r) * th;
  return [x0 + dx * s - (dy / l) * g, y0 + dy * s + (dx / l) * g, pt + 0.8];
}

export const SHAPES = {
  heart: { point: heartPoint, order: [1, 0, 2], share: [0.3, 0.3, 0.4], white: [0.15, 0.15, 0.1], boost: [1.2, 1.2, 0.8], ext: [0.97, 0.95], size: 1.1 },
  butterfly: { point: butterflyPoint, order: [2, 1, 0], share: [0.42, 0.42, 0.16], white: [0.05, 0.05, 0.3], boost: [1.35, 1.35, 0.9], ext: [0.95, 0.95], size: 1.1 },
  notes: { point: notesPoint, order: [1, 0, 2], share: [0.25, 0.45, 0.3], white: [0.2, 0.3, 0.2], boost: [1.1, 1.1, 1], ext: [0.8, 1.0], size: 1.1 },
  hourglass: { point: hourglassPoint, order: [2, 1, 0], share: [0.3, 0.35, 0.35], white: [0.1, 0.35, 0.4], boost: [0.9, 1.2, 1], ext: [0.76, 0.95], size: 1.1 },
  tree: { point: treePoint, order: [0, 1, 2], share: [0.32, 0.28, 0.4], white: [0, 0.05, 0.45], boost: [1.1, 1, 1.05], ext: [1.0, 1.0], size: 1.1 },
  blackhole: { point: blackHolePoint, order: [1, 0, 2], share: [0.46, 0.14, 0.4], white: [0, 0.5, 0], boost: [1, 1.5, 1], ext: [1.65, 0.95], size: 1 },
  moon: { point: moonPoint, order: [1, 0, 2], share: [0.55, 0.15, 0.3], white: [0.35, 0.6, 0], boost: [1, 1.35, 0.55], ext: [0.85, 0.85], size: 1.15 },
  rose: { point: rosePoint, order: [0, 1, 2], share: [0.33, 0.37, 0.3], white: [0, 0.3, 0.2], boost: [0.9, 1.25, 1.05], ext: [0.6, 1.0], size: 1.1 },
  mozart: { point: mozartPoint, ...MOZART },   // (Mozart in profile, after Posch's medallion of 1789: shape-mozart.js)
};
export const SHAPE_IDS = Object.keys(SHAPES);

const DUSTNOTES_VERT = riverVariant('',
`  vec2 S = vec2(ku * uAspect, uLineY + 0.012);
  float hp = (0.08 + 0.16 * aE.w) * (0.6 + 0.8 * g3), k = 1.0 - exp(-a / 1.0);
  // (a small cone, widening and curling as it rises)
  vec2 p = S + vec2((g2 - 0.5) * (0.012 + 0.06 * k) + 0.012 * k * sin(a * 2.5 + aS.x * 30.0) + 0.02 * (g1 - 0.5) * k, hp * k);
`,
`  float I = aE.w * smoothstep(0.0, 0.1, a) * (1.0 - smoothstep(0.45 * life, life, a)) * (0.4 + 0.9 * exp(-a / 1.1));
  I *= 1.0`);
const RIVER_FRAG = `
varying vec3 vCol; varying float vSoft;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float g = vSoft > 0.5 ? exp(-d2 * 2.5) * (1.0 - d2) : exp(-d2 * 3.0) * (1.0 - d2);
  gl_FragColor = vec4(vCol * g, 0.0);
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
// ---- the stars behind: aA: place (x, y, 0..1 of the field), depth (0 far .. 1 near), brightness seed; aB: colour seed,
// twinkle rate, phase, spare. The field wraps round a little beyond the picture, so a star drifting off one edge comes
// back unseen at the other.
const STAR_VERT = `${COMMON}
attribute vec4 aA, aB;
uniform float uT, uPx, uSGain, uPulse; uniform vec2 uDrift;
varying vec3 vCol; varying float vSpike;
void main() {
  float dep = aA.z, sp = 1.0 + dep * dep;
  float W = uAspect + 0.2, Hh = 1.0 - uLineY + 0.2;
  float x = fract(aA.x + uDrift.x * sp * uT / W) * W - 0.1;
  float y = uLineY - 0.1 + fract(aA.y + uDrift.y * sp * uT / Hh) * Hh;
  float b = pow(aA.w, 40.0);                       // (mostly faint, a few bright)
  float px = (1.0 + 1.3 * dep + 6.0 * b) * uPx;
  float I = (0.12 + 0.4 * dep + 3.0 * b) * uSGain;
  I *= 1.0 + (0.4 - 0.25 * b) * sin(uT * (0.7 + 2.3 * aB.y) + aB.z * 6.2832) * smoothstep(0.3, 0.9, fract(aB.y * 7.7));   // (some twinkle)
  I *= 1.0 + 0.15 * uPulse;
  float k = aB.x;
  vec3 c = k < 0.55 ? vec3(0.8, 0.88, 1.0) : k < 0.82 ? vec3(1.0) : k < 0.96 ? vec3(1.0, 0.9, 0.74) : vec3(1.0, 0.74, 0.52);
  vCol = c * I;
  vSpike = b > 0.5 ? 1.0 : 0.0;
  if (px < 1.6) { vCol *= px * px / 2.56; px = 1.6; }
  gl_PointSize = vSpike > 0.5 ? px * 3.0 : px;
  gl_Position = vec4(vec2(x / uAspect, y) * 2.0 - 1.0, 0.0, 1.0);
}`;
// where the stars and the haze show: above the keys, wherever the picture is dark (30 Nov: the user asked for the whole
// background full of stars, not only Side light's dark side)
const STAR_MASK = `
uniform float uSide;
float starMask(vec2 uv) {
  float m = uFade * smoothstep(uLineY + 0.01, uLineY + 0.07, uv.y);
  if (m <= 0.0) return 0.0;
  vec3 c = texture2D(tScene, uv).rgb;
  return m * (1.0 - smoothstep(0.04, 0.2, max(max(c.r, c.g), c.b)));
}`;
const STAR_FRAG = `${COMMON}${STAR_MASK}
varying vec3 vCol; varying float vSpike;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float d2 = dot(q, q);
  if (d2 > 1.0) discard;
  float g;
  if (vSpike > 0.5) {
    // a bright star: its core, a soft glow, and two fine glints across it
    vec2 Q = q * 3.0; float a = abs(q.x), b = abs(q.y);
    g = exp(-dot(Q, Q) * 3.0) + 0.06 * exp(-d2 * 6.0) + 0.35 * (exp(-b * 90.0) * pow(1.0 - a, 3.0) + exp(-a * 90.0) * pow(1.0 - b, 3.0));
  } else g = exp(-d2 * 3.0) * (1.0 - d2);
  gl_FragColor = vec4(vCol * g * starMask(gl_FragCoord.xy / uRes), 0.0);
}`;
const NEBULA_FRAG = `${COMMON}${NOISE}${STAR_MASK}
uniform float uT, uNGain, uNScale; uniform vec3 uN1, uN2;
varying vec2 vUv;
float nfbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * snoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main() {
  float m = starMask(vUv);
  if (m <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec2 p = vec2(vUv.x * uAspect, vUv.y) / uNScale + vec2(-0.006, 0.002) * uT;
  float f = nfbm(p), h = nfbm(p * 0.6 + vec2(5.3, 1.1));
  float cloud = smoothstep(-0.1, 0.7, f) * (0.5 + 0.5 * smoothstep(-0.4, 0.5, h));
  gl_FragColor = vec4(mix(uN1, uN2, smoothstep(-0.5, 0.5, h)) * cloud * uNGain * m, 0.0);
}`;

const smoothstepJS = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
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
  // (kind: 'river'; 'riverrise', the rising river, each burst of notes feeding an eddy of its own: aG; 'galaxy', the
  // dust galaxy, its size following the recent music: act)
  function buildRiver(kind = 'river') {
    const R = FLOAT[kind];
    const ru = { uRGain: U(1), uT: U(0), uKick: U(0), uPulse: U(0), uAmt: U(0.5), uPx: U(1), uPoolR: U(0.1), uLife: U(R.life), uPool: U(new THREE.Vector2()),
      uSpeed: U(R.speed), uSpread: U(R.spread ?? 0), uRise: U(R.rise ?? 0),
      uKeyU: U(Array.from({ length: 32 }, () => new THREE.Vector4(-1, -1, -1, -1))), uHandC: U([new THREE.Color('#7fb0ff'), new THREE.Color('#5fe0c8')]) };
    if (kind === 'riverrise') Object.assign(ru, { uGrow: U(R.grow), uClimbK: U(R.climb.k), uClimbP: U(R.climb.pow), uClimbD: U(R.climb.delay), uRMax: U(0.2), uTop: U(FLOAT.region.top) });
    if (kind === 'galaxy' || kind === 'galaxies') Object.assign(ru, { uArms: U(R.arms), uOmP: U(R.omega), uInT: U(R.inT), uFlat: U(R.tilt.flat), uTurn: U(R.tilt.turn), uCore: U(1.5) });
    if (kind === 'galaxies') Object.assign(ru, { uRoom: U(0), uCen: U(0), uRc: U(0.05), uM0: U(R.m0), uOld: U(1) });
    if (kind === 'shape') Object.assign(ru, { uRoom: U(0), uCen: U(0), uOld: U(1), uPhi: U(0), uPhi2: U(0), uAx: U(R.ax[0]), uFlash: U(0), uSettle: U(R.settle), uPartK: U(new THREE.Vector3(1, 1, 1)), uPartW: U(new THREE.Vector3()), uPartB: U(new THREE.Vector3(1, 1, 1)) });
    const m = mat(ru, kind === 'river' ? RIVER_VERT : kind === 'riverrise' ? RISE_VERT : kind === 'galaxy' ? GALAXY_VERT : kind === 'dustnotes' ? DUSTNOTES_VERT : kind === 'shape' ? SHAPE_VERT : GROW_VERT, RIVER_FRAG, additive);
    let g = null, pts = null, times = null, piece, act = null, grow = null, phases = null, madeTall = null, madeShape = null;
    const scene = new THREE.Scene();
    // the growing galaxy: how much of the piece's music has been played by t (each note's light, velocity evened out
    // in busy passages, coming in over 1.2 s), as a share of all of it; and the piece's length
    const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    function growOf(notes, w) {
      const on = notes.map((n) => n.onset), cum = new Float64Array(notes.length + 1);
      w.forEach((x, i) => { cum[i + 1] = cum[i] + x; });
      const tot = cum[notes.length] || 1, len = notes.length ? on[on.length - 1] - on[0] : 0;
      const at = (t) => {
        let a = 0, b = on.length; while (a < b) { const c = (a + b) >> 1; if (on[c] <= t) a = c + 1; else b = c; }
        let i = a - 1, e = 0;
        for (; i >= 0 && t - on[i] < 1.2; i--) e += w[i] * ease((t - on[i]) / 1.2);
        return Math.min(1, (cum[i + 1] + e) / tot);
      };
      return { at, tot, len, join: (i) => (cum[i] + 0.5 * w[i]) / tot };
    }
    function make(pc, handOf, tall = false, shapeId = 'blackhole') {
      if (pts) { scene.remove(pts); g.dispose(); }
      const notes = (pc && pc.notes ? pc.notes : []).slice().sort((x, y) => x.onset - y.onset), list = [];
      const rnd = mulberry32(0x5eed1e), B = R.busy, rg = mulberry32(0x9e7e5);
      let lo = 0, hi = 0, gen = null, ni = -1;
      const wOf = kind === 'galaxies' || kind === 'shape' ? [] : null;   // (the growing galaxy: each note's light, to know how far it has grown)
      for (const n of notes) {
        ni++;
        // how busy the music is round it (notes a second within B.win s): a busy passage lets each note go with less
        // light and fewer grains, so the eddy fills to about the same light as a slow one (never blown out)
        while (notes[lo].onset < n.onset - B.win) lo++;
        while (hi < notes.length && notes[hi].onset <= n.onset + B.win) hi++;
        const f = Math.min(B.max ?? 1, Math.pow(B.ref / ((hi - lo) / (2 * B.win)), B.pow)), kf = Math.max(B.min, f);   // (B.max: a sparse passage may give more)
        const vel = n.vel ?? 0.7, k = Math.max(3, Math.round((R.grains[0] + (R.grains[1] - R.grains[0]) * Math.min(1, vel)) * kf * (kind === 'shape' && tall ? R.tall.grains : 1))), ns = rnd(), hand = handOf ? handOf(n) : (n.pitch < 60 ? 1 : 0);
        const span = Math.min(n.dur || 0.3, 1.6) * 0.8;   // (a held note keeps letting its light go: a thread as long as it sounds)
        // (the rising river: a new eddy after a pause, or when this one has been fed long enough)
        if (gen && (n.onset - gen.last > R.gen.gap || n.onset - gen.t0 > R.gen.span)) gen = null;
        if (kind === 'riverrise' && !gen) gen = { t0: n.onset, seed: rg() };
        if (gen) gen.last = n.onset;
        if (wOf) wOf.push(Math.min(1, vel) * f);
        const ga = [gen ? gen.t0 : 0, gen ? gen.seed : 0], gi = list.length;
        for (let i = 0; i < k; i++) { const sx = rnd(), sy = rnd(), sz = rnd(); list.push([n.onset + span * Math.pow(rnd(), 1.4), n.pitch, hand, (0.35 + 0.65 * Math.min(1, vel)) * f / kf, sx, sy, sz, ns, ga[0], ga[1]]); }
        if (wOf) for (let i = gi; i < list.length; i++) list[i][9] = ni;   // (its note, for where it joins: below)
      }
      if (wOf) { grow = growOf(notes, wOf); for (const r of list) { r[8] = grow.join(r[9]); r[9] = 0; } }
      // (the hidden shape: each grain's place in the picture and its random depth; the piece's span for the turn)
      const T = kind === 'shape' ? new Float32Array(Math.max(1, list.length) * 4) : null;
      if (T) {
        const rs = mulberry32(0xb1ac0), D = R.depth, P = R.phases, SH = SHAPES[shapeId] || SHAPES.blackhole;
        ru.uPartW.value.set(...SH.white); ru.uPartB.value.set(...SH.boost);
        const first = notes.length ? notes[0].onset : 0, last = notes.length ? notes[notes.length - 1].onset : 1, len = last - first;
        if (tall || len < P.minLen) phases = [{ t0: first, tR: Math.min(last + R.reveal.after, tall ? first + R.tall.at : 1e9), part: -1 }];
        else {
          // the cuts: the longest pause between notes near each share of the piece; each phase face-on in that pause
          const ons = notes.map((n) => n.onset), cut = (f) => {
            const c = first + f * len; let best = -1, bg = -1;
            for (let i = 0; i + 1 < ons.length; i++) if (Math.abs(ons[i] - c) <= P.snap * len && ons[i + 1] - ons[i] > bg) { bg = ons[i + 1] - ons[i]; best = i; }
            return best < 0 ? c : ons[best] + Math.min(R.reveal.after, 0.8 * bg);
          };
          const [c1, c2] = P.at.map(cut);
          phases = [{ t0: first, tR: c1, part: SH.order[0] }, { t0: c1 + P.hold, tR: c2, part: SH.order[1] }, { t0: c2 + P.hold, tR: last + R.reveal.after, part: SH.order[2] }];
        }
        const cnt = [0, 0, 0];
        list.forEach((r) => {
          let k = phases.findIndex((ph) => r[0] <= ph.tR); if (k < 0) k = phases.length - 1;
          const [x, y, w] = SH.point(rs, phases[k].part), gz = (rs() + rs() + rs() + rs() - 2) / 0.577; r.push(x, y, D * 0.6 * gz, w); cnt[Math.floor(w)]++;   // (its depth soft-edged, about normal: no hard-edged slab or tube when turned)
        });
        // (in phases each part gets the grains of its own stretch of music: their light evened out to the design)
        const tot = cnt[0] + cnt[1] + cnt[2] || 1;
        ru.uPartK.value.set(...[0, 1, 2].map((i) => (phases.length > 1 && cnt[i] ? Math.max(0.4, Math.min(2.2, Math.pow(SH.share[i] / (cnt[i] / tot), P.pow))) : 1)));
      }
      madeTall = tall; madeShape = shapeId;
      list.sort((x, y) => x[0] - y[0]);
      const N = list.length, E = new Float32Array(Math.max(1, N) * 4), Sd = new Float32Array(Math.max(1, N) * 4), Gd = new Float32Array(Math.max(1, N) * 2);
      times = new Float32Array(N);
      list.forEach((r, i) => { E.set(r.slice(0, 4), i * 4); Sd.set(r.slice(4, 8), i * 4); Gd.set(r.slice(8, 10), i * 2); if (T) T.set(r.slice(10, 14), i * 4); times[i] = r[0]; });
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, N) * 3), 3));
      g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setAttribute('aS', new THREE.BufferAttribute(Sd, 4));
      if (kind === 'riverrise' || kind === 'galaxies') g.setAttribute('aG', new THREE.BufferAttribute(Gd, 2));
      if (T) g.setAttribute('aT', new THREE.BufferAttribute(T, 4));
      // (the dust galaxy: how much has been played recently, 10 times a second: each note's velocity, coming in over a
      // second or two and fading over R.act s, scaled by its 90th percentile)
      if (kind === 'galaxy') {
        const t0 = -3, end = (pc && pc.duration ? pc.duration : notes.reduce((mx, x) => Math.max(mx, x.onset + x.dur), 0)) + R.life + 5, n10 = Math.ceil((end - t0) * 10) + 2;
        const v = new Float32Array(n10);
        for (const x of notes) { const i0 = Math.max(0, Math.ceil((x.onset - t0) * 10)); for (let i = i0; i < Math.min(n10, i0 + R.act * 50); i++) { const dt = t0 + i / 10 - x.onset; if (dt >= 0) v[i] += (x.vel ?? 0.7) * (1 - Math.exp(-dt / 1.5)) * Math.exp(-dt / R.act); } }
        const sorted = Array.from(v).filter((x) => x > 1e-3).sort((x, y) => x - y), q = sorted.length ? sorted[Math.floor(sorted.length * 0.9)] : 1;
        act = (t) => { const f = Math.max(0, Math.min(n10 - 1.001, (t - t0) * 10)), i = Math.floor(f), w = f - i; return Math.min(1.15, (v[i] * (1 - w) + v[i + 1] * w) / q); };
      }
      pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    }
    const lower = (x) => { let a = 0, b = times.length; while (a < b) { const c = (a + b) >> 1; if (times[c] < x) a = c + 1; else b = c; } return a; };
    const galK = (o) => { const G = FLOAT.galSize, v = Number.isFinite(o.galSize) ? Math.max(0, Math.min(1, o.galSize)) : G.def; return G.k[0] + (G.k[1] - G.k[0]) * v; };
    return {
      update(o, tb) {
        if (piece !== o.piece || !g || (kind === 'shape' && (madeTall !== !!o.tall || madeShape !== (o.shape || 'blackhole')))) { piece = o.piece; make(o.piece, o.handOf, !!o.tall, o.shape || 'blackhole'); }
        const { t, aspect, tall } = o, u = ru, am = kind === 'dustnotes' ? 1 : Math.max(0, Math.min(1, o.amount)), A = R.amount;   // (the dust notes: not the In the dark amount)
        { const on = kind !== 'dustnotes' && !!o.plume; if (!!m.defines.PLUME !== on) { if (on) m.defines.PLUME = 1; else delete m.defines.PLUME; m.needsUpdate = true; } }   // (Notes "Dust": PLUME)
        u.uT.value = t; u.uKick.value = tb.kick(t); u.uPulse.value = Math.min(1.2, tb.pulse(t)); u.uAmt.value = am;
        u.uPx.value = o.H / 1080; u.uLife.value = R.life;
        // the amount: 0 nothing, then more grains, a wider eddy and more light, evenly to the eye
        u.uRGain.value = R.gain[o.view] * A.k * Math.pow(am, A.pow) * (o.fadeAll ?? 1);   // (and the whole picture's fade in and out: "Sheet music + hands")
        if (kind === 'river') {
          const pu = (o.center ? 0.5 : tall ? R.pool.u.tall : R.pool.u.wide) * aspect;   // (o.center: Notes "No notes", in the middle)
          // the eddy's size (kept within the picture), and its middle low in the dark side, just above the keys
          const r = Math.min(R.pool.r[0] + (R.pool.r[1] - R.pool.r[0]) * am, (1 - pu / aspect) * aspect * 0.6 + 0.02);
          u.uPoolR.value = r;
          u.uPool.value.set(pu + 0.02 * Math.sin(t / 37) * aspect, o.lineY + R.pool.lift + R.pool.h * 0.7 * r + 0.012 * Math.sin(t / 29 + 1));
        } else if (kind === 'riverrise') {
          // each eddy born low with this radius, widening as it climbs, never wider than the dark side's room
          const pu = (o.center ? 0.5 : tall ? R.pool.u.tall : R.pool.u.wide) * aspect;
          u.uPoolR.value = Math.min(R.pool.r[0] + (R.pool.r[1] - R.pool.r[0]) * am, (aspect - pu) * 0.5);
          u.uRMax.value = Math.min(R.rmax * (FLOAT.region.top - o.lineY), (aspect - pu) * 0.85);
          u.uPool.value.set(pu + 0.02 * Math.sin(t / 37) * aspect, o.lineY);
        } else if (kind === 'dustnotes') {
          // (nothing to place: the dust rises from its keys)
        } else if (kind === 'shape') {
          // the hidden shape: in the middle of the dark side (Side light) or above the keys (Room light), as large as fits;
          // turned (1 - u^pow) of the way at share u of the piece, face-on reveal.after s after the last note, a flash then
          const gx = (o.room || o.center ? R.mid.room : tall ? R.mid.u.tall : R.mid.u.wide) * aspect, gy = o.lineY + R.mid.h * (1.0 - o.lineY), gk = galK(o);
          const SHD = SHAPES[o.shape] || SHAPES.blackhole, SHX = SHD.ext;   // (the shape's half width and half height, in its units)
          const Rf = Math.max(0.03, Math.min((R.r[0] + (R.r[1] - R.r[0]) * am) * gk * SHD.size, Math.min(gx, aspect - gx) * 0.97 / SHX[0], (gy - o.lineY - 0.03) / SHX[1], (1.0 - gy) / SHX[1]));
          u.uPx.value *= Math.pow(gk, FLOAT.galSize.px);
          u.uPoolR.value = Rf; u.uPool.value.set(gx, gy);
          // the phase t is in (or the hold after its reveal): turned (1 - u^pow) of the way, a later phase first turning
          // away over phases.away s; face-on from each reveal until the next phase begins
          let ph = 0; while (ph + 1 < phases.length && t >= phases[ph + 1].t0) ph++;
          const P = phases[ph], uu = Math.max(0, Math.min(1, (t - P.t0) / Math.max(1, P.tR - P.t0)));
          const k = (1 - Math.pow(uu, R.pow)) * (ph > 0 ? smoothstepJS(0, 1, (t - P.t0) / R.phases.away) : 1);
          u.uPhi.value = R.turn[0] * Math.PI / 180 * k; u.uPhi2.value = R.turn[0] * R.turn[1] * Math.PI / 180 * k * Math.sin(1.3 + 0.9 * uu * Math.PI);
          u.uAx.value = R.ax[0] + 1.1 * ph + R.ax[1] * Math.sin(t / 23);
          u.uFlash.value = phases.reduce((f, q, i) => f + (i === phases.length - 1 ? R.reveal.flash : R.reveal.flash * R.reveal.mid) * smoothstepJS(q.tR - 0.6, q.tR, t) * Math.exp(-Math.max(0, t - q.tR) / R.reveal.decay), 0);
          // (the settled dust's light evened out for how much has been played so far: as bright at an early reveal as at
          // the end, never blown out as the dust piles up)
          u.uOld.value = Math.max(R.old.min, Math.min(1, Math.pow(R.old.dens * Rf * Rf / (grow.tot * Math.max(0.03, grow.at(t))), R.old.pow)));
          u.uRoom.value = o.room ? 1 : 0; u.uCen.value = o.center ? 1 : 0;
          if (o.room) u.uRGain.value *= R.room;
        } else if (kind === 'galaxies') {
          // the growing galaxy: in the middle of the dark side (Side light) or above the keys (Room light), its full size
          // kept within the picture (a little smaller for a short piece), its radius now following the music played so
          // far; the settled dust's light evened out for how much there is
          const top = FLOAT.region.top, gx = (o.room || o.center ? R.mid.room : tall ? R.mid.u.tall : R.mid.u.wide) * aspect, gy = o.lineY + R.mid.h * (1.0 - o.lineY), gk = galK(o);   // (half way between the keys and the top of the picture)
          const lenF = R.lenK[0] + (1 - R.lenK[0]) * Math.min(1, grow.len / R.lenK[1]);
          const Rf = Math.max(0.03, Math.min((R.r[0] + (R.r[1] - R.r[0]) * am) * lenF * gk, Math.min(gx, aspect - gx) * 1.08, (gy - o.lineY - 0.02) / 0.42, (1.0 - gy) / 0.42));   // (its faint edge may run off the picture)
          u.uPx.value *= Math.pow(gk, FLOAT.galSize.px);
          u.uPoolR.value = Rf;
          u.uRc.value = Rf * Math.sqrt(R.m0 + (1 - R.m0) * grow.at(t));
          u.uPool.value.set(gx + 0.008 * Math.sin(t / 41) * aspect, gy + 0.006 * Math.sin(t / 31 + 2));
          u.uOld.value = Math.max(R.old.min, Math.min(1, Math.pow(R.old.dens * Rf * Rf / grow.tot, R.old.pow)));
          u.uRoom.value = o.room ? 1 : 0; u.uCen.value = o.center ? 1 : 0;
          u.uCore.value = 1.0 + 0.5 * Math.min(1.2, tb.pulse(t));
          if (o.room) u.uRGain.value *= R.room;
        } else {
          // the galaxy: in the middle of the dark side above the keys, its size following the recent music, kept within
          // the picture; its core brighter on the beats
          const top = FLOAT.region.top, gx = (o.center ? 0.5 : tall ? R.mid.u.tall : R.mid.u.wide) * aspect, gy = o.lineY + R.mid.h * (top - o.lineY);
          const gk = galK(o), size = (R.r[0] + (R.r[1] - R.r[0]) * am) * (0.7 + 0.4 * (act ? act(t) : 0.5)) * gk;
          u.uPoolR.value = Math.max(0.02, Math.min(size, Math.min(gx, aspect - gx) * 0.95, (gy - o.lineY - 0.02) / 0.55, (0.995 - gy) / 0.55));
          u.uPx.value *= Math.pow(gk, FLOAT.galSize.px);
          u.uPool.value.set(gx + 0.01 * Math.sin(t / 41) * aspect, gy + 0.008 * Math.sin(t / 31 + 2));
          u.uCore.value = 1.4 + 0.6 * Math.min(1.2, tb.pulse(t));
        }
        for (let i = 0; i < 32; i++) u.uKeyU.value[i].set(...[0, 1, 2, 3].map((j) => { const p = i * 4 + j; return p >= 21 && p <= 108 ? o.keyAt(p) : -1; }));
        if (o.handColors) for (let h = 0; h < 2; h++) if (o.handColors[h]) u.uHandC.value[h].copy(o.handColors[h]);
        const a = kind === 'galaxies' || kind === 'shape' ? 0 : lower(t - R.life - 0.01), b = am > 0 ? lower(t + 1e-4) : a;
        g.setDrawRange(a, Math.max(0, b - a));
        return b - a;
      },
      draw(renderer, target, o) {
        if (!(o.amount > 0 || kind === 'dustnotes') || !g || g.drawRange.count <= 0) return;
        renderer.setRenderTarget(target); renderer.render(scene, ortho);
      },
      dispose() { if (g) g.dispose(); m.dispose(); },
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

  // ---- the stars behind: made once (the most there may be), as many drawn as the space above the keys holds; the nebula
  // haze a quad over the picture
  function buildStars() {
    const R = FLOAT.stars, n = R.max, A = new Float32Array(n * 4), B = new Float32Array(n * 4), r = mulberry32(0x57a25);
    for (let i = 0; i < n * 4; i++) { A[i] = r(); B[i] = r(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4));
    const su = { uT: U(0), uPx: U(1), uSGain: U(1), uPulse: U(0), uDrift: U(new THREE.Vector2(...R.drift)), uSide: U(0) };
    const m = mat(su, STAR_VERT, STAR_FRAG, additive);
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    const nu = { uT: su.uT, uSide: su.uSide, uNGain: U(0), uNScale: U(R.neb.scale), uN1: U(new THREE.Color(0.22, 0.26, 0.62)), uN2: U(new THREE.Color(0.18, 0.5, 0.56)) };
    const nm = mat(nu, quadVert, NEBULA_FRAG, additive);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), nm); quad.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(quad); scene.add(pts);
    const viol = new THREE.Color(0.3, 0.22, 0.6), sea = new THREE.Color(0.12, 0.42, 0.55);
    return {
      update(o, tb) {
        const t = o.t;
        su.uT.value = t; su.uPx.value = o.H / 1080; su.uPulse.value = Math.min(1.2, tb.pulse(t));
        su.uSGain.value = R.gain[o.view] * (o.fadeAll ?? 1);
        su.uSide.value = o.room ? 0 : 1;
        nu.uNGain.value = R.neb[o.view] * (o.fadeAll ?? 1);
        // the haze tinted a little by the hands' colours
        if (o.handColors) { nu.uN1.value.copy(viol).lerp(o.handColors[0] || viol, 0.3); nu.uN2.value.copy(sea).lerp(o.handColors[1] || sea, 0.3); }
        const k = Math.min(n, Math.round(R.dens * (o.aspect + 0.2) * (1 - o.lineY + 0.2)));
        g.setDrawRange(0, k);
        return k;
      },
      draw(renderer, target) { renderer.setRenderTarget(target); renderer.render(scene, ortho); },
      dispose() { g.dispose(); m.dispose(); nm.dispose(); quad.geometry.dispose(); },
    };
  }

  let table = null, tablePiece;
  return {
    // o: { kind, t, amount (0..1), piece, W, H (the drawing's size in pixels), lineY (the keyboard's line of light,
    // share of the height from the bottom), right (the lamp on the right), view ('keys' or 'comb'), scene (the picture's
    // texture before the fade), stars ('galaxies', 'all' or 'off': Stars behind), fade: { from, gamma, hot, keep, dark }, flashes: [{ x, y (shares of the picture), heat,
    // color }], fadeAll (the whole picture's fade in and out, 0..1), keyU (each key's place across the picture, share of
    // the width, by pitch), handOf (a note's hand: 0 right, 1 left), handColors ([right, left]) }. Returns how many
    // things it drew.
    draw(renderer, target, o) {
      const kind = FLOAT_KINDS.includes(o.kind) && o.kind !== 'none' ? o.kind : null;
      if (!kind && !o.dust) return 0;
      // what is drawn: one look, or the mist with the bubbles rising through it
      // (and Notes "Dust", o.dust: fed into a look made of dust, rising as plumes first, o.plume; otherwise as dust notes
      // of their own, rising and fading)
      const dusty = ['river', 'riverrise', 'galaxy', 'galaxies', 'shape'].includes(kind), plume = !!o.dust && dusty;
      const parts = !kind ? [] : kind === 'mistbubbles' ? ['mist', 'bubbles'] : [kind];
      if (o.dust && !dusty) parts.push('dustnotes');
      // (Stars behind: first, so the look is drawn over them)
      if (kind && (o.stars === 'all' || ((o.stars ?? 'galaxies') === 'galaxies' && FLOAT.stars.show.includes(kind)))) parts.unshift('stars');
      for (const p of parts) if (!built[p]) built[p] = p === 'stars' ? buildStars() : p === 'mist' ? buildMist() : p === 'river' || p === 'riverrise' || p === 'galaxy' || p === 'galaxies' || p === 'shape' || p === 'dustnotes' ? buildRiver(p) : p === 'bubbles' ? buildBubbles() : buildFlakes();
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
      for (const p of parts) { count += built[p].update({ ...o, plume, aspect, tall, y0, y1, keyAt }, table, reg); built[p].draw(renderer, target, { ...o, kind: p }); }
      renderer.autoClear = keep;
      return count;
    },
    dispose() { for (const k of Object.keys(built)) built[k].dispose(); },
  };
}
