/**
 * Movement and world-shape constants. The level generator uses the SAME numbers to prove
 * every platform is reachable with the base jump, so change them here only.
 */
export const PHYSICS = {
  gravity: 1800, // px/s^2
  baseJumpVelocity: 820, // px/s -> max jump height v^2/2g ~ 187 px
  baseMoveSpeed: 300, // px/s
  climbSpeed: 220,
  coyoteTime: 0.1, // s after leaving a ledge where jump still works
  jumpBuffer: 0.12, // s a jump press is remembered before landing
  jumpCutFactor: 0.45, // releasing jump early multiplies upward speed by this
  maxFallSpeed: 1100,
  dropThroughTime: 0.25,
  playerSize: 44,
};

export const WORLD = {
  screenWidth: 1600, // one "screen" of level width (~a 20:9 phone at 720 tall)
  height: 720, // levels are one screen tall
  groundY: 640, // top of the ground floor
  tierSpacing: 125, // vertical distance between platform tiers (< max jump height with margin)
  platformThickness: 18,
  apron: 900, // walkable ground drawn past each level edge, so the camera can keep the player centred
  gateOffset: 90, // exit gates sit this far OUTSIDE the level edge (inside the apron)
};

/** Highest a base jump can lift the player's feet, with a safety margin. */
export const maxJumpRise = (v = PHYSICS.baseJumpVelocity, g = PHYSICS.gravity): number => (v * v) / (2 * g);
