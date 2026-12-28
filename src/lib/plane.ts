// The scene is a 1440x900 plane that covers the screen ("slice" fit). Pictures are made per plane width
// and named <name>-<plane width>.<ext>: the browser takes the one with a picture pixel per screen pixel.
type Files = Record<string, { default: ImageMetadata }>;

export const planeSizes = 'max(100vw, 160vh)';

export function planeSrcset(files: Files, name: string): string {
  return Object.entries(files)
    .map(([path, file]) => ({ src: file.default.src, match: /([^/]+)-(\d+)\.\w+$/.exec(path) }))
    .filter(({ match }) => match?.[1] === name)
    .map(({ src, match }) => `${src} ${match![2]}w`)
    .join(', ');
}
