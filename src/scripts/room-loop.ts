// One clock for everything that moves in the room. It stands still while the page is hidden, while a tab
// is open and while the camera moves, so that the move gets all the power of the computer.
type Step = (dt: number) => void;

const CAMERA_MOVE = 1100; // ms, a little longer than the transition in global.css

const loops: { step: Step; interval: number; last: number }[] = [];
const frame = document.querySelector<HTMLElement>('.scene-frame');
let request = 0;
let moving = false;
let moveTimer = 0;

/** Calls step(seconds since its last call) while the room is seen, at most once in `interval` ms. */
export function whileInRoom(step: Step, interval = 0) {
  loops.push({ step, interval, last: 0 });
  sync();
}

function tick(now: number) {
  request = requestAnimationFrame(tick);
  for (const loop of loops) {
    if (now - loop.last < loop.interval) continue;
    const dt = loop.last ? Math.min(now - loop.last, 100) / 1000 : 0;
    loop.last = now;
    loop.step(dt);
  }
}

function sync() {
  const run = !document.hidden && !location.hash && !moving;
  if (run && !request) {
    for (const loop of loops) loop.last = 0;
    request = requestAnimationFrame(tick);
  } else if (!run && request) {
    cancelAnimationFrame(request);
    request = 0;
  }
}

function stopMoving() {
  moving = false;
  window.clearTimeout(moveTimer);
  sync();
}

function onTransitionEnd(event: TransitionEvent) {
  if (event.target === frame && event.propertyName === 'transform') stopMoving();
}

window.addEventListener('hashchange', () => {
  moving = true;
  window.clearTimeout(moveTimer);
  moveTimer = window.setTimeout(stopMoving, CAMERA_MOVE);
  sync();
});
document.addEventListener('visibilitychange', sync);
frame?.addEventListener('transitionend', onTransitionEnd);
