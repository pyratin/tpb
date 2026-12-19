import { GlProgram, Shader, Texture, Ticker, UniformGroup } from 'pixi.js';

const vertex = `
  precision highp float;

  in vec2 aPosition;
  in vec2 aUV;
  out vec2 vTextureCoord;

  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;

  void main(void) {
    mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
    vTextureCoord = aUV;
  }
`;

const fragment = `
  precision highp float;

  in vec2 vTextureCoord;
  out vec4 finalColor;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_spin_time;
  uniform vec4 u_colour_1;
  uniform vec4 u_colour_2;
  uniform vec4 u_colour_3;
  uniform float u_contrast;
  uniform float u_spin_amount;
  uniform float u_scale;
  uniform float u_alpha;

  #define PIXEL_SIZE_FAC 700.0
  #define SPIN_EASE 0.5

  void main() {
    vec2 love_ScreenSize = u_resolution;
    vec2 screen_coords = vTextureCoord * u_resolution;

    float pixel_size = length(love_ScreenSize) / PIXEL_SIZE_FAC;
    vec2 uv = (floor(screen_coords * (1.0 / pixel_size)) * pixel_size - 0.5 * love_ScreenSize) / length(love_ScreenSize) - vec2(0.12, 0.0);
    float uv_len = length(uv);

    float speed = (u_spin_time * SPIN_EASE * 0.2) + 302.2;
    float new_pixel_angle = atan(uv.y, uv.x) + speed - SPIN_EASE * 20.0 * (u_spin_amount * uv_len + (1.0 - u_spin_amount));
    vec2 mid = (love_ScreenSize / length(love_ScreenSize)) / 2.0;
    uv = vec2(uv_len * cos(new_pixel_angle) + mid.x, uv_len * sin(new_pixel_angle) + mid.y) - mid;

    uv *= 30.0 * u_scale;
    speed = u_time * 2.0;
    vec2 uv2 = vec2(uv.x + uv.y);

    for (int i = 0; i < 5; i++) {
      uv2 += sin(max(uv.x, uv.y)) + uv;
      uv += 0.5 * vec2(cos(5.1123314 + 0.353 * uv2.y + speed * 0.131121), sin(uv2.x - 0.113 * speed));
      uv -= cos(uv.x + uv.y) - sin(uv.x * 0.711 - uv.y);
    }

    float contrast_mod = 0.25 * u_contrast + 0.5 * u_spin_amount + 1.2;
    float paint_res = min(2.0, max(0.0, length(uv) * 0.035 * contrast_mod));
    float c1p = max(0.0, 1.0 - contrast_mod * abs(1.0 - paint_res));
    float c2p = max(0.0, 1.0 - contrast_mod * abs(paint_res));
    float c3p = 1.0 - min(1.0, c1p + c2p);

    vec4 ret_col = (0.3 / u_contrast) * u_colour_1 + (1.0 - 0.3 / u_contrast) * (u_colour_1 * c1p + u_colour_2 * c2p + vec4(c3p * u_colour_3.rgb, c3p * u_colour_1.a));

    finalColor = vec4(ret_col.rgb * u_alpha, ret_col.a * u_alpha);
  }
`;

/**
 * Clamps a numeric value to [0, 1].
 * @param {number} value Input value.
 * @returns {number} Clamped value.
 */
const clamp01 = (value) => Math.min(1.0, Math.max(0.0, value));

/**
 * Normalizes a hex string, hex number, or [r, g, b] array to [0..1] RGB.
 * @param {number|string|number[]} color Input color.
 * @returns {[number, number, number]} Normalized RGB tuple.
 */
