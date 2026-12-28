// The moving view behind the window: trees, mist, moon and clouds, a lamp, falling snow. Knows nothing about the page:
// it gets a canvas and tells through onMoonlight how much of the moonlight the clouds take (0..1).
import banksGlsl from './banks.glsl?raw';
import cloudsGlsl from './clouds.glsl?raw';
import edgeGlsl from './edge.glsl?raw';
import fragmentGlsl from './view.frag?raw';
import vertexGlsl from './view.vert?raw';
import { whileInRoom } from '../room-loop';
import { moonlightLost } from './clouds';
import { FOG_SIZE, makeFog } from './fog';
import { makeLamp } from './lamp';
import { picturesForScreen } from './pictures';
import { makeProgram } from './program';
import { settings } from './settings';
import { makeSnow } from './snow';

const copyVertex = 'void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }';
const copyFragment = `uniform sampler2D view;
out vec4 color;
void main() { color = texelFetch(view, ivec2(gl_FragCoord.xy), 0); }`;

interface Options {
  onMoonlight: (lost: number) => void;
  /** The first frame is drawn */
  onReady: () => void;
  /** The view has stopped for good, the still picture must be shown again */
  onLost: () => void;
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
  const program = makeProgram(gl, cloudsGlsl + vertexGlsl, cloudsGlsl + edgeGlsl + banksGlsl + fragmentGlsl);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  images.forEach(([name, image], unit) => addPicture(gl, program, unit, name, image));
  addFog(gl, program, images.length);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform2f(uniform('size'), width, height);
  const time = uniform('t');
  const dark = uniform('dark');
  const shade = uniform('shade');

  // The view is drawn aside and copied under the snow: it moves slowly and is heavy, the snow is fast and light
  const kept = gl.createFramebuffer();
  const copy = makeProgram(gl, copyVertex, copyFragment);
  addTexture(gl, copy, images.length + 1, 'view');
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, kept);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
  const drawSnow = makeSnow(gl, width, height, images.findIndex(([name]) => name === 'depth'));

  const drawView = (t: number, lampOut: number) => {
    const moonlight = moonlightLost(t);
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept);
    gl.useProgram(program);
    gl.uniform1f(time, t);
    gl.uniform1f(dark, lampOut);
    gl.uniform1f(shade, moonlight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return moonlight;
  };
  const show = (t: number, lampOut: number, moonlight: number) => {
    // Drawn, not blitted: a browser clears the canvas before the first draw of a frame, and that wipes a blit
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(copy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawSnow(t, lampOut, moonlight);
  };

  const lamp = makeLamp();
  let elapsed = 0;
  let drawnAt = -1;
  let moonlight = 0;
  let told = 0;
  let ready = false;
  let hold = false;

  whileInRoom((dt) => {
    if (lost || hold) return;
    elapsed += dt;
    const t = settings.start + elapsed * settings.pace;
    const lampOut = lamp(elapsed);
    if (drawnAt < 0 || (elapsed - drawnAt) * 1000 >= settings.frameInterval) {
      drawnAt = elapsed;
      moonlight = drawView(t, lampOut);
      // Steps too small to be seen are not worth a repaint of the page
      if (Math.abs(moonlight - told) > 0.008) onMoonlight((told = moonlight));
    }
    show(t, lampOut, moonlight);
    if (!ready) {
      ready = true;
      onReady();
    }
  }, settings.snowInterval);

  // For checks on the dev server: draws one moment and gives it as a PNG
  if (import.meta.env.DEV) {
    Object.assign(window, {
      windowView: {
        start: settings.start,
        moonlightLost,
        freeze(t: number, lampOut = 0) {
          hold = true;
          const m = drawView(t, lampOut);
          onMoonlight(m);
          show(t, lampOut, m);
          return canvas.toDataURL();
        },
        go() {
          hold = false;
        },
      },
    });
  }
}
