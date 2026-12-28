// Changes the project on the right of the list: the old media and text fade out, the frame passes to the colour of
// the new project, the new ones fade in. Times and looks are in Projects.astro, FADE_OUT is the same as there.
const FADE_OUT = 200;

const viewer = document.querySelector<HTMLElement>('.viewer')!;
const frame = viewer.querySelector<HTMLElement>('.frame')!;
const parts = [...viewer.querySelectorAll<HTMLElement>('[data-project]')];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const mediaOf = (id: string) => frame.querySelector<HTMLElement>(`[data-project="${id}"]`)!;

let shown = parts.find((part) => !part.hidden)!.dataset.project!;
let wanted = shown;
let changing = false;

// The first picture has to be ready before it fades in, or it would pop up later
function ready(id: string) {
  const media = mediaOf(id);
  const poster = media.querySelector('video')?.poster;
  const image = poster ? Object.assign(new Image(), { src: poster }) : media.querySelector('img');
  if (!image) return Promise.resolve();
  image.loading = 'eager';
  return Promise.race([image.decode().catch(() => {}), wait(3000)]);
}

async function change() {
  if (changing) return;
  changing = true;
  while (shown !== wanted) {
    // Deep in a README the new project has to start from its top: then the frame comes into sight and fades too
    const top = viewer.getBoundingClientRect().top - parseFloat(getComputedStyle(viewer).scrollMarginTop);
    viewer.classList.toggle('far', top < -1);
    viewer.classList.add('changing');
    let next: string;
    do {
      next = wanted;
      frame.style.setProperty('--surface', mediaOf(next).dataset.surface!);
      await Promise.all([ready(next), wait(FADE_OUT)]);
    } while (next !== wanted);

    for (const part of parts) part.hidden = part.dataset.project !== next;
    if (top < -1) viewer.scrollIntoView({ behavior: 'instant' });
    shown = next;
    void viewer.offsetHeight; // the new parts must first exist unseen, then fade in
    viewer.classList.remove('changing');
  }
  changing = false;
}

document.getElementById('project')!.addEventListener('segment', (event) => {
  wanted = (event as CustomEvent<string>).detail;
  change();
});

// A video plays only while it is on the screen; a hidden one keeps its place
const onScreen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const video = target as HTMLVideoElement;
    if (isIntersecting) video.play().catch(() => {});
    else video.pause();
  }
});
for (const video of viewer.querySelectorAll('video')) onScreen.observe(video);
