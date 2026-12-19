import backgroundPreset from '#/definition/backgroundPreset.json';
import bossBlindTypeCollection from '#/definition/bossBlindType.json';

/**
 * Converts a hex string or number to [r, g, b] in [0, 1].
 * @param {string|number} color Hex color.
 * @returns {[number, number, number]} Normalized RGB tuple.
 */
const hexToRgb = (color) => {
  const num =
    typeof color === 'string'
      ? parseInt(color.replace(/^#/, ''), 16)
      : color;

  return [((num >> 16) & 0xff) / 255, ((num >> 8) & 0xff) / 255, (num & 0xff) / 255];
};

/**
 * Converts normalized [r, g, b] back to an integer hex color.
 * @param {[number, number, number]} rgb Normalized RGB tuple.
 * @returns {number} Integer hex color.
 */
const rgbToHex = (rgb) => {
  const clampByte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return (clampByte(rgb[0]) << 16) + (clampByte(rgb[1]) << 8) + clampByte(rgb[2]);
};

/**
 * Mixes two colors proportionally.
 * @param {string|number} c1 First color.
 * @param {string|number} c2 Second color.
 * @param {number} weight Weight of the first color in [0, 1].
 * @returns {number} Mixed hex color.
 */
const mixColors = (c1, c2, weight) => {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  return rgbToHex([
    a[0] * weight + b[0] * (1 - weight),
    a[1] * weight + b[1] * (1 - weight),
    a[2] * weight + b[2] * (1 - weight)
  ]);
};

/**
 * Darkens a color toward black.
 * @param {string|number} color Input color.
 * @param {number} percent Amount in [0, 1].
 * @returns {number} Darkened hex color.
 */
const darken = (color, percent) => {
  const rgb = hexToRgb(color);
  return rgbToHex([rgb[0] * (1 - percent), rgb[1] * (1 - percent), rgb[2] * (1 - percent)]);
};

/**
 * Lightens a color toward white.
 * @param {string|number} color Input color.
 * @param {number} percent Amount in [0, 1].
 * @returns {number} Lightened hex color.
 */
const lighten = (color, percent) => {
  const rgb = hexToRgb(color);
  return rgbToHex([
    rgb[0] * (1 - percent) + percent,
    rgb[1] * (1 - percent) + percent,
    rgb[2] * (1 - percent) + percent
  ]);
};

/**
 * @typedef {object} BackgroundKeywords
 * @property {boolean} [won] Game won state.
 * @property {boolean} [shop] Shop state.
 * @property {boolean} [bossBlind] Active boss blind state.
 * @property {number} [bossBlindTypeIndex] Index into bossBlindType.json.
 * @property {boolean} [reducedMotion] Disables swirl spin when true.
 * @property {number|string|number[]} [primaryColor] Direct primary color override.
 * @property {number|string|number[]|null} [secondaryColor] Direct secondary color override.
 * @property {number|string|number[]|null} [tertiaryColor] Direct tertiary color override.
 * @property {number} [contrast] Direct contrast override.
 * @property {number} [spinAmount] Direct spinAmount override.
 * @property {number} [speed] Direct speed override.
 * @property {number} [scale] Direct scale override.
 * @property {number} [alpha] Direct alpha override.
 */

/**
 * Resolves high-level game keywords into concrete BackgroundShader options.
 * @param {BackgroundKeywords} [keywords] Game state keywords and overrides.
 * @returns {import('./BackgroundShader').BackgroundShaderOptions} Resolved shader options.
 */
const resolveBackground = ({
  won = false,
  shop = false,
  bossBlind = false,
  bossBlindTypeIndex = 0,
  reducedMotion = false,
  ...overrides
} = {}) => {
  const { palette, preset } = backgroundPreset;

  let base;
  if (won) {
    base = preset.won;
  } else if (shop) {
    base = preset.shop;
  } else if (bossBlind) {
    const boss = bossBlindTypeCollection[bossBlindTypeIndex] ?? bossBlindTypeCollection[0];
    if (boss.showdown) {
      base = {
        ...preset.default,
        primaryColor: palette.blue,
        secondaryColor: palette.red,
        tertiaryColor: darken(palette.black, 0.4),
        contrast: 3.0,
        spinAmount: 1.0
      };
    } else {
      base = {
        ...preset.default,
        primaryColor: lighten(mixColors(boss.bossColour, palette.black, 0.3), 0.1),
        secondaryColor: boss.bossColour,
        tertiaryColor: null,
        contrast: 2.0,
        spinAmount: 0.3
      };
    }
  } else {
    base = preset.default;
  }

  const resolved = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) resolved[key] = value;
  }

  if (reducedMotion) resolved.spinAmount = 0;

  return resolved;
};

export default resolveBackground;
