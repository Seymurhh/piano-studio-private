// The "Keys" picture: a grand piano's keyboard seen from above, with the notes falling onto it as bars of molten glass.
// Each bar is a glass shell with hot liquid glass flowing inside; where it reaches the keys it glows white-hot, the key
// goes down and warms, and embers fly up. Everything is a pure function of the music time t, so a video export draws
// exactly what playback shows.
import * as THREE from '../vendor/three.min.js?v=7';
import { isBlack } from './midi.js?v=13';
import { createHands, handMeshes, KEY_TILT, KEY_LAYOUTS, KEY_LAYOUT_DEFAULT } from './hands.js?v=70';   // v70: fingers 2-5 bend in an upright plane (straight from above); v69: handmesh v47 (realer hands); v68: handmesh v46 (slimmer fingers); v67: handmesh v45
import { skinnedHands } from './handmesh.js?v=47';   // v47: realer hands (joints, knuckles, tendons, webs in the mesh; pinker skin with its zones, light through the fingers, patchy gloss, clearer nails); v46: slimmer fingers (0.88 of the measured girth); v45: finger proportions + Side light's fade on the lamp's light only, a struck key's burst on the fingertip (uTipB); v43: fingers as thick as measured hands, skin relief
import * as HANDMESH from './handmesh.js?v=47';   // (its newer helpers are looked up by name, so an older cached copy still loads)

const A0 = 21, C8 = 108;
const Y0 = 0.82;          // height of the line where the notes meet the keys (just above the black keys' tops)
const PLANE_Z = -0.32;    // the notes fall in this upright plane, just behind the keys
const LEAD = 1.9;         // seconds a note is visible before it reaches the keys
// Where the picture's bottom edge crosses the hands: the wrist joint's height and place along the keys when the hand
// plays the white keys (measured over five pieces: the wrist is 0.42-0.75 high, at z 7.8-11.45, mostly 10.3-11.1). The
// joint then sits on the edge; reaching in over the black keys, a little of the forearm shows; its end never does.
const WRIST = { y: 0.47, z: 11.2 };
// The studio's "Piano position" (opts.pianoPos, 28 Nov 2026): the bottom edge crosses the hands further up than the wrist
// line, so the keyboard sits lower in the picture: 'lower' (the default) cuts the hands just below the knuckles of the
// back of the hand, 'lowest' shows mostly the fingers. (WRIST.z, 11.2, was the old framing, down to the wrist.)
export const PIANO_POS = { lower: 9.6, lowest: 8.0 };
// The cameras (elev: degrees above the level, looking down; fov: the lens, degrees up the picture; tilt: the plane the
// glass bars fall in, leaning back to face the camera).
// "Keys + hands": above the keys, looking down at them and up the wall of falling notes; the keyboard at least
// minW white keys across [wide, tall] and the camera aimed `up` above the key line [wide, tall].
const KEYS_CAM = { elev: 70, fov: 30, tilt: 58, minW: [44, 0], up: [1.0, 7.5] };
// "Keys + hands" seen from the side (29 Nov 2026, the user asked for a side view): the camera up at the treble end,
// looking down along the keyboard at the hands, gliding with them (FOLLOW); dir: from where it looks to the camera
// (x along the keys to the treble, y up, z toward the player; [wide, tall]: in a tall picture more along the keys, so
// they run up the picture); dist: how far [wide, tall] for keys in play `w0`
// white keys across, further as they spread (pow); at: the point it looks at (white keys toward the bass of the
// hands' middle (less: toward the treble), height, depth, [wide, tall] pictures)
const SIDE_CAM = { fov: 30, dir: { wide: [0.7, 0.45, 0.55], tall: [0.85, 0.5, 0.22] }, dist: [33, 44], w0: 26, pow: 0.7, at: { wide: [-1.0, 0.4, 6.0], tall: [-2.0, 0.4, 6.4] } };
const PORC_KEYS = '#c4c1ba';   // porcelain's colour in the Keys picture
// The skin's tone in the Keys picture. The pale "fair" tone (handmesh.js, the default) is tuned for the warm, low light
// of "Sheet music + hands"; under this picture's brighter, neutral light and its own tone mapping it came out almost
// white-pink (the back of the hand at saturation 0.12). This deeper, slightly pinker tone brings the back of the hand to
// hue 21 degrees, saturation 0.34, as the reference's hue (21-22; its candle light makes it 0.55 saturated); "medium",
// used here before, came out at hue 25 (yellower), saturation 0.28. (29 Nov, realer hands: the user found the skin too
// orange or peach. Measured on photographs of real hands from above, under neutral light, the back of the hand lies at
// hue 4-10 degrees, saturation 0.13-0.31; '#d08c74' gave hue 21, saturation 0.35 here, after ACES's push toward orange.
// This tone gives hue 12, saturation 0.27.)
const KEYS_SKIN = '#c68c86';
const GLASS_COMB = 0.85;       // how much light glass hands let through in "Sheet music + hands" (1 elsewhere)
// Glass hands in "Keys + hands": over the black below the keys, clear glass (transmission 1) showed only that black and
// read as dark hands. There they let `T` of the light through and take `env` of the room's reflections, so the glass
// keeps its own pale blue-white body under the key light, with crisp highlights.
const GLASS_KEYS = { T: 0.85, env: 0.6 };
const GLASS_ENV = 0.3;         // and their own share of the room's reflections there (with only the dark room's, it went smoky)
// "Sheet music + hands": a camera behind and above the pianist's hands, lower than the Keys picture's so the curved
// fingers read as fingers, through a longer lens from further off so the keyboard has little perspective (its keys
// stand nearly upright from end to end). wide: still, its keys `fill` of the width; tall: following the hands.
const COMB_CAM = { wide: { elev: 54, fov: 6, tilt: 48, fill: 0.92 }, tall: { elev: 54, fov: 24, tilt: 48 } };
// The floor under the keyboard in "Sheet music + hands", round the wrists: dark wood, in deep shade, so the keys and
// hands glow out of the dark as in the candle-lit reference. Its colour: the paper's (linear) times k, warmed toward
// walnut (tint), and never darker than min (on a dark paper the grain would vanish); its grain (walnut: long soft
// streaks along the keyboard, with fine fibres) changes it by up to `grain` either way. It lies in the pool of light
// round the hands too, more softly (its share far from them: `pool`, from the keys' floor up to 1).
const FLOOR = { k: 0.022, tint: [1.12, 0.96, 0.8], min: '#0d0907', grain: 0.4, pool: 0.35 };
// The rail in front of the keys (the key slip) in "Sheet music + hands": dark walnut under clear lacquer, nearly black
// but with its grain showing in the light (colour, grain as for the floor).
const SLIP = { color: '#2a1a0f', grain: 0.6, roughness: 0.38 };
// The pool of light round the hands (handmesh.js HAND_FX.uPool): the key light on the keys and the case is full round
// each hand and falls to `floor` of itself away from them (`w` white keys beyond a hand, 63% of the way there: a
// Gaussian), and toward the back of the keys to `back` (from z 4 back to z 0), so the keys away from the hands lie in
// soft shade and a struck key's light stands out. Each hand's pool covers the keys its hand (its middle finger's
// knuckle) passes over within `reach` s either side, smoothed by a Gaussian of `sigma` s on a `dt` grid: a pure
// function of t that stretches over a run and drifts like a lamp moved over the hands, never lagging behind a fast run
// nor chasing each leap. peak: the share inside a pool (the keys a little darker than the hands under the same light);
// room: how far the room's own light on the keys (ambient, reflections) falls off with the pool too. Per picture: comb
// ("Sheet music + hands"), keys ("Keys + hands", whose white keys under its own bright light take it more softly).
const POOL = { comb: { w: 6, floor: 0.34, back: 0.6, peak: 0.9, room: 0.7 }, keys: { w: 9, floor: 0.42, back: 0.75, peak: 1, room: 0.7 }, dt: 0.1, reach: 0.35, sigma: 0.5 };
// How brightly a played key glows in its hand's colour, for its heat: [black key, white key], per picture.
const KEY_GLOW = { comb: [0.8, 0.3], keys: [0.7, 0.14] };   // (30 Nov: white keys 0.5/0.32 -> 0.3/0.14: their glow, now at the back end, burned out to white)
// The burst as a key is struck (the "Flash at the keys" slider, o.flash: 0 none, 1 its usual strength, 1.5 by default):
// from the onset it is full for about 0.1 s and gone by about 0.35 s (shape: a share `fast` falling as
// exp(-(age / tau)^pow), the rest as exp(-age / tail)), times vel[0] + vel[1] * the note's velocity. It lights the key's
// face in its hand's colour (glow: emissive [black, white]; tint: how far the key's own colour turns to the hand's, at
// most tintMax), throws a pool of light round the key (light: the point light's intensity per unit of burst [Sheet music
// + hands, Keys + hands], held: its share of the steady held glow; at y above the keys, z along them, reaching `dist`)
// and onto the fingertip that struck it (tip: the skin's own glow there, handmesh.js uTipBurst). A pure function of t.
const BURST = { fast: 0.8, tau: 0.15, pow: 1.6, tail: 0.5, vel: [0.35, 0.9], glow: { comb: [1.0, 0.25], keys: [1.6, 0.2] }, tint: { comb: [0, 0.1], keys: [0, 0.12] }, tintMax: 0.25,
  light: [6, 3], held: [1, 0.45], y: 1.05, z: 0.6, dist: 5.5, tip: 0.7 };
// (natural light, 30 Nov 2026: the user found the lit keys and lights unnatural and asked for realistic reflections.)
// A played key no longer turns into a block of its hand's colour: it stays a key, and the light comes from where its
// note lands, at the back: its glow (emissive) is strongest at the key's back end and falls off toward the front (KEY_LIT:
// fall, the length over which it falls to 1/e, units; edge, what is left at the front), its own colour only slightly
// tinted (tint above), and the burst's point light sits at the landing point, low over the back of the key (y, z above),
// lighting the key's top, its neighbours and the finger with a natural fall-off. The flare there is smaller (FLARE: size
// [base, per heat], strength).
const KEY_LIT = { fall: 1.5, edge: 0.12 };
const FLARE = { size: [0.32, 0.6], k: 0.6 };
// Reflections (KEY_REFL): the glossy key tops reflect the falling notes, their light and the glowing line, as a mirror
// would (the scene's layer REFL_LAYER drawn from the camera mirrored in the plane of the white keys' tops, at res of the
// picture's size, into a texture with mip levels), by the Fresnel law of a plastic (F0) seen at that angle, times k per
// [black, white] (the black keys' polished coat reflects more), blurred by bias mip levels [black, white] (the white
// keys are a little rougher); only on the tops (up: how upright the surface must be).
const KEY_REFL = { res: 0.5, F0: 0.04, k: [2.2, 1.2], bias: [0.6, 2.6], up: [0.8, 0.95] };
const REFL_LAYER = 3;
const burstAt = (age) => (age < 0 ? 0 : BURST.fast * Math.exp(-((age / BURST.tau) ** BURST.pow)) + (1 - BURST.fast) * Math.exp(-age / BURST.tail));
// The walnut grain (floor and key slip): a share either way (-0.5 .. 0.5) at world point p.
const GRAIN_GLSL = `
float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }
float gfbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * gn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float walnut(vec2 p) {          // p: along the grain, across it (world units)
  vec2 q = p * vec2(0.08, 0.7);
  float w = gfbm(q + vec2(3.0 * gfbm(q * 0.5 + 4.1), 0.0));
  float rings = 0.5 + 0.5 * sin(w * 24.0 + p.y * 1.3);
  float fibre = gn(p * vec2(1.2, 16.0));
  return 0.55 * (rings - 0.5) + 0.3 * (fibre - 0.5) + 0.7 * (w - 0.5);
}`;
// The key light of "Sheet music + hands": one warm, low light from the pianist's left and in front, like the candle-lit
// reference video (about 3000 K, 25 degrees up), so each finger and black key throws a long soft shadow to the right
// and up the keys, and the fingers are lit on one side and shaded on the other; the veins and tendons, which need a
// grazing light, show. A darker room round it (ambient, env), its penumbra wide (theta: a candle is a large, soft source),
// and on skin the light a touch cooler (tint), or warm light on warm skin turns it orange. pos: from the middle of the
// keys; target (cx, 0, 2). On the skin the fill is weaker still, so the side of the hand away from the light falls into
// shade as in the photographs: a faint rim from behind (rim), the light the keys throw back up onto the undersides
// (bounce), and the room's reflections at skinEnv (the skin has its own share of them; the rest of the scene has env).
const COMB_LIGHT = { color: '#ffd2a0', intensity: 2.4, pos: [-22, 12, 16], ambient: 0.015, env: 0.08, theta: 0.12, tint: [1, 1, 1.04], rim: [0.3, 0.26, 0.22], bounce: [0.18, 0.155, 0.125], skinEnv: 0.04 };
// "Side light" (the Look tab's Light; "Room light", the light above, is the default): chiaroscuro, one warm key light
// from the pianist's left or right (opts.lightSide) and no fill, so each finger is lit on the side toward the light and
// falls into deep shade on the other, and the whole picture fades into black away from the light (stage.js SIDE_FADE:
// drawn in the materials, on the lamp's light only, so what gives light of its own still shines in the dark). dir: toward the light from the keys, for light from the left (x turned round for the right): low
// (about 18 degrees up), from the side and a little from in front, so it rakes across the keys and the backs of the
// hands and each finger throws a long shadow along the keys. Per picture (comb: "Sheet music + hands", keys: "Keys +
// hands"): colour, intensity, the room's ambient and reflections nearly gone (env, and skinEnv on the skin in "Sheet
// music + hands"), the penumbra (theta), and on the skin: the key light's tint, a faint rim only from the lit side and
// behind (rim, rimDir for light from the left), almost no light bounced up from the keys (bounce), and the small
// shades of the skin's own folds in full (cavity: handmesh.js CAVITY; 0 in Room light, the look before them); and the
// light a struck key throws round it (flash: a share of Room light's), lower, so that over the dimmer keys the flash of a
// key does not wash its neighbours in its hand's colour, nor light up the dark side.
const RIM_DIR = new THREE.Vector3(0.25, 0.55, -0.8).normalize();   // (the rim's direction in Room light: handmesh.js HAND_FX)
const SIDE_LIGHT = {
  comb: { color: '#ffd3a6', intensity: 3.4, dir: [-1, 0.34, 0.22], ambient: 0, env: 0.006, skinEnv: 0.004, theta: 0.1, tint: [1, 1, 1.04], rim: [0.07, 0.055, 0.04], rimDir: [-0.7, 0.45, -0.55], bounce: [0.035, 0.03, 0.024], cavity: 1, flash: 0.5 },
  keys: { color: '#fff1e4', intensity: 3.3, dir: [-1, 0.34, 0.22], ambient: 0, env: 0.02, theta: 0.09, tint: [1, 1, 1.05], rim: [0.1, 0.085, 0.07], rimDir: [-0.7, 0.45, -0.55], bounce: [0.05, 0.045, 0.04], cavity: 1, flash: 0.6 },
};

