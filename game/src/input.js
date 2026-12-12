// Keyboard and mouse. Movement keys are buffered so a turn pressed a beat
// early still happens the moment the cartographer reaches the junction.

const KEY_DIRS = {
  ArrowUp: 'n', KeyW: 'n',
  ArrowRight: 'e', KeyD: 'e',
  ArrowDown: 's', KeyS: 's',
  ArrowLeft: 'w', KeyA: 'w',
};

export function createInput(canvas, handlers) {
  const held = [];
  let bufferedDir = null;
  let bufferedAt = 0;

  function pressDir(dir) {
    if (!held.includes(dir)) held.push(dir);
    bufferedDir = dir;
    bufferedAt = performance.now();
  }

  function releaseDir(dir) {
    const at = held.indexOf(dir);
    if (at >= 0) held.splice(at, 1);
  }

  window.addEventListener('keydown', (event) => {
    handlers.anyGesture();
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!event.repeat) pressDir(dir);
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      handlers.compass();
    } else if (event.code === 'KeyC') {
      handlers.chalkHere();
    } else if (event.code === 'Enter' || event.code === 'NumpadEnter') {
      handlers.confirm();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      handlers.pause();
    } else if (event.code === 'KeyR') {
      handlers.restart();
    }
  });

  window.addEventListener('keyup', (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) releaseDir(dir);
  });

  window.addEventListener('blur', () => {
    held.length = 0;
    bufferedDir = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    handlers.anyGesture();
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.click(x, y);
  });

  return {
    // The direction the player wants right now: a fresh buffered press wins,
    // otherwise the most recently held movement key.
    wantedDir(now) {
      if (bufferedDir && now - bufferedAt < 260) return bufferedDir;
      return held.length > 0 ? held[held.length - 1] : null;
    },
    consumeBuffer() {
      bufferedDir = null;
    },
  };
}
