/**
 * One input snapshot per frame, filled by touch controls and keyboard alike.
 * moveY is stored even though only flight/ladders use it, so omnidirectional flight can plug in later.
 */
export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1 (up) .. 1 (down)
  jumpHeld: boolean;
  jumpPressed: boolean; // true for exactly one frame
  attackHeld: boolean;
  specialHeld: boolean;
  specialPressed: boolean;
  pausePressed: boolean;
}

export const input: InputState = {
  moveX: 0,
  moveY: 0,
  jumpHeld: false,
  jumpPressed: false,
  attackHeld: false,
  specialHeld: false,
  specialPressed: false,
  pausePressed: false,
};

/** Sources write here; the game merges them once per frame. */
export const touchInput = { moveX: 0, moveY: 0, jump: false, attack: false, special: false, pause: false };
export const keyInput = { moveX: 0, moveY: 0, jump: false, attack: false, special: false, pause: false };

let prevJump = false;
let prevSpecial = false;
let prevPause = false;

export function updateInput(): void {
  const mx = keyInput.moveX !== 0 ? keyInput.moveX : touchInput.moveX;
  const my = keyInput.moveY !== 0 ? keyInput.moveY : touchInput.moveY;
  input.moveX = Math.max(-1, Math.min(1, mx));
  input.moveY = Math.max(-1, Math.min(1, my));
  const jump = keyInput.jump || touchInput.jump;
  const special = keyInput.special || touchInput.special;
  const pause = keyInput.pause || touchInput.pause;
  input.jumpHeld = jump;
  input.jumpPressed = jump && !prevJump;
  input.attackHeld = keyInput.attack || touchInput.attack;
  input.specialHeld = special;
  input.specialPressed = special && !prevSpecial;
  input.pausePressed = pause && !prevPause;
  prevJump = jump;
  prevSpecial = special;
  prevPause = pause;
  touchInput.pause = false; // pause button is a tap
}
