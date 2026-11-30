// C560: a lab open inside the lesson page must never trap the finger. A phone's web view (the Android app's above all)
// does not pass a swipe from a framed lab on to the page once the lab has nothing left to scroll, so the child was stuck
// on the lab. The lab is our own page on our own origin, so the lesson listens to its touches and moves the page itself
// whenever no part of the lab can scroll that way. A part the lab drags (touch-action none, a canvas game) keeps the finger.
// The lab's own chaining is switched off so a browser that does chain does not move the page twice.

type Pull = 'inner' | 'outer' | 'keep';

function scrollsY(win: Window, el: Element, down: boolean): boolean {
  const style = win.getComputedStyle(el);
  if (!/(auto|scroll|overlay)/.test(style.overflowY) || el.scrollHeight <= el.clientHeight + 1) return false;
  return down ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
}

// Who moves for a swipe that would scroll the content down (`down`) or up, starting at `target`.
export function pullFor(win: Window, target: EventTarget | null, down: boolean): Pull {
  const doc = win.document;
  const first = target && typeof (target as Element).getBoundingClientRect === 'function' ? (target as Element) : null;
  for (let node: Element | null = first; node && node !== doc.documentElement && node !== doc.body; node = node.parentElement) {
    const touch = win.getComputedStyle(node).touchAction;
    if (touch === 'none' || touch === 'pinch-zoom' || (touch.includes('pan-x') && !touch.includes('pan-y'))) return 'keep';
    if (scrollsY(win, node, down)) return 'inner';
  }
  const root = doc.scrollingElement;
  if (root && (down ? root.scrollTop + win.innerHeight < root.scrollHeight - 1 : root.scrollTop > 0)) return 'inner';
  return 'outer';
}

export function handOffScroll(inner: Window, outer: Window, reducedMotion: boolean): () => void {
  const doc = inner.document;
  doc.documentElement.style.overscrollBehaviorY = 'contain';
  if (doc.body) doc.body.style.overscrollBehaviorY = 'contain';
  let x = 0;
  let y = 0;
  let axis: 'x' | 'y' | null = null;
  let moved = false;
  let speed = 0;
  let at = 0;
  let glide = 0;
  const stop = () => {
    if (glide) outer.cancelAnimationFrame(glide);
    glide = 0;
  };
  const start = (event: TouchEvent) => {
    stop();
    if (event.touches.length !== 1) return;
    x = event.touches[0].clientX;
    y = event.touches[0].clientY;
    axis = null;
    moved = false;
    speed = 0;
    at = event.timeStamp;
  };
  const move = (event: TouchEvent) => {
    if (event.touches.length !== 1) return;
    const nx = event.touches[0].clientX;
    const ny = event.touches[0].clientY;
    const dx = x - nx;
    const dy = y - ny;
    if (!axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }
    x = nx;
    y = ny;
    if (axis !== 'y' || !dy) return;
    if (pullFor(inner, event.target, dy > 0) !== 'outer') {
      moved = false;
      return;
    }
    outer.scrollBy(0, dy);
    const ms = Math.max(1, event.timeStamp - at);
    speed = 0.8 * (dy / ms) + 0.2 * speed;
    at = event.timeStamp;
    moved = true;
  };
  const end = () => {
    if (!moved || reducedMotion || Math.abs(speed) < 0.25) return;
    let v = speed * 16;
    const step = () => {
      outer.scrollBy(0, v);
      v *= 0.94;
      glide = Math.abs(v) > 0.5 ? outer.requestAnimationFrame(step) : 0;
    };
    glide = outer.requestAnimationFrame(step);
  };
  const opts: AddEventListenerOptions = { passive: true, capture: true };
  inner.addEventListener('touchstart', start, opts);
  inner.addEventListener('touchmove', move, opts);
  inner.addEventListener('touchend', end, opts);
  inner.addEventListener('touchcancel', stop, opts);
  return () => {
    stop();
    inner.removeEventListener('touchstart', start, opts);
    inner.removeEventListener('touchmove', move, opts);
    inner.removeEventListener('touchend', end, opts);
    inner.removeEventListener('touchcancel', stop, opts);
  };
}