// The keys' places: the black keys by the studio's "Black keys" setting (hands.js / fingering.js KEY_LAYOUTS: 'piano',
// spread within each group as on a real piano and 0.5 wide, the default; or 'even', on the white keys' boundaries and
// 0.56 wide, as before the setting). buildKeys fills KX in place for its layout (opts.keyLayout), and the hands it plans
// use the same one.
export const KX = new Array(128).fill(0);
function layoutKeys(id) {
  const L = KEY_LAYOUTS[id] || KEY_LAYOUTS[KEY_LAYOUT_DEFAULT];
  for (let p = A0, n = 0; p <= C8; p++) { KX[p] = (isBlack(p) ? n - 0.5 + L.shift[p % 12] : n) - 25.5; if (!isBlack(p)) n++; }
  return L;
}
layoutKeys(KEY_LAYOUT_DEFAULT);
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Molten glass: two temperature ramps (from cooling glass to white-hot), one for each hand. The bars, the keys' glow and
// the light a struck key throws take their hand's colour from the studio's "Colours" (stage.js THEMES: notes[0] the
// right hand, notes[1] the left, as in every other picture; glassOf) or, in "Sheet music + hands", from the paper's pair
// of hand colours. The fixed amber and copper style below is used only when asked for by name (opts.style).
export const GLASS_STYLES = {
  molten: {
    name: 'Molten glass',
    right: ['#2a0a02', '#c2420a', '#ffa42a', '#fff0c0'],   // amber and gold
    left: ['#24040a', '#a8241e', '#ff6a40', '#ffe0cc'],    // copper and rose
    seam: '#ff9a3a', wall: ['#0b0604', '#030202'], line: '#5a2a10', ember: '#ffb040',
  },
};
// A molten-glass style from the two hands' colours (THREE.Color or hex; right hand first): each ramp runs from the
// colour cooled nearly to black, through a deep shade of it and the colour itself, to a white-hot tint of it (lightness
// in sRGB HSL: GLASS_RAMP); the line at each C and the glowing seam at the keys take the two colours' mix.
const GLASS_RAMP = { l: [0.07, 0.34, null, 0.86], s: [0.9, 1, 1, 0.95], line: 0.035 };
// the luminance (linear) of a colour; and a hand's colour brought to the luminance LIGHT_Y (by at most LIGHT_K either
// way) for the light it gives: a struck key's glow and the light it throws on the keys and fingers, so a pale colour
// (gold, mint, aqua) does not flood the keyboard while a deep one (blue, rose) still shows
const lumY = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const LIGHT_Y = 0.4, LIGHT_K = [0.55, 1.5];
const lightOf = (c) => c.clone().multiplyScalar(Math.min(LIGHT_K[1], Math.max(LIGHT_K[0], LIGHT_Y / Math.max(lumY(c), 1e-4))));
function glassOf(right, left) {
  const S = THREE.SRGBColorSpace, hsl = {};
  const ramp = (c) => { c = new THREE.Color(c); c.getHSL(hsl, S); return GLASS_RAMP.l.map((l, i) => (l == null ? c.clone() : new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * GLASS_RAMP.s[i]), l, S))); };
  const R = ramp(right), L = ramp(left), mid = R[2].clone().lerp(L[2], 0.5);
  return { name: 'Molten glass (hand colours)', right: R, left: L, seam: mid, wall: GLASS_STYLES.molten.wall, line: mid.clone().multiplyScalar(GLASS_RAMP.line / Math.max(lumY(mid), 1e-4)), ember: mid };
}

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
`;

const NOTE_VERT = `
attribute float iX, iW, iOn, iDur, iVel, iHand, iSeed, iBlack;
uniform float uTime, uSpeed, uPad; uniform vec3 uUp, uN, uBase;
varying vec2 vP; varying float vW, vH, vYw, vVel, vHand, vSeed, vOn, vDur;
void main() {
  float h = max(iDur * uSpeed, 0.18);
  float yb = (iOn - uTime) * uSpeed;  // distance along the wall from the keys
  vec2 local = vec2(position.x * (iW + 2.0 * uPad), position.y * (h + 2.0 * uPad) - uPad); // the quad, with room for the glow
  vP = vec2(local.x, local.y);
  vW = iW; vH = h; vVel = iVel; vHand = iHand; vSeed = iSeed; vOn = iOn; vDur = iDur;
  float s = yb + local.y;
  vec3 w = uBase + vec3(iX + local.x, 0.0, 0.0) + uUp * s + uN * (iBlack * 0.06);
  vYw = s;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

// Side light's fade (handmesh.js HAND_SIDE_GLSL; a stand-in when an older cached handmesh.js has none)
const SIDE_GLSL = HANDMESH.HAND_SIDE_GLSL || 'float hsSide() { return 1.0; }';
const SIDE_U = HANDMESH.HAND_FX?.uniforms?.uSideF ? HANDMESH.HAND_FX.uniforms : { uSideF: { value: new THREE.Vector4(0, 0, 1, 1) }, uSideG: { value: new THREE.Vector4(0.1, 0.95, 1, 1) } };
// In Side light the falling notes are lights of their own: on the far side they lose only this share of their light
// (the lamp-lit keys, hands and case all of it, the wall behind the notes too), so they still glow out of the dark.
const NOTE_SIDE = 0.25;
const NOTE_FRAG = `
uniform float uTime, uTop, uGain;
${SIDE_GLSL}
uniform vec3 uR0, uR1, uR2, uR3, uL0, uL1, uL2, uL3;
varying vec2 vP; varying float vW, vH, vYw, vVel, vHand, vSeed, vOn, vDur;
${NOISE}
vec3 ramp(float k, vec3 a, vec3 b, vec3 c, vec3 d) {
  k = clamp(k, 0.0, 1.0);
  return k < 0.33 ? mix(a, b, k / 0.33) : k < 0.72 ? mix(b, c, (k - 0.33) / 0.39) : mix(c, d, (k - 0.72) / 0.28);
}
void main() {
  if (vYw < 0.0) discard;                               // the part that has gone into the keys
  vec2 c = vec2(vP.x, vP.y - vH * 0.5);
  float r = min(min(vW * 0.42, vH * 0.5), 0.32);
  vec2 q = abs(c) - vec2(vW * 0.5, vH * 0.5) + r;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;     // distance to the bar's outline (negative inside)
  float aa = fwidth(d) * 0.9;
  float inside = 1.0 - smoothstep(-aa, aa, d);
  bool sounding = uTime >= vOn;
  float contact = sounding ? exp(-vYw / 0.9) : 0.0;  // white heat where it meets the keys
  float glow = exp(-max(d, 0.0) / 0.10) * (0.18 + 0.5 * contact) * (1.0 - inside);
  if (inside < 0.002 && glow < 0.004) discard;
  // the outline's slope, for the bevel of the glass
  vec2 g = q.x > 0.0 || q.y > 0.0 ? normalize(max(q, 0.0) + 1e-5) * sign(c) : (q.x > q.y ? vec2(sign(c.x), 0.0) : vec2(0.0, sign(c.y)));
  float bw = min(0.16, vW * 0.26);
  float b = clamp(-d / bw, 0.0, 1.0);                                // 0 at the edge, 1 in the middle
  vec3 n = normalize(vec3(g * (1.0 - b) * 1.8, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
  float rim = pow(1.0 - b, 2.2);
  // the liquid glass inside flows down a little faster than the bar falls, in veins that swirl around a hot channel
  float xr = vP.x / max(vW, 0.2);                                   // -0.5 .. 0.5 across the bar
  vec2 f = vec2(xr * 1.8 + vSeed * 7.0, vYw * 0.38 + uTime * 0.9);
  float n1 = fbm(f * vec2(1.2, 1.0));
  float n2 = fbm(f * vec2(2.4, 1.6) + vec2(n1 * 2.2, -uTime * 0.45));
  float veins = smoothstep(0.42, 0.78, n2);                         // bright threads of liquid
  float channel = exp(-pow((xr + 0.12 * sin(vYw * 1.3 + vSeed * 9.0 + uTime * 1.5)) / 0.2, 2.0)); // the hot core, meandering
  float core = smoothstep(0.0, 0.8, b);
  float temp = 0.1 + 0.3 * n1 + 0.32 * veins + 0.26 * channel * (0.7 + 0.3 * vVel) + 0.1 * vVel + 0.7 * contact;
  vec3 hot = vHand > 0.5 ? ramp(temp, uL0, uL1, uL2, uL3) : ramp(temp, uR0, uR1, uR2, uR3);
  vec3 col = hot * mix(0.3, 1.05, core) * (1.0 + 1.5 * contact);
  // the glass shell: clear at the edge, with a thin bright outline, a long highlight down the left side and a soft one on the right
  float edgeLine = smoothstep(0.16, 0.0, b) * smoothstep(-aa * 2.0, 0.0, -abs(d + 0.012) + 0.012);
  float streak = exp(-pow((xr + 0.27) / 0.07, 2.0)) * smoothstep(0.0, 0.5, vP.y) * smoothstep(vH, vH - 0.5, vP.y);
  float streak2 = exp(-pow((xr - 0.3) / 0.05, 2.0)) * 0.35;
  col += vec3(1.0, 0.95, 0.86) * (rim * 0.22 + spec * 0.9 + (streak + streak2) * 0.55 + edgeLine * 0.6);
  col += hot * glow * 3.0;
  float alpha = inside * mix(0.42, 1.0, core) + glow;
  float top = smoothstep(uTop, uTop - 2.5, vYw);                    // appear softly at the top of the picture
  gl_FragColor = vec4(col * uGain * mix(1.0, hsSide(), ${NOTE_SIDE.toFixed(3)}), clamp(alpha, 0.0, 1.0) * top);
}`;

// ---- "Jellyfish" (the Look tab's Notes; Light bars are the default): each note a glowing deep-sea jellyfish on the
// bar's own path and timing. Its bell is the note's leading end and reaches the line at the keys at the onset; there it
// flashes into the key's burst, opening out and fading (stopped at the line); its tentacles trail behind it for as long
// as the note lasts (their ends are the note's end), then stream into the key. Drawn by the shader below on the same
// instanced quads as the bars (no meshes): the bell a signed-distance dome, the tentacles and frilled oral arms analytic
// curves. JELLY: bell: its width a share of the key's spacing [white, black] (never wider than the gap to a note struck
// with it, `chord` s apart, times `gap`, nor narrower than `min`), times `vel` [quiet, loud] and, for a short note, `short`
// [at dur 0.06 s, from 0.35 s on]; height: the dome's height per unit of half-width; pulse: its period [least, more by
// seed] s and depth; tent / arms: how many threads and frilled oral arms. All a pure function of t.
// While a falling one's note is held (29 Nov), its bell, once it has flashed into the burst, settles back on the key as
// a soft glow that pulses slowly (rest: JELLY_FRAG), and its tentacles are drawn in after it, in `drawIn` s, to a short
// fringe under it (drawIn()), dimmer, instead of streaming on into the key like grass for as long as a chord is held;
// at the note's end both fade in `endFade` s.
// "Rising jellyfish" ('rise', the same shader with RISE defined): nothing comes down; each jellyfish is born at its key
// in the burst as the note sounds and swims up, bell on top, in surges with its pulse (swim(): `rise` times the bars'
// speed on average). While the note is held its tentacles still reach down to the key; at the note's end they let go
// and trail after it, as long as the distance it swam while the note sounded. It drifts a little sideways as it goes.
// "No notes" ('none'): neither bars nor jellyfish (nor their plankton): only the keys, the hands, the bursts and the line.
// "Dust" ('dust'): the same here; the rising dust of each note is drawn by float.js (stage.js).
export const NOTE_LOOKS = ['bars', 'jelly', 'rise', 'none', 'dust'];
const JELLY = { w: [1.3, 1.1], chord: 0.12, gap: 0.94, min: 0.36, vel: [0.82, 1.0], short: [0.45, 1.0], warm: '#ffa04a', deep: '#5b4dff', plankton: 420, side: 0.15, rise: 0.42, drawIn: 0.3, endFade: 0.45,
  sheet: { scale: 1.5, gain: 2.0, alpha: 0.55 } };   // ("Sheet music + hands": larger, brighter and a little more solid, to read on the paper)
// How a rising jellyfish swims (29 Nov: as a real one rises): its bell pulses once every T s (SWIM.T: 1.1-1.8 s, by
// its seed), starting as it is born. Its speed is smooth all through (no kinks, never quite stopping): from SWIM.v0 of
// its mean it speeds up (a smoothstep) while the bell contracts, the first SWIM.c of the pulse, to its peak, then eases
// off under drag while the bell slowly relaxes and refills, as (1 - w)^3 (1 + 3w) of the way back (w: the share of the
// glide gone; it leaves the peak and reaches the least speed with no kink). Its mean is 1 (JELLY.rise of the bars'
// speed, as before). swim(): the distance, the speed integrated exactly (a pure function of the age); pulseK(): the
// bell's contraction, in step with the speed (0 relaxed, 1 fully contracted). swimJS: the same in JS (plankton).
// drift(): a soft, smooth sideways wander (two slow waves), the bell leaning gently the way it goes.
const SWIM = { T: [1.1, 0.7], c: 0.32, v0: 0.25 };
SWIM.dv = (1 - SWIM.v0) / (SWIM.c * 0.5 + (1 - SWIM.c) * 0.4);   // (from the least speed to the peak, so the mean is 1)
const SWIM_GLSL = `
float swimT(float seed) { return ${SWIM.T[0].toFixed(3)} + ${SWIM.T[1].toFixed(3)} * seed; }
float swimP(float f) {                                              // the distance within one pulse (0 .. 1 over it)
  float c = ${SWIM.c.toFixed(3)}, a;
  if (f < c) { float w = f / c; a = c * (w * w * w - 0.5 * w * w * w * w); }
  else { float y = 1.0 - (f - c) / (1.0 - c); a = c * 0.5 + (1.0 - c) * (0.4 - y * y * y * y + 0.6 * y * y * y * y * y); }
  return ${SWIM.v0.toFixed(4)} * f + ${SWIM.dv.toFixed(4)} * a;
}
float swim(float age, float seed) { float T = swimT(seed), u = age / T; return T * (floor(u) + swimP(fract(u))) * ${JELLY.rise.toFixed(3)}; }
float pulseK(float age, float seed) {
  float f = fract(max(age, 0.0) / swimT(seed)), c = ${SWIM.c.toFixed(3)};
  if (f < c) { float w = f / c; return w * w * (3.0 - 2.0 * w); }
  float w = (f - c) / (1.0 - c), y = 1.0 - w; return y * y * y * (1.0 + 3.0 * w);
}
float drift(float age, float seed, float r0) { return 0.14 * (0.5 + r0) * (0.7 * sin(age * 0.55 + seed * 11.0) + 0.3 * sin(age * 1.3 + seed * 5.3)) * smoothstep(0.0, 1.5, age); }
// a falling one's tentacles (length L) drawn in after the strike, to a fringe about as long as its bell is wide (r0: its half-width)
float drawIn(float L, float age, float r0) { if (age <= 0.0) return L; float Lr = min(L, 2.2 * r0 + 0.35); return Lr + (L - Lr) * exp(-age / ${JELLY.drawIn.toFixed(3)}); }`;
function swimJS(age, seed) {
  const c = SWIM.c, P = (f) => { let a; if (f < c) { const w = f / c; a = c * (w ** 3 - 0.5 * w ** 4); } else { const y = 1 - (f - c) / (1 - c); a = c * 0.5 + (1 - c) * (0.4 - y ** 4 + 0.6 * y ** 5); } return SWIM.v0 * f + SWIM.dv * a; };
  const T = SWIM.T[0] + SWIM.T[1] * seed, u = age / T;
  return T * (Math.floor(u) + P(u - Math.floor(u))) * JELLY.rise;
}
// "Sheet music + hands" (SHEET, falling): each jellyfish leaves its note on the page and swims down to its key along
// a straight path, its tentacles trailing back toward the note (sheetJelly sets iPath each frame: the bell's apex on
// the notes' plane (x, height), the angle of the way back toward its note, the tentacles' length); uLead: the swim's s.
const JELLY_VERT = `
attribute float iX, iW, iOn, iDur, iVel, iHand, iSeed, iBlack, iJW;
uniform float uTime, uSpeed, uTop; uniform vec3 uUp, uN, uBase; uniform vec2 uJS;
varying vec2 vP; varying float vH, vYw, vVel, vHand, vSeed, vOn, vDur, vJW;
#ifdef SHEET
attribute vec4 iPath; uniform float uLead; varying float vGo, vEm;
#endif
${SWIM_GLSL}
void main() {
  vVel = iVel; vHand = iHand; vSeed = iSeed; vOn = iOn; vDur = iDur; vJW = iJW;
#ifdef SHEET
  float age = uTime - iOn;
  if (age < -uLead || age > iDur + ${(JELLY.endFade + 0.35).toFixed(3)}) { vP = vec2(0.0); vH = 0.0; vYw = -1.0; vGo = 0.0; vEm = 0.0; gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float bHn = iJW * 0.65, Ln = max(iPath.w / uJS.x, 0.3);             // (in the animal's own units: uJS.x of the plane's)
  float h = bHn + drawIn(Ln, age, iJW * 0.5);
  float hw = iJW * 0.62 + 0.3, below = 0.6;
  vec2 local = vec2(position.x * 2.0 * hw, position.y * (h + 0.3 + below) - below);
  vec2 ax = vec2(cos(iPath.z), sin(iPath.z));                       // along the animal, from its bell back toward its note
  vec2 w2 = iPath.xy + (ax * local.y + vec2(ax.y, -ax.x) * local.x) * uJS.x;
  vP = local; vH = bHn + Ln; vYw = w2.y;
  vGo = age < 0.0 ? distance(iPath.xy, vec2(iX, 0.0)) : 0.0;        // how far it still has to go
  vEm = smoothstep(0.0, 0.3, 1.0 + age / uLead);                    // coming out of its note
  gl_Position = projectionMatrix * viewMatrix * vec4(uBase + vec3(w2.x, 0.0, 0.0) + uUp * w2.y + uN * (0.04 + iBlack * 0.06), 1.0);
#elif defined(RISE)
  // rising: the apex at ap above the line, the tentacles' ends L below it (at the key while the note is held)
  float age = uTime - iOn;
  float ap = uSpeed * swim(max(age, 0.0), iSeed);
  float L = max(uSpeed * swim(clamp(age, 0.0, iDur), iSeed), (iJW * 2.6 + 0.2) * uJS.x);
  if (age < 0.0 || ap - L > uTop + 1.0) { vP = vec2(0.0); vH = 0.0; vYw = -1.0; gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float hw = iJW * 0.62 + 0.3 + 0.2 * (0.5 + iJW * 0.5), Ls = L / uJS.x;   // (the animal in its own units: uJS.x of the plane's)
  vP = vec2(position.x * 2.0 * hw, position.y * (Ls + 0.9) - 0.6);   // from above the bell (its halo) to below the threads
  float sl = ap - vP.y * uJS.x;
  vH = Ls; vYw = sl;
  gl_Position = projectionMatrix * viewMatrix * vec4(uBase + vec3(iX + vP.x * uJS.x, 0.0, 0.0) + uUp * sl + uN * (0.04 + iBlack * 0.06), 1.0);
#else
  float age = uTime - iOn;
  if (age > iDur + ${(JELLY.endFade + 0.35).toFixed(3)}) { vP = vec2(0.0); vH = 0.0; vYw = -1.0; gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float h = max(iDur * uSpeed, iJW * 2.6 + 0.2);                     // (a short note: tentacles about three times its bell)
  float bHn = iJW * 0.65, hq = bHn + drawIn(max(h - bHn, 0.3), age, iJW * 0.5);   // (after the strike: drawn in)
  float yb = max((iOn - uTime) * uSpeed, 0.0);                      // (the bell stops at the line at the onset, and rests there)
  float hw = iJW * 0.62 + 0.3;                                       // room for the swaying threads and the glow
  float below = 0.6;
  vec2 local = vec2(position.x * 2.0 * hw, position.y * (hq + 0.3 + below) - below);
  vP = local; vH = h;
  float s = yb + local.y;
  vYw = s;
  gl_Position = projectionMatrix * viewMatrix * vec4(uBase + vec3(iX + local.x, 0.0, 0.0) + uUp * s + uN * (0.04 + iBlack * 0.06), 1.0);
#endif
}`;
const JELLY_FRAG = `
uniform float uTime, uTop, uGain, uSpeed; uniform vec2 uTopB, uJS;
uniform vec3 uHandR, uHandL, uWarm, uDeep;
${SIDE_GLSL}
varying vec2 vP; varying float vH, vYw, vVel, vHand, vSeed, vOn, vDur, vJW;
#ifdef SHEET
varying float vGo, vEm;
#endif
${SWIM_GLSL}
float h1(float n) { return fract(sin(n * 127.1 + 0.37) * 43758.5453); }
// a fine thread: its brightness at distance d, half-width ww, never thinner than about a pixel (px), keeping its light
float thread(float d, float ww, float px) { float w = max(ww, 0.8 * px); return exp(-d * d / (w * w)) * (ww / w); }
void main() {
  if (vYw < 0.0) discard;                                           // what has gone into the keys
  float px = max(length(vec2(dFdx(vP.y), dFdy(vP.y))), 1e-4);       // world units per pixel
#ifdef SHEET
  float age = uTime - vOn, yb = vGo;                                // the head's distance from its key
#else
  float age = uTime - vOn, yb = -age * uSpeed;                      // the head's distance from the line
#endif
  vec3 hc = vHand > 0.5 ? uHandL : uHandR;
  float R0 = vJW * 0.5;
  // ---- the bell: it pulses (a quick contraction, a slow relaxing), at its own pace
#ifdef RISE
  float k = pulseK(age, vSeed);                                     // (in step with its swimming: SWIM_GLSL)
  // rising: no opening out at the line; instead born small in the burst, growing to full size in a quarter second
  float dis = 0.0, born = 0.4 + 0.6 * smoothstep(0.0, 0.25, age);
  float dx = drift(age, vSeed, R0);                                 // the bell's sideways drift
  float tl = 0.2 * clamp((drift(age + 0.05, vSeed, R0) - drift(age - 0.05, vSeed, R0)) / (0.1 * 0.14 * 0.78 * (0.5 + R0)), -1.0, 1.0);   // (leaning the way it drifts)
  float by = vP.y;                                                  // below the bell's apex
  float held = age < vDur ? 1.0 : 0.0;
#else
  float ph = fract(age / (0.58 + 0.3 * vSeed) + vSeed * 3.7);
  float k = ph < 0.28 ? smoothstep(0.0, 0.28, ph) : 1.0 - smoothstep(0.28, 1.0, ph);
  // after the strike: opening out and fading at the line (dis0); then, while the note is held, settling as a soft dome
  // of light resting upright on the key (rest: turned over while it is dark, at 0.24 s), pulsing slowly, its tentacles
  // drawn in under it; gone at the note's end
  float rest = age > 0.0 ? smoothstep(0.2, 0.6, age) * (1.0 - smoothstep(vDur, vDur + ${JELLY.endFade.toFixed(3)}, age)) : 0.0;
  float dis0 = clamp(age / 0.24, 0.0, 1.0), dis = mix(dis0, 0.2, rest);
  k *= 1.0 - 0.6 * rest;
#ifdef SHEET
  float born = 0.45 + 0.55 * vEm;                                   // (coming out of its note, small)
#else
  float born = 1.0;
#endif
  float dx = 0.0, held = 0.0, tl = 0.0;
  float by = vP.y;                                                  // above the bell's apex (it stops at the line at the onset)
#endif
  float R = R0 * (1.0 - 0.14 * k) * (1.0 + 0.7 * dis) * born;
  float bH = R0 * 1.3 * (1.0 + 0.16 * k) * (1.0 - 0.45 * dis) * born;
#ifndef RISE
  if (age > 0.24) by = bH - vP.y;                                   // (resting: the dome upright, its rim on the line)
#endif
  float bx = vP.x - dx;
#ifdef RISE
  { float cs = cos(tl), sn = sin(tl), y0 = by - 0.5 * bH; bx = cs * (vP.x - dx) + sn * y0; by = -sn * (vP.x - dx) + cs * y0 + 0.5 * bH; }   // (leaning)
#endif
  float xr = clamp(bx / R, -1.0, 1.0), ew = sqrt(max(0.0, 1.0 - xr * xr));
  float rimY = bH + 0.04 * R * ew + 0.035 * R0 * sin(bx / R * 18.85 + vSeed * 6.0);   // the margin, gently scalloped
  vec2 q = vec2(bx / (R * (1.0 + 0.05 * smoothstep(0.45, 1.0, by / bH))), (by - bH) / bH);   // (the margin flared a little)
  float dl = length(q);
  float dE = (dl - 1.0) * min(R, bH);
  float d = max(dE, by - rimY);                                     // signed distance (about) to the bell's outline
  float aa = max(fwidth(d), px) * 0.9;
  float inside = 1.0 - smoothstep(-aa, aa, d);
  float nz = sqrt(max(0.0, 1.0 - min(dot(q, q), 1.0)));
  float fres = 1.0 - nz;
  // radial ribs: meridians of the dome seen from the side, converging on the apex
  float sx = clamp(q.x / sqrt(max(0.02, 1.0 - q.y * q.y)), -1.0, 1.0);
  float a = asin(sx) * 14.0 / 6.2832 + vSeed * 4.0 + 0.05 * sin(uTime * 0.7 + vSeed * 9.0);
  float fa = fwidth(a), da = abs(fract(a + 0.5) - 0.5);
  float rib = (1.0 - smoothstep(0.07, 0.07 + max(fa, 0.03) * 1.6, da)) * (1.0 - smoothstep(0.2, 0.45, fa)) * smoothstep(-0.98, -0.75, q.y);
  float band = 0.5 + 0.5 * cos(da * 12.566);                        // the lit jelly between two ribs
  // the warm body: pale gold, strongest in the middle of the dome, with a hotter core
  float cr = q.x * q.x * 2.4 + (q.y + 0.5) * (q.y + 0.5) * 3.2, body = exp(-cr), hotc = exp(-cr * 6.0);
  // the margin: a thin bright line along the bell's opening, and the flared rim
  float margin = exp(-abs(by - rimY) / (0.05 * R0 + px)) * smoothstep(1.1, 0.85, abs(bx / R));
#ifdef RISE
  float approach = exp(-age / 0.6);                                 // brightest just born, near the keys
  float flash = exp(-age / 0.09) * (0.6 + 0.6 * vVel);
  float life = 1.0 - 0.35 * smoothstep(vDur, vDur + 2.0, age);      // a little dimmer once the note has ended
#else
  float approach = yb > 0.0 ? exp(-yb / 1.1) : 1.0;                 // brighter as it nears the keys
  float flash = (age > 0.0 ? exp(-age / 0.07) : approach * 0.35) * (0.6 + 0.6 * vVel);
  float life = (1.0 - dis0) * (1.0 - dis0) + rest * 0.36 * (0.72 + 0.28 * sin(age * 3.9 + vSeed * 6.3));
#endif
  vec3 gold = mix(uWarm, vec3(1.0, 0.93, 0.78), 0.22);
#ifndef RISE
  gold = mix(gold, hc, 0.5 * rest);                                 // (resting: more of its hand's colour)
#endif
  vec3 skin = hc * (0.05 + 0.12 * band) * (1.0 - 0.6 * rib) + hc * 0.8 * pow(fres, 3.0);
  vec3 bell = skin + gold * (body * 0.62 * (0.65 + 0.35 * band) * (1.0 - 0.75 * rib) + hotc * 0.25) * (0.8 + 0.4 * vVel) + mix(hc, gold, 0.45) * margin * 0.5;
  bell *= (0.8 + 0.3 * vVel) * (1.0 + 0.4 * approach) * (1.0 + 1.8 * flash);
  float halo = exp(-max(d, 0.0) / (0.09 + 0.12 * flash)) * (1.0 - inside);
  vec3 col = (bell * inside + hc * halo * (0.22 + 0.9 * flash)) * life;
  float alpha = inside * uJS.y * life;
  // ---- the tentacles: fine luminous threads from the margin, trailing to the note's end, swaying in a travelling wave
  float bHn = R0 * 1.3;
  float s = vP.y - bHn;                                             // along them, from the margin
  float Lt = max(vH - bHn, 0.3), dxT = dx - 0.5 * bHn * sin(tl);   // (their root follows the bell's lean)
#ifdef RISE
  // they lag behind the bell: bunched a little as it pushes, streaming out as it glides, later further down them
  s *= 1.0 + 0.1 * pulseK(age - 0.45 * clamp(s / Lt, 0.0, 1.0), vSeed) * smoothstep(0.0, 0.4, age);
#endif
#ifdef RISE
  float sounding = smoothstep(vDur, vDur + 1.5, age);               // (after the note's end: thinner and dimmer)
  float thin = 1.0 - 0.3 * sounding, endF = 1.0;
#else
  Lt = drawIn(Lt, age, R0);                                         // (after the strike: drawn in to a short fringe)
  float sounding = clamp(age / 0.45, 0.0, 1.0);                     // (and thinner and dimmer, gone at the note's end)
  float thin = 1.0 - 0.4 * sounding, endF = age > 0.0 ? (1.0 - smoothstep(vDur, vDur + ${JELLY.endFade.toFixed(3)}, age)) * (1.0 - 0.8 * smoothstep(0.2, 0.6, age)) : 1.0;
#endif
  vec3 tent = vec3(0.0);
  if (s > -0.06 && s < Lt + 0.1) {
    float grow = min(1.0, s / (2.2 * R0 + 0.4)), fan = smoothstep(0.0, 6.0, s), lng = smoothstep(1.5, 6.0, Lt);
    float nT = mix(5.0, 11.0, smoothstep(0.8, 4.0, Lt));              // (fewer threads on a short note)
    for (int i = 0; i < 11; i++) {
      if (float(i) >= nT) break;
      float fi = float(i), hi = h1(vSeed * 91.0 + fi * 7.13), hj = h1(vSeed * 13.0 + fi * 3.71);
      float u = (fi + 0.5) / nT * 2.0 - 1.0;
      float x0 = (u + 0.09 * (hj - 0.5)) * R0 * (0.9 - 0.12 * grow + 0.3 * (hi - 0.5) * grow + 0.3 * fan);
      float Li = Lt * (0.86 + 0.14 * hi) * (Lt < 2.0 ? 0.78 + 0.22 * hj : 1.0);
      float lam = 2.4 + 3.2 * hj, amp = (0.03 + 0.07 * hi + 0.04 * (1.0 - lng)) * (0.3 + 0.7 * grow) * (0.5 + R0) * (1.0 + 0.8 * fan);
      float arg = 6.2832 * (s / lam - uTime * (0.3 + 0.25 * hj)) + hi * 30.0;
      float f = s / Li;
      float anc = held * f * f;                                     // (held: the ends still at the key, swaying less there)
      float xc = (x0 + amp * sin(arg) * (1.0 - 0.7 * anc) + 0.08 * grow * (0.5 + R0) * sin(s * 0.3 + uTime * 0.5 + hj * 9.0)) * (1.0 - 0.5 * anc) + dxT * (1.0 - held * f);
      float sl = amp * cos(arg) * 6.2832 / lam;
      float dd = abs(vP.x - xc) / sqrt(1.0 + sl * sl);
      float along = smoothstep(-0.05, 0.05, s) * (1.0 - smoothstep(0.8, 1.0, f)) * mix(1.0, mix(0.7, 0.32, lng), f);
      vec3 c = mix(mix(hc, uWarm, 0.3), mix(hc, uDeep, 0.6), smoothstep(0.0, 0.65, f) * mix(0.4, 1.0, lng));
      tent += c * thread(dd, 0.009 * (1.0 - 0.55 * f) * thin, px) * along * (0.45 + 0.4 * hj) * smoothstep(-0.1, 0.1 + 0.4 * lng, s);
    }
    // the oral arms: a few frilled, translucent curtains from under the bell, shorter than the threads
    float sa = vP.y - bHn * 0.8, La = min(Lt * 0.62, 7.0 * R0 + 0.6) + 0.25;
    if (sa > 0.0 && sa < La) {
      float ga = min(1.0, sa / (2.5 * R0 + 0.3));
      for (int i = 0; i < 4; i++) {
        float fi = float(i), hi = h1(vSeed * 57.0 + fi * 5.3);
        float fa2 = sa / La;
        float xa = dxT + (fi - 1.5) * R0 * 0.16 + ga * (0.06 + 0.08 * hi) * (0.5 + R0) * sin(6.2832 * (sa / (3.0 + 1.5 * hi) - uTime * 0.25) + fi * 1.9 + vSeed * 7.0);
        float aw = R0 * (0.24 + 0.08 * hi) * pow(max(1.0 - fa2, 0.0), 0.7) * (0.75 + 0.25 * sin(sa * 6.0 - uTime * 1.4 + fi * 2.0)) * thin;
        float e = abs(vP.x - xa) / max(aw, px);
        float rib2 = smoothstep(1.0, 0.6, e) * (0.3 + 0.6 * smoothstep(0.3, 0.9, e) + 0.2 * sin(sa * 8.0 + e * 3.0 + fi - uTime * 0.8));
        vec3 c = mix(mix(vec3(0.92, 0.86, 1.0), hc, 0.45), mix(hc, uDeep, 0.5), smoothstep(0.0, 0.8, fa2));
        tent += c * rib2 * 0.4 * smoothstep(0.0, 0.5 * R0 + 0.1, sa) * (1.0 - fa2 * 0.6) * min(1.0, aw / px);
        alpha += rib2 * 0.05 * smoothstep(0.0, 0.5 * R0 + 0.1, sa) * endF;
      }
    }
  }
  float tdim = (0.85 + 0.3 * vVel) * (age > 0.0 ? mix(1.0, 0.6, sounding) : 1.0) * endF;
#ifdef RISE
  if (age < 0.0) discard;
#endif
  col += tent * tdim * 1.25;
#if defined(SHEET)
  float top = vEm;                                                  // coming out of its note on the page
#elif defined(RISE)
  float top = smoothstep(uTop + uTopB.y, uTop - uTopB.x, vYw + vP.y * uJS.x);   // the whole animal fading as its bell nears the top
#else
  float top = smoothstep(uTop, uTop - 2.5, vYw);                    // appear softly at the top of the picture
#endif
  float m = top * uGain * mix(1.0, hsSide(), ${JELLY.side.toFixed(3)});
  if (max(col.r, max(col.g, col.b)) * m < 0.002 && alpha < 0.002) discard;
  gl_FragColor = vec4(col * m, clamp(alpha, 0.0, 1.0) * top);
}`;
// the plankton: faint specks drifting slowly up through the plane of the notes (a little in front of it and behind),
// lit by the nearest jellyfish (uB: x, height on the plane, strength, hand) and the keys' bursts (uK)
const PLANKTON_VERT = `
attribute vec4 iS;
uniform float uTime, uTop, uX0, uXW; uniform vec3 uUp, uN, uBase, uHandR, uHandL;
uniform vec4 uB[24]; uniform vec4 uK[5];
varying vec2 vQ; varying vec3 vC;
void main() {
  float span = uTop + 3.0;
  float s = mod(iS.y * span + uTime * (0.12 + 0.1 * iS.w), span) - 1.0;
  float x = uX0 + iS.x * uXW + 0.25 * sin(uTime * (0.2 + 0.2 * iS.w) + iS.w * 40.0);
  float z = (iS.z - 0.5) * 3.0;
  float sz = 0.028 + 0.04 * fract(iS.w * 7.31);
  vec3 lit = vec3(0.0);
  for (int i = 0; i < 24; i++) { vec4 b = uB[i]; if (b.z <= 0.0) continue; vec2 dv = vec2(x - b.x, s - b.y); lit += (b.w > 0.5 ? uHandL : uHandR) * b.z / (1.0 + dot(dv, dv) * 1.4); }
  for (int i = 0; i < 5; i++) { vec4 b = uK[i]; if (b.z <= 0.0) continue; vec2 dv = vec2(x - b.x, s - b.y); lit += (b.w > 0.5 ? uHandL : uHandR) * b.z / (1.0 + dot(dv, dv) * 0.5); }
  float tw = 0.6 + 0.4 * sin(uTime * (1.0 + 2.0 * iS.w) + iS.w * 70.0);
  float edge = smoothstep(-1.0, 0.5, s) * smoothstep(uTop, uTop - 3.0, s);
  vC = (vec3(0.16, 0.2, 0.3) * tw + lit * 0.5) * edge;
  vQ = position.xy * 2.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(uBase + vec3(x + position.x * sz * 3.0, 0.0, 0.0) + uUp * (s + position.y * sz * 3.0) + uN * z, 1.0);
}`;
const PLANKTON_FRAG = `
uniform float uGain;
${SIDE_GLSL}
varying vec2 vQ; varying vec3 vC;
void main() {
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 9.0);
  gl_FragColor = vec4(vC * a * uGain * mix(1.0, hsSide(), ${JELLY.side.toFixed(3)}), 0.0);
}`;

const WALL_FRAG = `
uniform vec3 uA, uB, uLine, uUp, uBase; uniform float uTime, uPedal, uEnergy, uBgK; uniform float uC[16]; uniform int uNC; // uBgK: the background darkness (1 as designed, 0 pitch black)
varying vec3 vW;
${NOISE}
${SIDE_GLSL}
void main() {
  float y = dot(vW - uBase, uUp);
  vec3 col = mix(uA, uB, clamp(y / 26.0, 0.0, 1.0));
  col *= 0.85 + 0.3 * fbm(vec2(vW.x * 0.05, y * 0.04 - uTime * 0.03));      // a slow, faint heat haze
  float lines = 0.0;
  for (int i = 0; i < 16; i++) { if (i >= uNC) break; float dx = abs(vW.x - uC[i]); lines += smoothstep(0.05, 0.0, dx); }
  col += uLine * lines * (0.35 + 0.65 * exp(-y / 7.0));
  col += uLine * 2.2 * exp(-max(y, 0.0) / 1.6) * (0.25 + 0.5 * uPedal + 0.4 * uEnergy);  // warm light pooling above the keys
  gl_FragColor = vec4(col * hsSide() * uBgK, 1.0);
}`;

// the pool of light round the hands (HAND_FX.uPool; a stand-in when an older cached handmesh.js has none)
const POOL_U = HANDMESH.HAND_FX?.uniforms?.uPoolK ? HANDMESH.HAND_FX.uniforms : { uPool: { value: new THREE.Vector4() }, uPoolK: { value: new THREE.Vector4(8, 1, 1, 0) }, uPoolZ: { value: new THREE.Vector2(1, 4) } };
const POOL_GLSL = HANDMESH.HAND_POOL_GLSL || 'float hsPool(vec3 p) { return 1.0; }';
// the floor's colour for a paper colour (FLOOR)
const floorColor = (hex) => { const c = new THREE.Color(hex || '#3b3a38').multiplyScalar(FLOOR.k), m = new THREE.Color(FLOOR.min), [r, g, b] = FLOOR.tint; return c.setRGB(Math.max(c.r * r, m.r), Math.max(c.g * g, m.g), Math.max(c.b * b, m.b)); };
// Walnut grain on a material (the floor and the key slip): its colour changed by up to `amp` either way along world
// coordinates `uv` (GLSL, of vGW, the world point); with `pool` (an unlit material), the pool of light round the hands
// too, its share far from them raised by `pool` toward 1 (lit materials take the pool with the key light, handReceiver),
// and Side light's fade into the dark (hsSide; lit materials take it with the key light too).
function woodGrain(m, name, amp, uv, pool = null) {
  m.onBeforeCompile = (sh) => {
    if (pool != null) for (const k of ['uPool', 'uPoolK', 'uPoolZ', 'uSideF', 'uSideG']) sh.uniforms[k] = k.startsWith('uSide') ? SIDE_U[k] : POOL_U[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;' + GRAIN_GLSL + (pool != null ? POOL_GLSL + SIDE_GLSL : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= max(0.0, 1.0 + ${(2 * amp).toFixed(3)} * walnut(${uv}))${pool != null ? ` * (1.0 - (1.0 - hsPool(vGW)) * ${(1 - pool).toFixed(3)}) * hsSide()` : ''};`);
  };
  m.customProgramCacheKey = () => `wood-${name}-${amp}-${pool}`;
  return m;
}
// the shadow-casting lights of the last keyboard built: their shadow maps (16 and 32 MB) are freed when the next one is
// built, as the stage replaces its keyboard without disposing it
let lastLights = [];
export function buildKeys(T, { canvasTex, dot, env }, piece, opts = {}) {
  // (the hands' colours: the paper's pair in "Sheet music + hands" (opts.handColors), else the chosen Colours, T.notes)
  const style = GLASS_STYLES[opts.style] || glassOf(...(opts.handColors || [T?.notes?.[0] || '#ffa42a', T?.notes?.[1 % (T?.notes?.length || 1)] || '#ff6a40']));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(style.wall[1]);
  scene.environment = env; scene.environmentIntensity = 0.35;

  // (the black keys' layout, opts.keyLayout: 'piano' by default)
  const keyLayout = KEY_LAYOUTS[opts.keyLayout] ? opts.keyLayout : KEY_LAYOUT_DEFAULT, LAY = layoutKeys(keyLayout);
  // ---- what the picture frames: the part of the keyboard the piece uses, at least three octaves
  let lo = 48, hi = 84;
  if (piece && piece.notes.length) { lo = Math.min(...piece.notes.map((n) => n.pitch)); hi = Math.max(...piece.notes.map((n) => n.pitch)); }
  lo = Math.max(A0, Math.floor(lo / 12) * 12); hi = Math.min(C8, Math.ceil((hi + 1) / 12) * 12);
  while (hi - lo < 36) { if (lo > A0 + 5) lo = Math.max(A0, lo - 12); if (hi - lo < 36) hi = Math.min(C8, hi + 12); }
  const x0 = KX[lo] - 0.5, x1 = KX[hi] + 0.5, width = x1 - x0, cx = (x0 + x1) / 2;

  // ---- the wall behind the falling notes (the dark lid of the piano), with a faint line at every C
  const cs = [];
  for (let p = 24; p <= C8; p += 12) if (p >= lo && p <= hi) cs.push(KX[p] - 0.5);
  const wallU = { uA: { value: new THREE.Color(style.wall[0]) }, uB: { value: new THREE.Color(style.wall[1]) }, uLine: { value: new THREE.Color(style.line) },
    uTime: { value: 0 }, uPedal: { value: 0 }, uEnergy: { value: 0 }, uBgK: { value: 1 }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uBase: { value: new THREE.Vector3(0, Y0, PLANE_Z) }, uC: { value: [...cs, ...Array(16).fill(0)].slice(0, 16) }, uNC: { value: Math.min(16, cs.length) }, uSideF: SIDE_U.uSideF, uSideG: SIDE_U.uSideG };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 200).translate(0, 100, 0), new THREE.ShaderMaterial({ uniforms: wallU,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: WALL_FRAG, depthWrite: true }));
  scene.add(wall);
  // In the "Sheet music + hands" picture the wall gives way to the paper itself: a backdrop in the paper's colour, with
  // its grain, fading out at the top where the sheet music above shows through.
  const combined = !!opts.combined;
  let backU = null, floorMat = null;
  if (combined) {
    wall.visible = false; scene.background = null;
    backU = { uTop: { value: new THREE.Color(opts.backdrop?.top || '#b9bfe0') }, uBot: { value: new THREE.Color(opts.backdrop?.bottom || '#9aa0c4') }, uFade: { value: 0.2 }, uGrain: { value: 0.035 } };
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: backU, depthTest: true, depthWrite: false, transparent: true,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
      fragmentShader: `uniform vec3 uTop, uBot; uniform float uFade, uGrain; varying vec2 vUv;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { vec3 c = mix(uBot, uTop, vUv.y); c *= 1.0 + uGrain * (h(floor(gl_FragCoord.xy)) - 0.5); gl_FragColor = vec4(c, smoothstep(1.0, 1.0 - uFade, vUv.y)); }` }));
    back.frustumCulled = false; back.renderOrder = -10; if (!opts.noBackdrop) scene.add(back); else backU = null;
    // the floor under the keyboard's front, round the hands' wrists: dark wood in the paper's own colour (opts.floor),
    // in deep shade (FLOOR), unlit (and something solid for the glass hands to show through)
    floorMat = woodGrain(new THREE.MeshBasicMaterial({ color: floorColor(opts.floor) }), 'floor', FLOOR.grain, 'vec2(vGW.x, vGW.z)', FLOOR.pool);
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(width + 60, 80).rotateX(-Math.PI / 2).translate(cx, -1.46, 6.9 + 40), floorMat));
  }

  // ---- light
  const ambient = new THREE.AmbientLight('#fff4ea', combined ? COMB_LIGHT.ambient : 0.1);
  scene.add(ambient);
  if (combined) scene.environmentIntensity = COMB_LIGHT.env;   // a dark room: the keys and hands come out of shadow
  const keyLight = new THREE.DirectionalLight(combined ? COMB_LIGHT.color : '#fff1e0', combined ? COMB_LIGHT.intensity : 1.4);
  if (combined) keyLight.position.set(cx + COMB_LIGHT.pos[0], COMB_LIGHT.pos[1], COMB_LIGHT.pos[2]); else keyLight.position.set(cx - 10, 26, 18);
  keyLight.target.position.set(cx, 0, 2);
  keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048); keyLight.shadow.bias = -0.0004; keyLight.shadow.normalBias = 0.015; keyLight.shadow.radius = 3;
  Object.assign(keyLight.shadow.camera, { left: -width / 2 - 4, right: width / 2 + 4, top: 14, bottom: -14, near: 1, far: 80 });
  scene.add(keyLight, keyLight.target);
  const flashes = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#ffb060', 0, 6, 1.8); scene.add(l); return l; });

  // ---- the keyboard: keys pivot at the back like real ones
  const lacquer = new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 });
  // (the rail in front of the keys: in "Sheet music + hands" dark walnut with its grain, SLIP)
  const slipMat = combined ? woodGrain(new THREE.MeshPhysicalMaterial({ color: SLIP.color, roughness: SLIP.roughness, clearcoat: 1, clearcoatRoughness: 0.06 }), 'slip', SLIP.grain, 'vec2(vGW.x, vGW.y + vGW.z)') : lacquer;
  const slip = new THREE.Mesh(new THREE.RoundedBoxGeometry(width + 60, 1.1, 0.9, 3, 0.2), slipMat); // the rail in front of the keys
  slip.position.set(cx, -0.85, 6.75); slip.receiveShadow = true; scene.add(slip);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(width + 60, 0.4, 7.4), new THREE.MeshStandardMaterial({ color: '#0b0908', roughness: 0.9 }));
  bed.position.set(cx, -1.25, 3.2); bed.receiveShadow = true; scene.add(bed);
  const seamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.seam).multiplyScalar(2.2), toneMapped: false });
  const seam = new THREE.Mesh(new THREE.BoxGeometry(width + 60, 0.05, 0.05), seamMat);
  seam.position.set(cx, Y0 - 0.02, PLANE_Z + 0.04); scene.add(seam); seam.layers.enable(REFL_LAYER);
  const back = new THREE.Mesh(new THREE.BoxGeometry(width + 60, 1.3, 0.3), lacquer); // the strip of case behind the keys
  back.position.set(cx, Y0 - 0.7, PLANE_Z - 0.22); scene.add(back);

  const whiteGeo = new THREE.RoundedBoxGeometry(0.94, 1, 6.2, 2, 0.06).translate(0, -0.5, 3.1);
  const blackGeo = new THREE.RoundedBoxGeometry(LAY.blackW, 0.72, 3.95, 2, 0.08).translate(0, -0.36, 1.975);
  const keys = [];
  // the reflections' texture and the mirrored camera (KEY_REFL), and the keys' shader hook: the glow from the back end
  // (KEY_LIT) and the reflection on the tops
  const reflRT = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true });
  const reflCam = new THREE.PerspectiveCamera(); reflCam.matrixAutoUpdate = false; reflCam.matrixWorldAutoUpdate = false; reflCam.layers.set(REFL_LAYER);
  const reflU = { tRefl: { value: reflRT.texture }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } };
  const mirrorY = new THREE.Matrix4().makeScale(1, -1, 1), reflSize = new THREE.Vector2(), reflClear = new THREE.Color();
  const keyHook = (black) => (sh) => {
    Object.assign(sh.uniforms, reflU, { uReflK: { value: KEY_REFL.k[black ? 0 : 1] }, uReflBias: { value: KEY_REFL.bias[black ? 0 : 1] }, uLitFall: { value: KEY_LIT.fall }, uLitEdge: { value: KEY_LIT.edge } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKR; varying float vKZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKR = (modelMatrix * vec4(transformed, 1.0)).xyz; vKZ = position.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKR; varying float vKZ; uniform sampler2D tRefl; uniform mat4 uReflMat; uniform float uReflOn, uReflK, uReflBias, uLitFall, uLitEdge;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(uLitEdge, 1.0, exp(-vKZ / uLitFall));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (uReflOn > 0.5) {
          vec3 nV = normalize(normal), upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float top = smoothstep(${KEY_REFL.up[0].toFixed(2)}, ${KEY_REFL.up[1].toFixed(2)}, dot(nV, upV));
          vec4 rc = uReflMat * vec4(vKR, 1.0); vec2 ruv = rc.xy / rc.w * 0.5 + 0.5;
          float inside = smoothstep(0.0, 0.03, ruv.x) * smoothstep(1.0, 0.97, ruv.x) * smoothstep(0.0, 0.03, ruv.y) * smoothstep(1.0, 0.97, ruv.y);
          float ct = clamp(dot(nV, normalize(vViewPosition)), 0.0, 1.0), fr = ${KEY_REFL.F0.toFixed(3)} + (1.0 - ${KEY_REFL.F0.toFixed(3)}) * pow(1.0 - ct, 5.0);
          reflectedLight.indirectSpecular += texture2D(tRefl, ruv, uReflBias).rgb * fr * uReflK * top * inside;
        }`);
  };
  // (black key shine, 30 Nov: the user found the black keys too dark, then preferred a shine to lines of light on
  // them: "add shiny effect those keys so they get shine when they see the light") the black keys are polished: a
  // smoother lacquer and a mirror-like clear coat, so they catch the lamp, the room and the lit keys' flashes in
  // bright glints along their tops and edges. BLACK_SHINE: their roughness, clear coat roughness, how strongly they
  // reflect the room (envMapIntensity) and their specular strength.
  const BLACK_SHINE = { rough: 0.12, coat: 0.03, env: 2.2, spec: 1.0 };
  for (let p = A0; p <= C8; p++) {
    const black = isBlack(p);
    const mat = new THREE.MeshPhysicalMaterial({ color: black ? '#070707' : '#f3efe8', roughness: black ? BLACK_SHINE.rough : 0.32, clearcoat: black ? 1 : 0.6, clearcoatRoughness: black ? BLACK_SHINE.coat : 0.12, emissive: '#000000' });
    if (black) { mat.envMapIntensity = BLACK_SHINE.env; mat.specularIntensity = BLACK_SHINE.spec; }
    mat.onBeforeCompile = keyHook(black); mat.customProgramCacheKey = () => `key-lit-refl-${black ? 1 : 0}`;
    const m = new THREE.Mesh(black ? blackGeo : whiteGeo, mat);
    m.position.set(KX[p], black ? 0.58 : 0, 0);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m); keys[p] = { mesh: m, black, base: mat.color.clone() };
  }

  // ---- the notes: one instanced quad per note, drawn as molten glass by the shader
  const list = piece ? [...piece.notes].filter((n) => n.pitch >= A0 && n.pitch <= C8).sort((a, b) => a.onset - b.onset) : [];
  const oneTrack = !piece || piece.tracks === 1;
  const handOf = (n) => (oneTrack ? (n.pitch < 60 ? 1 : 0) : (n.track === 0 ? 0 : 1)); // 0 = right hand, 1 = left hand
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.index = quad.index; geo.setAttribute('position', quad.getAttribute('position'));
  const N = Math.max(1, list.length);
  const att = (name, f) => { const a = new Float32Array(N); list.forEach((n, i) => { a[i] = f(n, i); }); geo.setAttribute(name, new THREE.InstancedBufferAttribute(a, 1)); };
  att('iX', (n) => KX[n.pitch]);
  att('iW', (n) => (isBlack(n.pitch) ? 0.6 : 0.88));
  att('iOn', (n) => n.onset); att('iDur', (n) => n.dur); att('iVel', (n) => n.vel ?? 0.7);
  att('iHand', handOf); att('iSeed', (n, i) => rnd(i, n.pitch)); att('iBlack', (n) => (isBlack(n.pitch) ? 1 : 0));
  geo.instanceCount = list.length;
  const C = (h) => new THREE.Color(h);
  const tiltUp = new THREE.Vector3(0, 1, 0), tiltN = new THREE.Vector3(0, 0, 1), base = new THREE.Vector3(0, Y0, PLANE_Z);
  const noteU = { uTime: { value: 0 }, uSpeed: { value: 8 }, uPad: { value: 0.35 }, uTop: { value: 30 }, uGain: { value: 1 }, uUp: { value: tiltUp }, uN: { value: tiltN }, uBase: { value: base },
    uR0: { value: C(style.right[0]) }, uR1: { value: C(style.right[1]) }, uR2: { value: C(style.right[2]) }, uR3: { value: C(style.right[3]) },
    uL0: { value: C(style.left[0]) }, uL1: { value: C(style.left[1]) }, uL2: { value: C(style.left[2]) }, uL3: { value: C(style.left[3]) }, uSideF: SIDE_U.uSideF, uSideG: SIDE_U.uSideG };
  const notes = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: noteU, vertexShader: NOTE_VERT, fragmentShader: NOTE_FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: true }));
  notes.layers.enable(REFL_LAYER);   // (seen in the keys' reflections)
  notes.frustumCulled = false; notes.renderOrder = 3; notes.visible = !combined || !!opts.bars;
  scene.add(notes);
  // ---- or the same notes as jellyfish (opts.noteLook 'jelly'; JELLY): the bell's width, kept clear of the notes struck
  // with it, and the plankton round them
  const notesOn = notes.visible;
  att('iJW', (n, i) => {
    let gap = Infinity;
    for (let j = i - 1; j >= 0 && list[j].onset > n.onset - JELLY.chord; j--) if (list[j].pitch !== n.pitch) gap = Math.min(gap, Math.abs(KX[list[j].pitch] - KX[n.pitch]));
    for (let j = i + 1; j < list.length && list[j].onset < n.onset + JELLY.chord; j++) if (list[j].pitch !== n.pitch) gap = Math.min(gap, Math.abs(KX[list[j].pitch] - KX[n.pitch]));
    const v = n.vel ?? 0.7, sh = Math.min(1, Math.max(0, (n.dur - 0.06) / 0.29));
    const w = JELLY.w[isBlack(n.pitch) ? 1 : 0] * (JELLY.vel[0] + (JELLY.vel[1] - JELLY.vel[0]) * v) * (JELLY.short[0] + (JELLY.short[1] - JELLY.short[0]) * sh * sh * (3 - 2 * sh));
    return Math.max(JELLY.min, Math.min(w, gap * JELLY.gap));
  });
  const handLin = (h) => { const c = new THREE.Color(h); return c.multiplyScalar(1 / Math.max(c.r, c.g, c.b, 1e-4)); };   // (at full strength)
  // (in "Sheet music + hands" the jellyfish have their own top, speed and fade, set by sheetJelly for the space between
  // the keys and the music; in "Keys + hands" they share the bars')
  const jellyU = { uTime: noteU.uTime, uSpeed: combined ? { value: 8 } : noteU.uSpeed, uTop: combined ? { value: 20 } : noteU.uTop, uTopB: { value: new THREE.Vector2(3.0, 0.5) }, uLead: { value: 1.5 }, uGain: combined ? { value: JELLY.sheet.gain } : noteU.uGain, uJS: { value: new THREE.Vector2(combined ? JELLY.sheet.scale : 1, combined ? JELLY.sheet.alpha : 0.42) }, uUp: noteU.uUp, uN: noteU.uN, uBase: noteU.uBase,
    uHandR: { value: handLin(opts.handColors?.[0] || style.right[2]) }, uHandL: { value: handLin(opts.handColors?.[1] || style.left[2]) },
    uWarm: { value: C(JELLY.warm) }, uDeep: { value: C(JELLY.deep) }, uSideF: SIDE_U.uSideF, uSideG: SIDE_U.uSideG };
  // (their path from the note to the key in "Sheet music + hands", falling: JELLY_VERT SHEET, set each frame by sheetJelly)
  const pathA = combined ? new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage) : null;
  if (pathA) geo.setAttribute('iPath', pathA);
  const premul = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const jelly = new THREE.Mesh(geo, new THREE.ShaderMaterial({ defines: {}, uniforms: jellyU, vertexShader: JELLY_VERT, fragmentShader: JELLY_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...premul }));
  jelly.frustumCulled = false; jelly.renderOrder = 3;
  // (in "Sheet music + hands" they are drawn in a pass of their own, over the whole picture: sheetJelly, stage.js)
  const jellyScene = combined ? new THREE.Scene() : null;
  (jellyScene || scene).add(jelly);
  const pg = new THREE.InstancedBufferGeometry(), pq = new THREE.PlaneGeometry(1, 1);
  pg.index = pq.index; pg.setAttribute('position', pq.getAttribute('position'));
  { const a = new Float32Array(JELLY.plankton * 4); for (let i = 0; i < JELLY.plankton; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = rnd(i + 0.5, k * 13.7 + 2.1); pg.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); }
  pg.instanceCount = JELLY.plankton;
  const plU = { uTime: noteU.uTime, uTop: jellyU.uTop, uGain: noteU.uGain, uUp: noteU.uUp, uN: noteU.uN, uBase: noteU.uBase, uHandR: jellyU.uHandR, uHandL: jellyU.uHandL,
    uX0: { value: x0 - 6 }, uXW: { value: width + 12 }, uB: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, uK: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uSideF: SIDE_U.uSideF, uSideG: SIDE_U.uSideG };
  const plankton = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: plU, vertexShader: PLANKTON_VERT, fragmentShader: PLANKTON_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...premul }));
  plankton.frustumCulled = false; plankton.renderOrder = 2;
  (jellyScene || scene).add(plankton);
  let noteLook = NOTE_LOOKS.includes(opts.noteLook) ? opts.noteLook : 'bars';
  const setDefine = (m, k, on) => { if (!!m.defines[k] !== on) { if (on) m.defines[k] = 1; else delete m.defines[k]; m.needsUpdate = true; } };
  const setNoteLook = (v) => {
    noteLook = NOTE_LOOKS.includes(v) ? v : 'bars';
    notes.visible = notesOn && noteLook === 'bars'; jelly.visible = plankton.visible = (notesOn || combined) && (noteLook === 'jelly' || noteLook === 'rise');
    setDefine(jelly.material, 'RISE', noteLook === 'rise');   // (the same shader, RISE defined)
    setDefine(jelly.material, 'SHEET', combined && noteLook === 'jelly');   // (falling from the notes on the page)
  };
  setNoteLook(noteLook);

  // ---- flares where the notes meet the keys, and embers
  const flareMat = new THREE.SpriteMaterial({ map: dot, color: '#ffb060', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flares = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(flareMat.clone()); s.visible = false; s.layers.enable(REFL_LAYER); s.renderOrder = 4; scene.add(s); return s; });
  const EMBERS = 1600;
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EMBERS * 3), 3));
  eg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EMBERS * 3), 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.16, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  embers.frustumCulled = false; embers.renderOrder = 5; scene.add(embers);

  // ---- the glass hands
  // (opts.handPosture: the hands' posture, hands.js HAND_POSTURES: 'auto' by default; on this layout's keys)
  const hands = opts.hands === false ? null : createHands(piece, handOf, { posture: opts.handPosture || 'auto', keyLayout });
  const handDraw = hands ? (skinnedHands(scene, { look: opts.handLook || 'skin', glow: '#ffa040', skin: combined ? undefined : KEYS_SKIN }) || handMeshes(scene, { look: opts.handLook || 'skin', glow: '#ffa040' })) : null;
  const pedal = piece ? [...(piece.pedal || [])].sort((a, b) => a.time - b.time) : [];
  const pedalAt = (t) => { let d = false; for (const p of pedal) { if (p.time > t) break; d = p.down; } return d; };
  const handCol = opts.handColors ? opts.handColors.map((c) => new THREE.Color(c)) : [C(style.right[2]), C(style.left[2])];
  // A pressing fingertip glows in its hand's own colour, as its key does, and in "Sheet music + hands" glass hands let a little less through (GLASS_COMB), so over the dark floor their
  // backs and wrists stay pale glass rather than dark. In the Keys picture, whose bloom would blow its white out,
  // porcelain is a little greyer (PORC_KEYS). Again after each change of look, which makes the materials anew.
  let handLook = opts.handLook || 'skin';
  // the light (opts.light: 'room', the default, or 'side', SIDE_LIGHT; opts.lightSide: 'left', the default, or 'right')
  const light = { side: opts.light === 'side', right: opts.lightSide === 'right' };
  const SIDE = combined ? SIDE_LIGHT.comb : SIDE_LIGHT.keys;
  const tuneHands = () => {
    if (!handDraw?.meshes) return;
    handDraw.meshes.forEach(({ mesh }, h) => {
      mesh.material.userData.hotCol?.value.copy(combined ? handCol[h] : lightOf(handCol[h]));   // (a pressing fingertip's glow, and its burst, in its hand's colour)
      if (combined) {
        if (handLook === 'glass') Object.assign(mesh.material, { transmission: GLASS_COMB, envMap: scene.environment, envMapIntensity: GLASS_ENV });
        else if (handLook === 'skin') Object.assign(mesh.material, { envMap: scene.environment, envMapIntensity: light.side ? SIDE.skinEnv : COMB_LIGHT.skinEnv });
      }
      else if (handLook === 'porcelain') mesh.material.color.set(PORC_KEYS);
      else if (handLook === 'glass') Object.assign(mesh.material, { transmission: GLASS_KEYS.T, envMap: scene.environment, envMapIntensity: GLASS_KEYS.env });
    });
  };
  tuneHands();

  // ---- the hands' own shadow and contact shading. A second light from the key light's direction makes a shadow map of
  // the hands alone (it adds no light), fitted round them every frame, so their shadows are crisp (0.2 mm texels instead of
  // 0.5) and start right at a touching fingertip (its bias is 0.07 mm instead of 0.7). The keys and the skin filter it with
  // a penumbra that is sharp at the touch and widens with distance (handmesh.js). The key light's wide map keeps the keys'
  // shadows on each other. Capsules round the finger bones darken the ambient light under the hands (the contact spot under
  // a pressing fingertip; black keys stop mirroring the room). Hands-only lights: the key light a little warmer and stronger
  // on skin, a rim from behind, and the light bounced up from the white keys.
  const FX = HANDMESH.HAND_FX && HANDMESH.handReceiver && handDraw?.meshes?.[0]?.bones ? HANDMESH.HAND_FX : null;
  let handSun = null;
  if (FX) {
    const U = FX.uniforms;
    handSun = new THREE.DirectionalLight(0xffffff, 0);
    handSun.castShadow = true; handSun.shadow.mapSize.set(4096, 2048);
    handSun.shadow.bias = -0.0002; handSun.shadow.normalBias = 0.006;
    handSun.shadow.intensity = opts.handLook === 'glass' ? 0.35 : 1;
    handSun.shadow.camera.layers.set(1);
    scene.add(handSun, handSun.target);          // after keyLight: shadow map 1
    keyLight.shadow.camera.layers.set(2);        // the wide map: the keys only
    keyLight.shadow.radius = 2;
    // a tighter depth range: its bias is 0.4 mm, not 0.7 (the low light of "Sheet music + hands" looks along the keyboard,
    // which then reaches further through the map's depth and up its height)
    Object.assign(keyLight.shadow.camera, combined ? { near: 2, far: 64, top: 22, bottom: -22 } : { near: 10, far: 50 });
    keys.forEach((k) => { if (k) { k.mesh.layers.enable(2); HANDMESH.handReceiver(k.mesh.material); } });
    [lacquer, slipMat, bed.material].forEach(HANDMESH.handReceiver);
    handDraw.meshes.forEach(({ mesh }) => mesh.layers.enable(1));
    U.uKeyTint.value.setRGB(...(combined ? COMB_LIGHT.tint : [1.1, 1.08, 1.06]));   // the key light on skin (Keys picture: a little warmer)
    U.uRimCol.value.setRGB(...(combined ? COMB_LIGHT.rim : [0.8, 0.72, 0.62]));
    U.uBounce.value.setRGB(...(combined ? COMB_LIGHT.bounce : [0.3, 0.28, 0.26]));
    if (U.uKeyTheta) U.uKeyTheta.value = combined ? COMB_LIGHT.theta : 0.07;
    U.uShoulder.value = combined ? 1 : 0;        // (the Keys picture has its own tone mapping)
    U.uArmFade.value = combined ? 0 : 1;         // (in the Keys picture the short forearm fades into the dark)
    const P = new THREE.Vector3(), Ld = new THREE.Vector3(), Ax = new THREE.Vector3(), Ay = new THREE.Vector3();
    scene.onBeforeRender = () => {
      if (!FX.capsules(handDraw)) return;
      // the light's frame; the frustum fitted round all the bones (with room for their shadows), its size in steps and its
      // centre on whole texels, so the shadows' edges do not crawl as the hands move
      Ld.subVectors(keyLight.target.position, keyLight.position).normalize();
      Ax.set(0, 1, 0).cross(Ld).normalize(); Ay.crossVectors(Ld, Ax);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, d0 = 1e9, d1 = -1e9;
      for (const { mesh, bones } of handDraw.meshes) {
        if (!mesh.visible) continue;
        for (const b of bones) {
          P.setFromMatrixPosition(b.matrixWorld);
          const x = P.dot(Ax), y = P.dot(Ay), d = P.dot(Ld);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); d0 = Math.min(d0, d); d1 = Math.max(d1, d);
        }
      }
      if (x0 > x1) return;
      const W = 4 * Math.ceil(Math.max(32, x1 - x0 + 8, 2 * (y1 - y0 + 8)) / 4), texel = W / 4096;
      const cx = Math.round((x0 + x1) / 2 / texel) * texel, cy = Math.round((y0 + y1) / 2 / texel) * texel;
      const dn = Math.floor((d0 - 2) / 2) * 2, df = Math.ceil((d1 + 5) / 2) * 2;
      handSun.position.copy(Ax).multiplyScalar(cx).addScaledVector(Ay, cy).addScaledVector(Ld, dn - 10);
      handSun.target.position.copy(handSun.position).add(Ld);
      Object.assign(handSun.shadow.camera, { left: -W / 2, right: W / 2, top: W / 4, bottom: -W / 4, near: 10, far: 10 + df - dn });
      handSun.shadow.camera.updateProjectionMatrix(); handSun.updateMatrixWorld(); handSun.target.updateMatrixWorld();
      U.uHandW.value = W; U.uHandDepth.value = df - dn;
    };
  }
  // ---- Room light or Side light (SIDE_LIGHT), changed without rebuilding: Room light puts back exactly what was set up
  // above (room); Side light moves the key light round to one side, low, and takes away the fill
  const room = { color: keyLight.color.clone(), intensity: keyLight.intensity, pos: keyLight.position.clone(), cam: { ...keyLight.shadow.camera }, ambient: ambient.intensity, env: scene.environmentIntensity,
    U: FX ? Object.fromEntries(['uKeyTint', 'uRimCol', 'uBounce'].map((k) => [k, FX.uniforms[k].value.clone()]).concat([['uKeyTheta', FX.uniforms.uKeyTheta?.value], ['uRimDirW', RIM_DIR]])) : null };
  const camKeys = ['left', 'right', 'top', 'bottom', 'near', 'far'], tmpCam = new THREE.OrthographicCamera(), corner = new THREE.Vector3();
  function applyLight() {
    const U = FX ? FX.uniforms : null, sx = light.right ? -1 : 1;
    if (!light.side) {
      keyLight.color.copy(room.color); keyLight.intensity = room.intensity; keyLight.position.copy(room.pos);
      for (const k of camKeys) keyLight.shadow.camera[k] = room.cam[k];
      ambient.intensity = room.ambient; scene.environmentIntensity = room.env;
      if (U) { for (const k of ['uKeyTint', 'uRimCol', 'uBounce', 'uRimDirW']) U[k].value.copy(room.U[k]); if (U.uKeyTheta) U.uKeyTheta.value = room.U.uKeyTheta; }
      if (HANDMESH.HAND_FX?.uniforms?.uCavity) HANDMESH.HAND_FX.uniforms.uCavity.value = globalThis.__cavity ?? 0;   // (__cavity: another strength, for testing)
    } else {
      const L = new THREE.Vector3(SIDE.dir[0] * sx, SIDE.dir[1], SIDE.dir[2]).normalize();
      keyLight.color.set(SIDE.color); keyLight.intensity = SIDE.intensity;
      keyLight.position.copy(keyLight.target.position).addScaledVector(L, 60);
      // its shadow camera fitted round the whole keyboard as the light now sees it (it looks along the keys)
      tmpCam.position.copy(keyLight.position); tmpCam.lookAt(keyLight.target.position); tmpCam.updateMatrixWorld();
      const inv = tmpCam.matrixWorldInverse, b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (const x of [KX[A0] - 1.5, KX[C8] + 1.5]) for (const y of [-1.6, 1.6]) for (const z of [-1, 8.5]) {
        corner.set(x, y, z).applyMatrix4(inv);
        b[0] = Math.min(b[0], corner.x); b[1] = Math.max(b[1], corner.x); b[2] = Math.min(b[2], corner.y); b[3] = Math.max(b[3], corner.y); b[4] = Math.min(b[4], -corner.z); b[5] = Math.max(b[5], -corner.z);
      }
      Object.assign(keyLight.shadow.camera, { left: b[0] - 1, right: b[1] + 1, bottom: b[2] - 1, top: b[3] + 1, near: Math.max(0.5, b[4] - 2), far: b[5] + 2 });
      ambient.intensity = SIDE.ambient; scene.environmentIntensity = SIDE.env;
      if (U) {
        U.uKeyTint.value.setRGB(...SIDE.tint); U.uRimCol.value.setRGB(...SIDE.rim); U.uBounce.value.setRGB(...SIDE.bounce);
        U.uRimDirW.value.set(SIDE.rimDir[0] * sx, SIDE.rimDir[1], SIDE.rimDir[2]).normalize();
        if (U.uKeyTheta) U.uKeyTheta.value = SIDE.theta;
      }
      if (HANDMESH.HAND_FX?.uniforms?.uCavity) HANDMESH.HAND_FX.uniforms.uCavity.value = globalThis.__cavity ?? SIDE.cavity;
    }
    keyLight.shadow.camera.updateProjectionMatrix();
    tuneHands();
  }
  // (the hands' material and the shared uniforms are set for this keyboard's light, also when it is Room light: an
  // earlier keyboard may have left Side light in them)
  applyLight();
  // the glowing seam along the back of the keys (the line the notes come down to): gone in Side light, and in Room light
  // when the "Line above the keys" is switched off (on by default)
  let lineOn = opts.keyLine !== false;
  const showSeam = () => { seam.visible = lineOn && !light.side; };
  showSeam();
  const setLight = (mode, side) => { light.side = mode === 'side'; light.right = side === 'right'; applyLight(); showSeam(); };
  const setKeyLine = (on) => { lineOn = on !== false; showSeam(); };
  let litNow = [];
  // how brightly a played key glows in its hand's colour, for its heat [black, white]: in "Sheet music + hands", where
  // the keys round it lie in the pool's shade, the white keys more, so a played key reads as lit, not merely tinted
  const GLOW = combined ? KEY_GLOW.comb : KEY_GLOW.keys;

  lastLights.forEach((l) => l.dispose()); lastLights = [keyLight, handSun].filter(Boolean);

  // ---- the camera: a little above and in front of the keys, looking down at them and up the wall of falling notes.
  // "Keys + hands": KEYS_CAM. "Sheet music + hands": COMB_CAM, per picture shape. In every picture the bottom edge
  // passes through the wrist line WRIST, so below the keys the hands show down to the wrist and the forearms run on out
  // of the picture (their ends never show).
  const view = { ...(combined ? COMB_CAM.wide : KEYS_CAM) };
  // In the tall combined picture the camera follows the music along the keyboard, framing about three octaves around
  // where the hands are playing (a smooth weighted average of the notes near time t, so it never jumps).
  function follow(t) {
    let sw = 0, sx = 0, sxx = 0;
    for (let i = Math.max(0, first - 400); i < list.length; i++) {
      const n = list[i]; if (n.onset < t - 3) continue; if (n.onset > t + 3) break;
      const w = Math.exp(-(((n.onset - t) / 1.4) ** 2)), x = KX[n.pitch];
      sw += w; sx += w * x; sxx += w * x * x;
    }
    if (sw < 1e-4) return { c: cx, w: Math.min(width, 26) };
    const m = sx / sw, sd = Math.sqrt(Math.max(0, sxx / sw - m * m));
    return { c: m, w: Math.max(15, Math.min(width, 28, 2.6 * sd + 9)) };
  }
  // In the tall "Sheet music + hands" picture the whole keyboard would be a thin strip, so the camera comes closer and
  // glides along the keys with the hands: it frames the keys they are playing (each note from `after` s before it is
  // struck to `before` s after, or as long as its key is held), `margin` white keys to spare on each side, at least
  // `min` white keys across (`piece`: with "The piece's keys (closer)") and at most `max`. Worked out once on a `dt`
  // grid from the notes (each hand is taken to reach at least `hand` white keys either side of the middle of its keys, as
  // a hand played by its thumb or little finger does), held `hold` s either side (so the camera is there before a leap and stays for the last notes;
  // the width, which changes rarely, longer), then smoothed by Gaussians of `sigma` s (place, width): a pure function of
  // t, never a jump. The picture's bottom edge passes through the wrist line (WRIST); the width is measured along the
  // front edge of the keys (z = front).
  const FOLLOW = { dt: 0.1, after: 0.8, before: 0.6, hand: 4, margin: 1, min: 26, max: 40, piece: [22, 34], hold: [0.5, 2.5], sigma: [0.55, 1.4], front: 6.2 };
  let fol = null;
  function followAt(t) {
    const [mn, mx] = opts.keyRange === 'piece' ? FOLLOW.piece : [FOLLOW.min, FOLLOW.max], kx0 = KX[A0] - 0.5, kx1 = KX[C8] + 0.5;
    if (!fol) {
      const dt = FOLLOW.dt, t0 = (list.length ? list[0].onset : 0) - 4, t1 = (list.length ? Math.max(...list.map((n) => n.onset + n.dur)) : 0) + 4;
      const N = Math.max(2, Math.ceil((t1 - t0) / dt) + 1), lo = new Float64Array(N).fill(Infinity), hi = new Float64Array(N).fill(-Infinity);
      for (const hand of [0, 1]) { // the keys each hand has in play at each moment
        const hl = new Float64Array(N).fill(Infinity), hh = new Float64Array(N).fill(-Infinity);
        for (const n of list) {
          if (handOf(n) !== hand) continue;
          const pl = hands ? hands.played.get(n) : { on: n.onset, off: n.onset + n.dur };
          if (!pl) continue;
          const a = Math.max(0, Math.ceil((pl.on - FOLLOW.after - t0) / dt)), b = Math.min(N - 1, Math.floor((Math.max(pl.on + FOLLOW.before, pl.off) - t0) / dt)), x = KX[n.pitch];
          for (let i = a; i <= b; i++) { if (x < hl[i]) hl[i] = x; if (x > hh[i]) hh[i] = x; }
        }
        // (a hand with nothing to play waits where it played last or will play next, whichever is nearer in time)
        const last = new Int32Array(N).fill(-1), next = new Int32Array(N).fill(-1);
        for (let i = 0, k = -1; i < N; i++) { if (hh[i] >= hl[i]) k = i; last[i] = k; }
        for (let i = N - 1, k = -1; i >= 0; i--) { if (hh[i] >= hl[i]) k = i; next[i] = k; }
        for (let i = 0; i < N; i++) { // (the hand itself: its keys, and at least `hand` white keys either side of their middle)
          const k = last[i] < 0 ? next[i] : next[i] < 0 ? last[i] : i - last[i] <= next[i] - i ? last[i] : next[i];
          if (k >= 0) { const mid = (hl[k] + hh[k]) / 2; lo[i] = Math.min(lo[i], hl[k], mid - FOLLOW.hand); hi[i] = Math.max(hi[i], hh[k], mid + FOLLOW.hand); }
        }
      }
      for (let i = 0; i < N; i++) if (!(hi[i] >= lo[i])) lo[i] = hi[i] = KX[60]; // (no notes at all: middle C)
      const held = (src, r, f) => Float64Array.from(src, (_, i) => { let v = src[i]; for (let j = Math.max(0, i - r); j <= Math.min(N - 1, i + r); j++) v = f(v, src[j]); return v; });
      const smooth = (src, sigma) => {
        const g = Math.round((3 * sigma) / dt), w = Array.from({ length: 2 * g + 1 }, (_, j) => Math.exp(-0.5 * (((j - g) * dt) / sigma) ** 2));
        return Float64Array.from(src, (_, i) => { let s = 0, ws = 0; for (let j = -g; j <= g; j++) { const q = Math.min(N - 1, Math.max(0, i + j)); s += src[q] * w[j + g]; ws += w[j + g]; } return s / ws; });
      };
      const rP = Math.round(FOLLOW.hold[0] / dt), L = held(lo, rP, Math.min), H = held(hi, rP, Math.max), m = FOLLOW.margin + 0.5;
      const w = Float64Array.from(smooth(held(Float64Array.from(L, (l, i) => H[i] - l + 2 * m), Math.round(FOLLOW.hold[1] / dt), Math.max), FOLLOW.sigma[1]), (v) => Math.min(mx, Math.max(mn, v)));
      // the place: the middle of the keys in play, smoothed; then kept where those keys (with the margin) fit, when they
      // can, and smoothed a little again
      const c = smooth(Float64Array.from(L, (l, i) => (l + H[i]) / 2), FOLLOW.sigma[0]);
      for (let i = 0; i < N; i++) { const a = H[i] + m - w[i] / 2, b = L[i] - m + w[i] / 2; if (a <= b) c[i] = Math.min(b, Math.max(a, c[i])); }
      fol = { t0, N, c: smooth(c, 0.25), w };
    }
    const u = Math.min(fol.N - 1, Math.max(0, (t - fol.t0) / FOLLOW.dt)), i = Math.min(fol.N - 2, Math.floor(u)), f = u - i;
    const w = fol.w[i] + (fol.w[i + 1] - fol.w[i]) * f, c = fol.c[i] + (fol.c[i + 1] - fol.c[i]) * f;
    return { c: Math.min(kx1 - w / 2, Math.max(kx0 + w / 2, c)), w };
  }
  // the pool of light round the hands (POOL): the stretch of keys each hand's pool covers at time t ([right from, to,
  // left from, to], world x). Each hand's middle-finger knuckle (hands.pose, a pure function of t) is sampled on a dt
  // grid, filled in as it is needed (a few samples after a seek, then one every dt); the stretch runs from the least to
  // the most of it within `reach` s either side, each end smoothed by a Gaussian of `sigma` s.
  let poolG = null;
  function poolAt(t) {
    if (!hands) { const a = KX[A0] - 1, b = KX[C8] + 1; return [a, b, a, b]; }   // (no hands: the whole keyboard lit)
    if (!poolG) {
      const dt = POOL.dt, t0 = (list.length ? list[0].onset : 0) - 4, t1 = (list.length ? list[list.length - 1].onset + list[list.length - 1].dur : 0) + 4;
      const N = Math.max(2, Math.ceil((t1 - t0) / dt) + 1), g = Math.round((3 * POOL.sigma) / dt), r = Math.round(POOL.reach / dt);
      poolG = { t0, N, g, r, w: Array.from({ length: 2 * g + 1 }, (_, j) => Math.exp(-0.5 * (((j - g) * dt) / POOL.sigma) ** 2)), x: [new Float64Array(N).fill(NaN), new Float64Array(N).fill(NaN)] };
    }
    const G = poolG, X = G.x, clampI = (i) => Math.min(G.N - 1, Math.max(0, i));
    const raw = (i) => { if (Number.isNaN(X[0][i])) { const ps = hands.pose(G.t0 + i * POOL.dt); X[0][i] = ps[0].joints[2][0].x; X[1][i] = ps[1].joints[2][0].x; } };
    const span = (i) => { // [right lo, hi, left lo, hi] within reach of grid point i
      const o = [Infinity, -Infinity, Infinity, -Infinity];
      for (let j = i - G.r; j <= i + G.r; j++) { const q = clampI(j); raw(q); for (const h of [0, 1]) { o[2 * h] = Math.min(o[2 * h], X[h][q]); o[2 * h + 1] = Math.max(o[2 * h + 1], X[h][q]); } }
      return o;
    };
    const at = (i) => { const s = [0, 0, 0, 0]; let ws = 0; for (let j = -G.g; j <= G.g; j++) { const o = span(clampI(i + j)), w = G.w[j + G.g]; for (let k = 0; k < 4; k++) s[k] += o[k] * w; ws += w; } return s.map((v) => v / ws); };
    const u = Math.min(G.N - 1, Math.max(0, (t - G.t0) / POOL.dt)), i = Math.min(G.N - 2, Math.floor(u)), f = u - i, A = at(i), B = at(i + 1);
    return A.map((a, k) => a + (B[k] - a) * f);
  }
  const poolK = combined ? POOL.comb : POOL.keys;
  POOL_U.uPoolK.value.set(poolK.w, poolK.floor, poolK.peak, poolK.room); POOL_U.uPoolZ.value.set(poolK.back, 4);

  let camT = 0; const camDbg = {};
  let wristZ = PIANO_POS[opts.pianoPos] || PIANO_POS.lower;   // where the bottom edge crosses the hands (Piano position)
  // The camera s back along the picture's bottom ray from the wrist line (WRIST), at x, s chosen so that the keys'
  // front edge (z = FOLLOW.front, on the floor) is `across` white keys wide in the picture.
  function fromWrist(camera, x, across, e, vf, hf) {
    const be = e + vf, s = (across / (2 * Math.tan(hf)) - WRIST.y * Math.sin(e) - (wristZ - FOLLOW.front) * Math.cos(e)) / Math.cos(vf);
    camera.position.set(x, WRIST.y + s * Math.sin(be), wristZ + s * Math.cos(be));
    camera.lookAt(x, camera.position.y - Math.sin(e), camera.position.z - Math.cos(e));
    return s;
  }
  let lens = null, sideCam = false; // (the "Keys + hands" lens, o.lens: its height in degrees; null: KEYS_CAM.fov; o.sideCam: SIDE_CAM)
  function placeCamera(camera) {
    if (combined) Object.assign(view, camera.aspect < 1.5 ? COMB_CAM.tall : COMB_CAM.wide);
    else view.fov = sideCam ? SIDE_CAM.fov : lens || KEYS_CAM.fov;
    if (camera.fov !== view.fov) { camera.fov = view.fov; camera.updateProjectionMatrix(); }
    const vf = (camera.fov / 2) * Math.PI / 180, hf = Math.atan(Math.tan(vf) * camera.aspect);
    const e = view.elev * Math.PI / 180;
    let fx = cx, fw = width;
    if (!combined && sideCam) {
      // the side view: from the treble end, the hands' keys (FOLLOW, smooth) in the middle, further off as they spread
      const F = followAt(camT), C = SIDE_CAM, tl = camera.aspect < 1, d = C.dist[tl ? 1 : 0] * Math.pow(F.w / C.w0, C.pow), D = tl ? C.dir.tall : C.dir.wide, n = Math.hypot(...D);
      const A = camera.aspect < 1 ? C.at.tall : C.at.wide, at = new THREE.Vector3(F.c - A[0], A[1], A[2]);
      camera.position.set(at.x + D[0] / n * d, at.y + D[1] / n * d, at.z + D[2] / n * d);
      camera.lookAt(at);
      camDbg.fx = F.c; camDbg.fw = F.w; camDbg.aspect = camera.aspect; camDbg.dist = d;
    } else if (combined && !globalThis.__keysZoom && camera.aspect < 1.5) {
      // the tall picture: closer, following the hands (see FOLLOW), the keys' front edge F.w white keys across
      const F = followAt(camT);
      camDbg.dist = fromWrist(camera, F.c, F.w, e, vf, hf);
      camDbg.fx = F.c; camDbg.fw = F.w; camDbg.aspect = camera.aspect;
    } else if (combined && !globalThis.__keysZoom) {
      // The wide "Sheet music + hands" picture: the camera stays still, looking down on the whole keyboard through a
      // long lens (little perspective); its 88 keys fill COMB_CAM.wide.fill of the picture's width, a little smaller
      // than the whole width, so the hands fit down to the wrist under them.
      let kx0 = KX[21] - 0.5, kx1 = KX[108] + 0.5;
      if (opts.keyRange === 'piece') { // just the keys the piece uses (and a little more, at least three octaves), closer
        const pad = Math.max(1.5, (22 - width) / 2); kx0 = Math.max(kx0, x0 - pad); kx1 = Math.min(kx1, x1 + pad);
      }
      camDbg.dist = fromWrist(camera, (kx0 + kx1) / 2, (kx1 - kx0) / view.fill, e, vf, hf);
      camDbg.fx = (kx0 + kx1) / 2; camDbg.fw = kx1 - kx0; camDbg.aspect = camera.aspect;
    } else {
    if (combined && globalThis.__keysZoom) { fw = globalThis.__keysZoom; fx = globalThis.__keysX != null ? globalThis.__keysX : follow(camT).c; } // (a close look, for testing)
    if (!combined) fw = Math.max(fw, camera.aspect < 1 ? view.minW[1] : view.minW[0]);
    const dist = (fw / 2) / Math.tan(hf) * 0.98 + 4.0;
    camDbg.fx = fx; camDbg.fw = fw; camDbg.aspect = camera.aspect; camDbg.dist = dist;
    let zT = 4.2;
    if (combined) { const zb = 12.4; zT = zb - dist * Math.cos(e) + (dist * Math.sin(e)) / Math.tan(e + vf); }
    const target = combined ? new THREE.Vector3(fx, 0, zT) : new THREE.Vector3(cx, Y0 + (camera.aspect < 1 ? view.up[1] : view.up[0]), 0);
    if (!combined) { // "Keys + hands": the target slid along z (keeping its height) until the bottom ray meets the wrist line
      const be = e + vf, lam = (target.y + Math.sin(e) * dist - WRIST.y) / Math.sin(be);
      target.z = wristZ + lam * Math.cos(be) - dist * Math.cos(e);
    }
    camera.position.set(target.x, target.y + Math.sin(e) * dist, target.z + Math.cos(e) * dist);
    camera.lookAt(target);
    }
    // (a camera of one's own, for testing only: globalThis.__keysCamAt = { pos: [x, y, z], at: [x, y, z] }, e.g. a low side look at the hands)
    if (globalThis.__keysCamAt) { const C = globalThis.__keysCamAt; camera.position.set(...C.pos); camera.lookAt(...C.at); }
    camera.updateMatrixWorld();
    // The notes fall in a plane leaning back so that it faces the camera: they run straight down the picture.
    const a = view.tilt * Math.PI / 180;
    tiltUp.set(0, Math.cos(a), -Math.sin(a)); tiltN.set(0, Math.sin(a), Math.cos(a));
    wallU.uUp.value.copy(tiltUp);
    wall.position.copy(base).addScaledVector(tiltUp, -1.2).addScaledVector(tiltN, -0.9); wall.position.x = camera.position.x;
    wall.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tiltN);
    // how far up the plane the top of the picture reaches: the notes start there
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, 1), camera);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(tiltN, base), hit = new THREE.Vector3();
    const top = ray.ray.intersectPlane(pl, hit) ? hit.clone().sub(base).dot(tiltUp) : 30;
    noteU.uTop.value = top; noteU.uSpeed.value = top / LEAD;
  }

  let first = 0; // index of the first note that may still matter (sorted by onset)
  // o.flash, o.powder: how strong the flash and the powder (here the embers) at a struck key are, as multiples of their
  // usual strength (stage.js, from the Look tab's sliders; 1 by default; 0 none). o.side: Side light's fade into the
  // dark, drawn here on the lamp's light only ({ right, gamma, dark, from: [a, b], w, h }: stage.js SIDE_FADE; none in
  // Room light; in "Sheet music + hands" too since 29 Nov, as on its paper, paper.js SIDE_GLSL)
  const pick = (v) => (combined ? v[0] : v[1]), BG = pick([BURST.glow.comb, BURST.glow.keys]), BT = pick([BURST.tint.comb, BURST.tint.keys]);
  const litCol = combined ? handCol : handCol.map(lightOf);   // (the light each hand's keys give: lightOf)
  const tintCol = handCol.map((c) => c.clone().multiplyScalar(1 / Math.max(c.r, c.g, c.b, 1e-4)));   // (each hand's colour at full strength)
  const whiteHot = [C(style.right[3]), C(style.left[3])];
  let litPress = [];   // (the lit keys of the last render, for sheetJelly)
  // the plankton's light: the 24 jellyfish nearest the keys (their bells) and the five brightest keys' bursts (lit); top,
  // speed: the jellyfish's top and speed on their plane; heads: in "Sheet music + hands", falling, the bells as they
  // swim from their notes ([x, height, strength, hand], sheetJelly)
  function planktonLights(t, top, speed, lit, heads = null) {
    const B = plU.uB.value, K = plU.uK.value;
    let b = 0;
    if (noteLook === 'rise') {
      // the youngest jellyfish (the nearest the keys): back from the last note struck
      let lo = 0, hi = list.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].onset <= t) lo = m + 1; else hi = m; }
      for (let i = lo - 1; i >= 0 && b < B.length; i--) {
        const n = list[i], age = t - n.onset;
        if (age > (top + 3) / (speed * JELLY.rise) + 1) break;
        const ap = speed * swimJS(age, rnd(i, n.pitch));   // (the note's seed, as iSeed)
        if (ap > top) continue;
        B[b++].set(KX[n.pitch], ap + 0.3, (0.35 + 0.35 * (n.vel ?? 0.7)) * (1 + 2 * Math.exp(-age / 0.09)) * Math.min(1, (top - ap) / 2.5), handOf(n));
      }
    } else if (heads) {
      for (const [x, y, w, hand] of heads) { if (b >= B.length) break; B[b++].set(x, y + 0.3, w, hand); }
    } else
    for (let i = first; i < list.length && b < B.length; i++) {
      const n = list[i], yb = (n.onset - t) * speed;
      if (yb > top) break;
      const age = t - n.onset; if (age > 0.25) continue;
      B[b++].set(KX[n.pitch], Math.max(yb, 0) + 0.3, (0.35 + 0.35 * (n.vel ?? 0.7)) * (age > 0 ? 1 + 2 * Math.exp(-age / 0.08) : 1) * Math.min(1, (top - yb) / 2.5), handOf(n));
    }
    for (; b < B.length; b++) B[b].set(0, 0, 0, 0);
    K.forEach((v, j) => { const h = lit[j]; if (h) v.set(KX[h[0]], 0.3, 0.8 * h[1].burst + 0.15 * h[1].hold, h[1].hand); else v.set(0, 0, 0, 0); });
  }
  function render(t, camera, o = {}) {
    camT = t; lens = o.lens > 0 ? o.lens : null; sideCam = !!o.sideCam;
    if (o.bgK != null && o.bgK !== bgK) setBackground(o.bgK);
    placeCamera(camera);
    const FM = Math.max(0, o.flash ?? 1), PM = Math.max(0, o.powder ?? 1);
    const sd = o.side;
    SIDE_U.uSideF.value.set(sd ? 1 : 0, sd?.right ? 1 : 0, sd?.gamma ?? 1, sd?.dark ?? 1);
    if (sd) SIDE_U.uSideG.value.set(sd.from[0], sd.from[1], sd.w || 1, sd.h || 1);
    if (FX) { FX.uniforms.uTipK.value = BURST.tip * (combined ? 0.6 : 1); FX.uniforms.uFlashSkin.value = combined ? 0.45 : 0.8; }
    POOL_U.uPool.value.fromArray(poolAt(t));
    noteU.uTime.value = t; wallU.uTime.value = t;
    const speed = noteU.uSpeed.value;
    while (first > 0 && list[first - 1].onset + list[first - 1].dur > t - 3) first--;
    while (first < list.length && list[first].onset + Math.max(list[first].dur, 0.1) < t - 3) first++;
    // how hot each key is, from its notes (heat, flares, embers and energy start with the sound, at the onset: a steady
    // glow while the key is held (hold), and the burst as it is struck (burst: BURST, FM times its usual strength,
    // stronger for a louder note); heat is the two together); how far
    // down it is comes from the fingers (hands.keyDepth: the key starts down when the fingertip meets it, before the sound,
    // and reaches the bottom at the onset). fb: the depth of keys no finger plays, by the notes' timing ("Keys + hands"
    // only; in "Sheet music + hands" those keys stay up)
    const press = new Map(), fb = new Map(); let energy = 0;
    const active = [];
    for (let i = first; i < list.length; i++) {
      const n = list[i];
      if (n.onset > t + 0.25) break;
      const pl = hands ? hands.played.get(n) : null;
      if (hands && combined && !pl) continue;              // no finger on it: the key stays up
      const off = pl ? pl.off : n.onset + n.dur, age = t - n.onset;
      if (age < 0) continue;
      const down = t < off ? 1 : Math.max(0, 1 - (t - off) / 0.09);
      if (!pl) fb.set(n.pitch, Math.max(fb.get(n.pitch) || 0, down));
      const vel = n.vel ?? 0.7;
      const hold = (t < off ? 0.35 : Math.max(0, 0.35 * (1 - (t - off) / 0.6))) * (0.6 + 0.6 * vel);
      const burst = FM * burstAt(age) * (BURST.vel[0] + BURST.vel[1] * vel);
      if (down > 0 || hold > 0 || burst > 0.001) {
        const cur = press.get(n.pitch) || { down: 0, heat: 0, hold: 0, burst: 0, hand: handOf(n), vel };
        cur.down = Math.max(cur.down, down); cur.hold = Math.max(cur.hold, hold); cur.burst = Math.max(cur.burst, burst); cur.heat = cur.hold + cur.burst;
        press.set(n.pitch, cur);
      }
      if (age < 1.8) active.push({ n, i, age });
      if (t < off) energy += 0.25 + 0.5 * (n.vel ?? 0.7);
    }
    energy = Math.min(1.5, energy / 6);
    for (let p = A0; p <= C8; p++) {
      const k = keys[p], s = press.get(p), m = k.mesh;
      const dn = hands ? Math.max(hands.keyDepth(p, t), fb.get(p) || 0) : fb.get(p) || 0;
      m.rotation.x = dn * (k.black ? KEY_TILT.black : KEY_TILT.white);
      // the key's face lit in its hand's colour: glowing (emissive) and, on a white key, its own colour turned to the hand's
      const g = k.black ? 0 : 1;
      if (s && s.heat > 0.001) {
        m.material.emissive.copy(litCol[s.hand]).multiplyScalar(s.hold * GLOW[g] + s.burst * BG[g]);
        m.material.color.copy(k.base).lerp(tintCol[s.hand], Math.min(BURST.tintMax, BT[g] * (s.burst + 0.5 * s.hold)));
      } else { m.material.emissive.setRGB(0, 0, 0); m.material.color.copy(k.base); }
    }
    // flares and the light they throw
    let fi = 0;
    const lit = [...press.entries()].filter(([, s]) => s.down > 0).sort((a, b) => b[1].heat - a[1].heat);
    for (const [p, s] of lit) {
      if (fi >= flares.length) break;
      const f = flares[fi++]; f.visible = true;
      const fh = Math.min(1.6, s.heat), sz = FLARE.size[0] + FLARE.size[1] * fh;   // (capped: the burst shows on the keys, not as a bigger flare)
      f.position.set(KX[p], base.y + 0.1 * tiltUp.y + 0.45 * tiltN.y, base.z + 0.1 * tiltUp.z + 0.45 * tiltN.z); f.scale.set(sz * 1.5, sz, 1);
      f.material.color.copy(handCol[s.hand]).lerp(whiteHot[s.hand], 0.15).multiplyScalar((0.3 + 0.75 * fh) * FLARE.k);
    }
    for (; fi < flares.length; fi++) flares[fi].visible = false;
    // (the brightest lit keys, for what reflects them: stage.js, float.js)
    litNow = lit.slice(0, 5).map(([p, s]) => ({ pitch: p, heat: s.heat, color: handCol[s.hand] }));
    // the plankton's light (in "Sheet music + hands": sheetJelly, after this, for the same t)
    if (plankton.visible && !combined) planktonLights(t, noteU.uTop.value, speed, lit);
    litPress = lit;
    // the light a lit key throws round it (the five brightest): its held glow's and its burst's (BURST.light, held)
    flashes.forEach((l, i) => {
      const h = lit[i];
      l.intensity = h ? pick(BURST.light) * (pick(BURST.held) * h[1].hold + h[1].burst) * (light.side ? SIDE.flash : 1) : 0;
      if (h) { l.color.copy(litCol[h[1].hand]); if (combined) { l.position.set(KX[h[0]], 2.6, 2.2); l.distance = 9; } else { l.position.set(KX[h[0]], BURST.y, BURST.z); l.distance = BURST.dist; } }
    });
    // embers: each struck note throws a few, which rise, drift and cool
    const pos = eg.attributes.position.array, col = eg.attributes.color.array;
    let e = 0;
    if (o.effects !== false) {
      for (const { n, i, age } of active) {
        const count = Math.round((4 + 10 * (n.vel ?? 0.7)) * PM);
        for (let j = 0; j < count && e < EMBERS; j++) {
          const life = 0.7 + 1.0 * rnd(i, j + 3);
          if (age > life) continue;
          const k = age / life;
          const vx = (rnd(i, j) - 0.5) * 1.6, vy = 1.2 + 2.6 * rnd(j, i + 1), vz = 0.2 + 1.4 * rnd(i + 7, j);
          const x = KX[n.pitch] + vx * age + 0.25 * Math.sin(age * 5 + j), up = vy * age - 0.9 * age * age, out = 0.3 + vz * age;
          pos[e * 3] = x; pos[e * 3 + 1] = base.y + tiltUp.y * up + tiltN.y * out; pos[e * 3 + 2] = base.z + tiltUp.z * up + tiltN.z * out;
          const c = handCol[handOf(n)], fade = (1 - k) ** 1.6 * 1.6;
          col[e * 3] = (c.r * 0.75 + 0.2) * fade; col[e * 3 + 1] = (c.g * 0.75 + 0.2) * fade; col[e * 3 + 2] = (c.b * 0.75 + 0.2) * fade;   // (its hand's colour, a little paler: hot)
          e++;
        }
      }
    }
    for (let j = e; j < EMBERS; j++) { pos[j * 3 + 1] = -999; }
    eg.attributes.position.needsUpdate = true; eg.attributes.color.needsUpdate = true;
    eg.setDrawRange(0, Math.max(1, e));
    if (hands) {
      const P = hands.pose(t);
      handDraw.update(P);
      // the burst of the key each fingertip is on lights that fingertip (its hand's keys only, within half a key of it)
      handDraw.meshes?.forEach(({ mesh }, h) => {
        const tb = mesh.material.userData.tipB?.value; if (!tb || !P[h]) return;
        for (let f = 0; f < 5; f++) {
          const tip = P[h].joints[f][3]; let b = 0;
          for (const [p, s] of press) if (s.hand === h && s.down > 0 && Math.abs(KX[p] - tip.x) < 0.5) b = Math.max(b, s.burst + 0.3 * s.hold);
          tb[h * 5 + f] = b;
        }
      });
    }
    const pd = pedalAt(t) ? 1 : 0;
    wallU.uPedal.value += (pd - wallU.uPedal.value) * 0.5;
    wallU.uEnergy.value = energy;
    seamMat.color.set(style.seam).multiplyScalar(1.6 + 1.4 * Math.min(1, energy) + 0.6 * pd);
    // the reflections: the notes, their light and the line, drawn from the camera mirrored in the keys' top plane (y 0)
    if (o.renderer) {
      const R = o.renderer; camera.updateMatrixWorld(); R.getDrawingBufferSize(reflSize);
      const w = Math.max(16, Math.round(reflSize.x * KEY_REFL.res)), h = Math.max(16, Math.round(reflSize.y * KEY_REFL.res * (o.reflH ?? 1)));
      if (reflRT.width !== w || reflRT.height !== h) reflRT.setSize(w, h);
      reflCam.projectionMatrix.copy(camera.projectionMatrix); reflCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      reflCam.matrixWorld.multiplyMatrices(mirrorY, camera.matrixWorld); reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert();
      const prev = R.getRenderTarget(), ac = R.autoClear; R.getClearColor(reflClear); const ca = R.getClearAlpha();
      R.setRenderTarget(reflRT); R.autoClear = true; R.setClearColor(0x000000, 1); R.render(scene, reflCam);
      R.setRenderTarget(prev); R.autoClear = ac; R.setClearColor(reflClear, ca);
      reflU.uReflMat.value.multiplyMatrices(reflCam.projectionMatrix, reflCam.matrixWorldInverse); reflU.uReflOn.value = 1;
    } else reflU.uReflOn.value = 0;
    return { energy };
  }

  // ---- "Sheet music + hands": the jellyfish (Notes: Jellyfish falling or rising) in a pass of their own over the whole
  // picture, after render() for the same t (stage.js): cam, the keys' camera stretched up over the paper (its picture
  // is the whole picture, the keys' part where render() drew them); o.topY, o.fadeY: where a rising one is gone and where
  // it starts to fade (shares of the picture's height from the bottom: below the music); o.from(n): the note's place on
  // the page now (shares of the picture, or null); o.lead: the s a falling one takes from its note to its key. A rising
  // one reaches the top in about SHEET_RISE s (on average: its speed is JELLY.rise of the one set here). Returns the
  // scene to draw, or null.
  const SHEET_RISE = 3.2;
  const ray2 = new THREE.Raycaster(), plane2 = new THREE.Plane(), ndc2 = new THREE.Vector2(), hit2 = new THREE.Vector3(), P2 = [0, 0];
  const onPlane = (cam, x, y) => { ndc2.set(2 * x - 1, 2 * y - 1); ray2.setFromCamera(ndc2, cam); if (!ray2.ray.intersectPlane(plane2, hit2)) return null; P2[0] = hit2.x; P2[1] = hit2.sub(base).dot(tiltUp); return P2; };
  const maxDur = list.reduce((m, n) => Math.max(m, n.dur), 0), jwA = geo.getAttribute('iJW').array, KEEP = JELLY.endFade + 0.4;
  function sheetJelly(t, cam, o) {
    if (!jellyScene || !(noteLook === 'jelly' || noteLook === 'rise')) return null;
    plane2.setFromNormalAndCoplanarPoint(tiltN, base);
    const top = onPlane(cam, 0.5, o.topY)?.[1] ?? 20, fade = onPlane(cam, 0.5, o.fadeY)?.[1] ?? top * 0.6;
    jellyU.uTime.value = t; jellyU.uTop.value = top; jellyU.uTopB.value.set(Math.max(0.5, top - fade), 0); jellyU.uLead.value = o.lead;
    let heads = null;
    if (noteLook === 'rise') jellyU.uSpeed.value = top / (SHEET_RISE * JELLY.rise);
    else {
      // falling: each jellyfish from its note on the page (where it is now, as the music travels) to its key, leaving it
      // gently and quicker as it nears the key, its tentacles reaching back toward the note, never longer than the way
      // it has come; once struck, upright on its key (JELLY_VERT SHEET; notes without a printed head: from straight above
      // the key, at the top)
      heads = [];
      const A = pathA.array, lead = o.lead, t0 = t - KEEP - maxDur;
      let lo = 0, hi = list.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].onset < t0) lo = m + 1; else hi = m; }
      for (let i = lo; i < list.length; i++) {
        const n = list[i], age = t - n.onset;
        if (age < -lead - 0.05) break;
        if (age > n.dur + KEEP) continue;
        const kx = KX[n.pitch], f = o.from(n), q = f ? onPlane(cam, f.x, f.y) : null;
        const nx = q ? q[0] : kx, ns = Math.max(q ? q[1] : top, 0.5), D = Math.hypot(nx - kx, ns), jw = jwA[i];
        const e = clamp01(1 + age / lead) ** 1.4;
        const hx = age < 0 ? nx + (kx - nx) * e : kx, hs = age < 0 ? ns * (1 - e) : 0;
        let ang = Math.atan2(ns, nx - kx);
        if (age > 0) { const k = Math.min(1, age / 0.35); ang += (Math.PI / 2 - ang) * k * k * (3 - 2 * k); }
        const L = Math.min(Math.max(n.dur * D / lead, jw * 1.95 + 0.2), age < 0 ? D * e : D);
        A[i * 4] = hx; A[i * 4 + 1] = hs; A[i * 4 + 2] = ang; A[i * 4 + 3] = L;
        if (age < 0.25 && heads.length < 24) heads.push([hx, hs, (0.35 + 0.35 * (n.vel ?? 0.7)) * (age > 0 ? 1 + 2 * Math.exp(-age / 0.08) : clamp01((1 + age / lead) / 0.3)), handOf(n)]);
      }
      pathA.needsUpdate = true;
    }
    if (plankton.visible) planktonLights(t, top, jellyU.uSpeed.value, litPress, heads);
    return jellyScene;
  }

  function dispose() {
    for (const sc of [scene, jellyScene]) sc?.traverse((o) => { o.geometry?.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); });
    [keyLight, handSun].forEach((l) => l && l.dispose());   // (their shadow maps)
  }
  // where a key meets the line the notes come down to (world), for the light between the sheet and the keys
  const keyPoint = (pitch, out = new THREE.Vector3()) => out.set(KX[pitch], base.y + 0.15, base.z + 0.2);
  // the keyboard's top edge in the picture (the back edge of the strip of case behind the keys: nothing of the keyboard
  // stands higher), world; and the camera as it stands at time t, placed without drawing (for fitting the music above
  // the keys; the next render places its own camera again)
  const topEdge = (out = new THREE.Vector3()) => out.set(cx, Y0 - 0.05, PLANE_Z - 0.37);
  const place = (t, camera) => { const keep = camT; camT = t; placeCamera(camera); camT = keep; return camera; };
  // a different paper under "Sheet music + hands": the floor takes its colour
  let floorHex = opts.floor, bgK = 1;
  const setFloor = (hex) => { floorHex = hex; if (floorMat) floorMat.color.copy(floorColor(hex)).multiplyScalar(bgK); };
  // the background's darkness (stage.js BACKGROUNDS: 1 as designed, 0 pitch black): the wall behind the falling notes,
  // the scene's own background and the floor under the keys in "Sheet music + hands"; the keys, hands and their light
  // stay as they are
  function setBackground(k) {
    bgK = Math.max(0, Math.min(1, Number(k) || 0)); wallU.uBgK.value = bgK;
    if (!combined) scene.background = new THREE.Color(style.wall[1]).multiplyScalar(bgK);
    setFloor(floorHex);
  }
  // the dark sleeves over the forearms (skin and porcelain hands), on unless opts.sleeves is false
  const setSleeves = (on) => { HANDMESH.HAND_FX?.setSleeves?.(on !== false); };
  setSleeves(opts.sleeves);
  return { scene, render, dispose, camDbg, poolAt, backdrop: backU, bloom: [0.55, 0.5, 0.85], setHandLook: (id) => { handLook = id; if (handDraw) { handDraw.setLook(id); tuneHands(); } if (handSun) handSun.shadow.intensity = id === 'glass' ? 0.35 : 1; }, setSleeves, setLight, setKeyLine, setNoteLook, sheetJelly, lit: () => litNow, setPianoPos: (v) => { wristZ = PIANO_POS[v] || PIANO_POS.lower; }, keyPoint, topEdge, place, setFloor, handOf, handColors: () => handCol, list, hands, played: (n) => (hands ? hands.played.get(n) || null : { on: n.onset, off: n.onset + n.dur }) };
}
