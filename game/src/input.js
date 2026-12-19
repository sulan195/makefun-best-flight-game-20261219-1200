// Keyboard + mouse flight controls with one-shot action queue.
export class Input {
  constructor(target = window) {
    this.keys = new Set(); this.actions = [];
    this.mouse = { down: false, x: 0.5, y: 0.5 };
    target.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.actions.push(e.code);
      this.keys.add(e.code);
    });
    target.addEventListener('keyup', e => this.keys.delete(e.code));
    target.addEventListener('pointerdown', e => { this.mouse.down = true; this.setMouse(e); });
    target.addEventListener('pointermove', e => this.setMouse(e));
    target.addEventListener('pointerup', () => { this.mouse.down = false; });
  }
  setMouse(e) {
    this.mouse.x = e.clientX / Math.max(1, window.innerWidth);
    this.mouse.y = e.clientY / Math.max(1, window.innerHeight);
  }
  drainActions() { const a = this.actions; this.actions = []; return a; }
  flight() {
    const k = this.keys;
    let pitch = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    let roll = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
    if (this.mouse.down) {
      roll += (this.mouse.x - 0.5) * 2.2;
      pitch += (0.5 - this.mouse.y) * 2.0;
    }
    return {
      pitch: Math.max(-1, Math.min(1, pitch)),
      roll: Math.max(-1, Math.min(1, roll)),
      rudder: (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0),
      throttle: (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0),
      brake: k.has('Space'),
    };
  }
}
export const HELP_LINES = [
  'W/S throttle · ↑/↓ pitch · ←/→ or A/D bank · Q/E rudder',
  'Mouse drag steer · X drop crate · G gear · F flaps · V cockpit',
  '1–9 select sortie · Enter fly · C campaign chart · B refits · P pause · M mute · R restart',
];