const hexToRgb = (color) => {
  if (Array.isArray(color)) return [color[0], color[1], color[2]];

  const num =
    typeof color === 'string'
      ? parseInt(color.replace(/^#/, ''), 16)
      : color;

  return [((num >> 16) & 0xff) / 255, ((num >> 8) & 0xff) / 255, (num & 0xff) / 255];
};

/**
 * @typedef {object} BackgroundShaderOptions
 * @property {number|string|number[]} [primaryColor] Primary background color.
 * @property {number|string|number[]|null} [secondaryColor] Center color override.
 * @property {number|string|number[]|null} [tertiaryColor] Shadow color override.
 * @property {number} [contrast] Paint contrast multiplier.
 * @property {number} [spinAmount] Swirl spin intensity.
 * @property {number} [scale] Pattern scale multiplier.
 * @property {number} [speed] Animation speed multiplier.
 * @property {number} [alpha] Background opacity.
 */

/**
 * PixiJS v8 shader for the Balatro swirling background.
 */
export default class BackgroundShader extends Shader {
  /** @type {((ticker: Ticker) => void) | null} */
  _tickerCallback = null;

  /** @type {UniformGroup} */
  _uniforms;

  /** @type {number|string|number[]} */
  _primaryColor = 0x50846e;

  /** @type {number|string|number[]|null} */
  _secondaryColor = null;

  /** @type {number|string|number[]|null} */
  _tertiaryColor = null;

  /** @type {number} */
  _speed = 1.0;

  /** @type {Texture} */
  texture = Texture.EMPTY;

  /**
   * @param {BackgroundShaderOptions} [options] Initial shader options.
   */
  constructor(options = {}) {
    const shaderUniforms = new UniformGroup({
      u_resolution: { value: [800, 600], type: 'vec2<f32>' },
      u_time: { value: 0.0, type: 'f32' },
      u_spin_time: { value: 0.0, type: 'f32' },
      u_colour_1: { value: [0, 0, 0, 1], type: 'vec4<f32>' },
      u_colour_2: { value: [0, 0, 0, 1], type: 'vec4<f32>' },
      u_colour_3: { value: [0, 0, 0, 1], type: 'vec4<f32>' },
      u_contrast: { value: options.contrast ?? 1.0, type: 'f32' },
      u_spin_amount: { value: options.spinAmount ?? 0.0, type: 'f32' },
      u_scale: { value: options.scale ?? 1.0, type: 'f32' },
      u_alpha: { value: options.alpha ?? 1.0, type: 'f32' }
    });

    super({
      glProgram: GlProgram.from({ vertex, fragment }),
      resources: { shaderUniforms }
    });

    this._uniforms = shaderUniforms;
    this.update(options);

    let elapsedSeconds = 0;
    let elapsedSpinSeconds = 0;
    this._tickerCallback = (ticker) => {
      const dt = ticker.deltaTime / 60;
      const spinAmount = /** @type {number} */ (this._uniforms.uniforms.u_spin_amount);
      elapsedSeconds += dt * this._speed;
      elapsedSpinSeconds += dt * this._speed * spinAmount;
      this._uniforms.uniforms.u_time = elapsedSeconds;
      this._uniforms.uniforms.u_spin_time = elapsedSpinSeconds;
    };

    Ticker.shared.add(this._tickerCallback);
  }

  /**
   * Updates the resolution uniform from layout dimensions.
   * @param {number} width Viewport width.
   * @param {number} height Viewport height.
   */
  updateResolution(width, height) {
    this._uniforms.uniforms.u_resolution = [width, height];
  }

  /**
   * Updates shader uniforms and derived palette colors.
   * @param {BackgroundShaderOptions} [options] Updated shader options.
   */
  update(options = {}) {
    let colorsChanged = false;

    if (options.primaryColor !== undefined) {
      this._primaryColor = options.primaryColor;
      colorsChanged = true;
    }
    if (options.secondaryColor !== undefined) {
      this._secondaryColor = options.secondaryColor;
      colorsChanged = true;
    }
    if (options.tertiaryColor !== undefined) {
      this._tertiaryColor = options.tertiaryColor;
      colorsChanged = true;
    }

    if (colorsChanged) this._updateColors();

    if (options.contrast !== undefined) this._uniforms.uniforms.u_contrast = options.contrast;
    if (options.spinAmount !== undefined) this._uniforms.uniforms.u_spin_amount = options.spinAmount;
    if (options.scale !== undefined) this._uniforms.uniforms.u_scale = options.scale;
    if (options.speed !== undefined) this._speed = options.speed;
    if (options.alpha !== undefined) this._uniforms.uniforms.u_alpha = options.alpha;
  }

  _updateColors() {
    const main = hexToRgb(this._primaryColor);
    const scaleRgb = (factor) => main.map((channel) => clamp01(channel * factor));

    let c1;
    let c2;
    let c3;

    if (this._secondaryColor !== null && this._tertiaryColor !== null) {
      c2 = main;
      c1 = hexToRgb(this._secondaryColor);
      c3 = hexToRgb(this._tertiaryColor);
    } else {
      c2 = scaleRgb(1.3);
      if (this._secondaryColor !== null) {
        c1 = hexToRgb(this._secondaryColor);
        c3 = scaleRgb(0.4);
      } else {
        c1 = scaleRgb(0.9);
        c3 = scaleRgb(0.7);
      }
    }

    this._uniforms.uniforms.u_colour_1 = [...c1, 1.0];
    this._uniforms.uniforms.u_colour_2 = [...c2, 1.0];
    this._uniforms.uniforms.u_colour_3 = [...c3, 1.0];
  }

  /**
   * Detaches the shared ticker callback and frees GPU resources.
   */
  destroy() {
    if (this._tickerCallback) {
      Ticker.shared.remove(this._tickerCallback);
      this._tickerCallback = null;
    }
    super.destroy();
  }
}
