// Keyboard input as one-shot action flags queued between frames, so a press is never lost
// or counted twice. Pointer handling lives in the shell (it needs the renderer's hitboxes).

export const ACT_COOK = 1;
export const ACT_PAUSE = 2;
export const ACT_MUTE = 4;
export const ACT_CONFIRM = 8;

export function createInput() {
  let actions = 0;
  const handKeys = new Map();
  for (let i = 0; i < 7; i += 1) handKeys.set(`Digit${i + 1}`, i);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (handKeys.has(event.code)) {
      actions |= 0x100 << handKeys.get(event.code);
    } else if (event.code === 'Space') {
      actions |= ACT_COOK | ACT_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      actions |= ACT_CONFIRM;
    } else if (event.code === 'Escape' || event.code === 'KeyP') {
      actions |= ACT_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACT_MUTE;
    } else if (event.code === 'KeyR') {
      actions |= 0x8000;
    } else {
      return;
    }
    if (event.code.startsWith('Arrow')) event.preventDefault();
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

export const ACT_RESTART = 0x8000;
export function handActionIndex(actions) {
  for (let i = 0; i < 7; i += 1) if (actions & (0x100 << i)) return i;
  return -1;
}
