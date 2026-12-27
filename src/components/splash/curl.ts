import { Skia } from '@shopify/react-native-skia';

/**
 * A page rolled around a cylinder that travels from the bottom right corner to the left.
 * `at` is the cylinder's position along `dir`, `r` its radius. Pixels the page has left are
 * transparent, apart from the shadow it casts on the page below.
 */
const source = Skia.RuntimeEffect.Make(`
uniform shader page;
uniform float2 size;
uniform float at;
uniform float r;
uniform float3 back;

const float PI = 3.14159265;
const float2 dir = float2(0.9578, 0.2874);

bool inside(float2 q) { return q.x >= 0.0 && q.y >= 0.0 && q.x <= size.x && q.y <= size.y; }

half4 lit(float3 c, float light) { return half4(half3(clamp(c * light, 0.0, 1.0)), 1.0); }

half4 main(float2 p) {
  float d = dot(p, dir) - at;
  float shade = 0.42 * exp(-max(d - r, 0.0) / (r * 0.75));
  if (d > r) return half4(0.0, 0.0, 0.0, shade);

  // The upper layer: the back of the page, over the top of the roll and lying flat to its left.
  float a = asin(clamp(d / r, 0.0, 1.0));
  float along = d > 0.0 ? r * (PI - a) : r * PI - d;
  float2 q = p + dir * (along - d);
  if (inside(q)) {
    float light = d > 0.0 ? mix(1.05, 0.66, smoothstep(0.1, 1.0, d / r)) : mix(1.05, 0.93, clamp(-d / (r * 3.0), 0.0, 1.0));
    float3 print = page.eval(q).rgb;
    return lit(mix(back, print, 0.12), light);
  }
  if (d > 0.0) {
    // The lower layer: the front, just lifting off.
    float2 f = p + dir * (r * a - d);
    if (inside(f)) return lit(page.eval(f).rgb, 1.0 - 0.45 * (d / r) * (d / r));
    return half4(0.0, 0.0, 0.0, shade);
  }
  // Still flat, under the shadow of the curled part.
  float gap = max(max(q.x - size.x, q.y - size.y), 0.0);
  return lit(page.eval(p).rgb, 1.0 - 0.34 * exp(-gap / (r * 0.45)));
}
`);
if (!source) throw new Error('The page curl shader did not compile');
export const curl = source;

/** Cylinder positions before the page moves and once it, and its shadow, have left the screen. */
export function curlRange(width: number, height: number) {
  const r = Math.max(56, Math.min(width, height) * 0.15);
  return { r, from: width * 0.9578 + height * 0.2874 + 2, to: -r * 5 };
}
