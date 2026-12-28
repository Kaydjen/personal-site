// Pictures of the moving view. Which one is what: see the top of view.frag.
import depth from '../../assets/scene/window/depth.webp?url';
import lamp from '../../assets/scene/window/lamp.webp?url';
import littleSmall from '../../assets/scene/window/little-880.webp?url';
import little from '../../assets/scene/window/little-1760.webp?url';
import mapSmall from '../../assets/scene/window/map-880.webp?url';
import map from '../../assets/scene/window/map-1760.webp?url';
import moon from '../../assets/scene/window/moon.webp?url';
import muchSmall from '../../assets/scene/window/much-880.webp?url';
import much from '../../assets/scene/window/much-1760.webp?url';

const common = { depth, lamp, moon };
const small = { width: 880, height: 600, urls: { ...common, little: littleSmall, much: muchSmall, map: mapSmall } };
const large = { width: 1760, height: 1200, urls: { ...common, little, much, map } };

/** The small set is enough while the whole scene is up to 1920 screen pixels wide */
export function picturesForScreen() {
  const planeWidth = Math.max(screen.width, screen.height * 1.6) * devicePixelRatio;
  return planeWidth > 1930 ? large : small;
}
