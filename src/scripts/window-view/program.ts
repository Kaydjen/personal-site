// Compiles a pair of shaders; both get the numbers of taste from settings.ts and the common wind.
import { settings } from './settings';
import windGlsl from './wind.glsl?raw';

const num = (v: number) => v.toFixed(4);
const { moon, snow, cloudEdge, farClouds } = settings;
const header = `#version 300 es
precision highp float;
precision highp int;
#define SWAY ${num(settings.sway)}
#define MIST_NEAR ${num(settings.mistNear)}
#define MIST_FAR ${num(settings.mistFar)}
#define CLOUD_PACE ${num(settings.cloudPace)}
#define EDGE_WIND_HIGH ${num(cloudEdge.windHigh)}
#define EDGE_WIND_LOW ${num(cloudEdge.windLow)}
#define EDGE_THICK ${num(cloudEdge.thick)}
#define BANK_WIND ${num(farClouds.wind)}
#define BANK_THICK ${num(farClouds.thick)}
#define SNOW_VEIL ${num(snow.veil)}
#define SNOW_FALL ${num(snow.fall)}
#define SNOW_WIND ${num(snow.wind)}
#define SNOW_GLIDE ${num(snow.glide)}
#define SNOW_LIGHT ${num(snow.light)}
#define COLD ${num(settings.cold)}
#define FLAKES ${snow.flakes}
#define GRAIN ${snow.grain}
#define LAMP_GRAIN ${snow.lampGrain}
const vec2 MOON = vec2(${num(moon.x)}, ${num(moon.y)});
const float R = ${num(moon.radius)};
// Units of the scene in the width of the view; the camera of the room
const float VIEW = 660., FOCUS = 1213.1, CENTER = 617.5, HORIZON = 358., EYE = 36.;

// Takes a part of the blue out of cold colours, their brightness stays
vec3 calm(vec3 c) {
  float cold = clamp((c.b - c.r) / max(c.b, .001) * 6., 0., 1.);
  return mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), (1. - COLD) * cold);
}

float metres(float v) {
  return pow(10., v * 255. / 250. * 4.);
}
`;

export function makeProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, header + windGlsl + code);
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
