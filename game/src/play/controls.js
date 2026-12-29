// Keys and mouse, turned into plain state the game reads each frame plus a queue of presses.

export function listen(canvas) {
  const controls = { keys: new Set(), pressed: [], mouse: { x: -1, y: -1, down: false }, clicks: [], wheel: 0, woken: false };
  const HANDLED = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter']);
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (HANDLED.has(e.code)) e.preventDefault();
    controls.woken = true;
    if (!e.repeat) controls.pressed.push(e.code);
    controls.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => controls.keys.delete(e.code));
  window.addEventListener('blur', () => {
    controls.keys.clear();
    controls.mouse.down = false;
  });
  const track = (e) => {
    const box = canvas.getBoundingClientRect();
    controls.mouse.x = e.clientX - box.left;
    controls.mouse.y = e.clientY - box.top;
  };
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerdown', (e) => {
    track(e);
    if (e.button !== 0) return;
    controls.woken = true;
    controls.mouse.down = true;
    controls.clicks.push({ x: controls.mouse.x, y: controls.mouse.y });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.button === 0) controls.mouse.down = false;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    controls.wheel += Math.sign(e.deltaY);
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return controls;
}

/** Take this frame's presses and clicks off the queue. */
export function takePresses(controls) {
  const taken = { pressed: controls.pressed, clicks: controls.clicks, wheel: controls.wheel };
  controls.pressed = [];
  controls.clicks = [];
  controls.wheel = 0;
  return taken;
}
