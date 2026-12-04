import { Color } from "three";

/**
 * OKLCH -> linear sRGB, for the 3D layer.
 *
 * The UI tokens in `globals.css` are authored in OKLCH because its lightness is *perceptual*:
 * two colours with the same L read as equally bright at any hue. HSL does not have that
 * property - `hsl(240 62% 58%)` (blue) looks markedly darker than `hsl(198 62% 58%)` (cyan)
 * even though both claim 58% lightness. Driving the mansion from HSL therefore produced rooms
 * that drifted in brightness as the hue swept from blue to violet.
 *
 * Writing straight into `Color.setRGB(..., LinearSRGBColorSpace)` skips the sRGB transfer
 * function on the way in, which is what three.js wants for a colour used in lighting maths.
 *
 * Reference: Bjorn Ottosson, "A perceptual color space for image processing" (Oklab).
 */

function linearFromOklab(l: number, a: number, b: number): [number, number, number] {
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;

  return [
    +4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/**
 * Write an OKLCH colour into `target` (allocation-free when a target is passed, which matters
 * for anything touched from `useFrame`).
 *
 * @param lightness 0-1, perceptual.
 * @param chroma    0-0.37ish; values outside the sRGB gamut are clipped per channel.
 * @param hueDeg    0-360.
 */
export function oklch(lightness: number, chroma: number, hueDeg: number, target = new Color()): Color {
  const h = (hueDeg * Math.PI) / 180;
  const [r, g, b] = linearFromOklab(lightness, chroma * Math.cos(h), chroma * Math.sin(h));
  return target.setRGB(clamp01(r), clamp01(g), clamp01(b), "srgb-linear");
}
