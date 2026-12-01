// STARSHATTER — keyboard and mouse, in the canvas's own coordinates.
// Keys are tracked as a live set plus an edge-triggered "pressed" set that
// the game drains once a frame, so a tap is never lost between frames and
// never fires twice. Mouse position is converted from client pixels into
// the 1280x720 logical space, so aiming stays true at any window size.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressedKeys = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.mouseClicked = false;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!this.keys.has(key)) this.pressedKeys.add(key);
      this.keys.add(key);
    };
    this._onKeyUp = (e) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.delete(key);
    };
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouseDown = true;
      this.mouseClicked = true;
    };
    this._onMouseUp = () => {
      this.mouseDown = false;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouseDown = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  pressed(...names) {
    return names.some((n) => this.pressedKeys.has(n));
  }

  consumeClick() {
    const clicked = this.mouseClicked;
    this.mouseClicked = false;
    return clicked;
  }

  // Call at the end of each frame: yesterday's taps stop being "pressed".
  endFrame() {
    this.pressedKeys.clear();
    this.mouseClicked = false;
  }

  // The autopilot (screenshot staging) drives the game through this same
  // object, so a staged run exercises the exact input path a player uses.
  inject({ keys = [], mouseX = null, mouseY = null, mouseDown = false } = {}) {
    this.keys = new Set(keys);
    if (mouseX !== null) this.mouseX = mouseX;
    if (mouseY !== null) this.mouseY = mouseY;
    this.mouseDown = mouseDown;
  }
}
