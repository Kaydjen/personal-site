// The moving view behind the window: trees, mist, moon and clouds, a lamp. Knows nothing about the page:
// it gets a canvas and tells through onMoonlight how much of the moonlight the clouds take (0..1).
import cloudsGlsl from './clouds.glsl?raw';
import fragmentGlsl from './view.frag?raw';
import vertexGlsl from './view.vert?raw';
import { whileInRoom } from '../room-loop';
import { moonlightLost } from './clouds';
import { FOG_SIZE, makeFog } from './fog';
import { makeLamp } from './lamp';
import { picturesForScreen } from './pictures';
import { settings } from './settings';

interface Options {
  onMoonlight: (lost: number) => void;
  /** The first frame is drawn */
  onReady: () => void;
  /** The view has stopped for good, the still picture must be shown again */
  onLost: () => void;
}

const num = (v: number) => v.toFixed(4);
const { moon } = settings;
const header = `#version 300 es
precision highp float;
precision highp int;
#define SWAY ${num(settings.sway)}
#define MIST_NEAR ${num(settings.mistNear)}
#define MIST_FAR ${num(settings.mistFar)}
#define CLOUD_PACE ${num(settings.cloudPace)}
const vec2 MOON = vec2(${num(moon.x)}, ${num(moon.y)});
const float R = ${num(moon.radius)};
`;

function makeProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertexGlsl],
    [gl.FRAGMENT_SHADER, fragmentGlsl],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, header + cloudsGlsl + code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader));
    throw new Error(`Window view: ${gl.getProgramInfoLog(program)} ${log?.join(' ')}`);
  }
  gl.useProgram(program);
  return program;
}

function addTexture(gl: WebGL2RenderingContext, program: WebGLProgram, unit: number, name: string) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.uniform1i(gl.getUniformLocation(program, name), unit);
}

function addPicture(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  unit: number,
  name: string,
  image: HTMLImageElement,
) {
  addTexture(gl, program, unit, name);
  // The others are read by texelFetch, pixel by pixel
  const filter = ['depth', 'lamp', 'moon'].includes(name) ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
}

function addFog(gl: WebGL2RenderingContext, program: WebGLProgram, unit: number) {
  addTexture(gl, program, unit, 'fog');
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, FOG_SIZE, FOG_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, makeFog());
  gl.generateMipmap(gl.TEXTURE_2D);
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Without WebGL 2 does nothing: the still picture under the canvas stays. */
export async function startWindowView(canvas: HTMLCanvasElement, { onMoonlight, onReady, onLost }: Options) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  let lost = false;
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    onMoonlight(0);
    onLost();
  });

  const { width, height, urls } = picturesForScreen();
  const images = await Promise.all(
    Object.entries(urls).map(async ([name, url]) => [name, await loadImage(url)] as const),
  );
  if (lost) return;

  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
  const program = makeProgram(gl);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  images.forEach(([name, image], unit) => addPicture(gl, program, unit, name, image));
  addFog(gl, program, images.length);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform2f(uniform('size'), width, height);
  const time = uniform('t');
  const dark = uniform('dark');
  const shade = uniform('shade');

  const draw = (t: number, lampOut: number) => {
    const moonlight = moonlightLost(t);
    gl.uniform1f(time, t);
    gl.uniform1f(dark, lampOut);
    gl.uniform1f(shade, moonlight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return moonlight;
  };

  const lamp = makeLamp();
  let elapsed = 0;
  let told = 0;
  let ready = false;
  let hold = false;

  whileInRoom((dt) => {
    if (lost || hold) return;
    elapsed += dt;
    const moonlight = draw(settings.start + elapsed * settings.pace, lamp(elapsed));
    // Steps too small to be seen are not worth a repaint of the page
    if (Math.abs(moonlight - told) > 0.008) onMoonlight((told = moonlight));
    if (!ready) {
      ready = true;
      onReady();
    }
  }, settings.frameInterval);

  // For checks on the dev server: draws one moment and gives it as a PNG
  if (import.meta.env.DEV) {
    Object.assign(window, {
      windowView: {
        start: settings.start,
        moonlightLost,
        freeze(t: number, lampOut = 0) {
          hold = true;
          onMoonlight(draw(t, lampOut));
          return canvas.toDataURL();
        },
        go() {
          hold = false;
        },
      },
    });
  }
}
