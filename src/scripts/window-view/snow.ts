// The falling snow over the view: draws into the same canvas, all the flakes in one call.
import { makeProgram } from './program';
import { settings } from './settings';
import fragmentGlsl from './snow.frag?raw';
import vertexGlsl from './snow.vert?raw';

/** depthUnit: the texture unit that holds the distances of the view */
export function makeSnow(gl: WebGL2RenderingContext, width: number, height: number, depthUnit: number) {
  const program = makeProgram(gl, vertexGlsl, fragmentGlsl);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform2f(uniform('size'), width, height);
  gl.uniform1i(uniform('depth'), depthUnit);
  const time = uniform('t');
  const dark = uniform('dark');
  const shade = uniform('shade');
  const { flakes, grain, lampGrain } = settings.snow;

  return (t: number, lampOut: number, moonlight: number) => {
    gl.useProgram(program);
    gl.uniform1f(time, t);
    gl.uniform1f(dark, lampOut);
    gl.uniform1f(shade, moonlight);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, flakes + grain + lampGrain);
    gl.disable(gl.BLEND);
  };
}
