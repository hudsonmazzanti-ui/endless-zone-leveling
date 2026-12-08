/**
 * Attack components (delivery pieces). Numbers here are base values before slot modifiers.
 * Behaviour for each `kind` lives in systems/Attacks.ts.
 */
export type ComponentKind = 'melee' | 'sweep' | 'projectile' | 'ground' | 'pulse' | 'zone' | 'strike' | 'orbit';

export interface ComponentDef {
  id: string;
  name: string;
  kind: ComponentKind;
  damage: number; // x base damage
  radius: number; // hit radius / reach (px)
  speed?: number; // px/s for moving pieces
  range?: number; // px travelled
  duration?: number; // s for zones/orbits
  tick?: number; // s between hits for lingering pieces
  pierce?: number; // base pierce
  spin?: boolean;
  arc?: number; // melee: half-angle of the hit cone in radians (default ~100 degrees total)
  weaponSprite?: boolean; // projectile drawn as the character's weapon
  noun: string; // used in generated names
}

export const COMPONENTS: Record<string, ComponentDef> = {
  swing: { id: 'swing', name: 'Sword swing', kind: 'melee', damage: 1.35, radius: 112, noun: 'Blade' },
  thrust: { id: 'thrust', name: 'Spear thrust', kind: 'melee', damage: 1.4, radius: 175, arc: 0.36, noun: 'Lance' },
  chop: { id: 'chop', name: 'Axe chop', kind: 'melee', damage: 2.0, radius: 118, arc: 1.3, noun: 'Axe' },
  stab: { id: 'stab', name: 'Dagger stab', kind: 'melee', damage: 0.8, radius: 88, arc: 0.8, noun: 'Fangs' },
  smash: { id: 'smash', name: 'Hammer smash', kind: 'melee', damage: 2.5, radius: 120, arc: 1.1, noun: 'Maul' },
  whirl: { id: 'whirl', name: 'Whirlwind', kind: 'sweep', damage: 2.4, radius: 155, noun: 'Whirlwind' },
  javelin: { id: 'javelin', name: 'Javelin', kind: 'projectile', damage: 2.3, radius: 16, speed: 820, range: 820, pierce: 3, weaponSprite: true, noun: 'Javelin' },
  knife: { id: 'knife', name: 'Throwing knife', kind: 'projectile', damage: 0.75, radius: 10, speed: 760, range: 560, pierce: 0, spin: true, weaponSprite: true, noun: 'Knives' },
  punch: { id: 'punch', name: 'Punch', kind: 'melee', damage: 0.72, radius: 60, arc: 0.6, noun: 'Fists' },
  palm: { id: 'palm', name: 'Palm strike', kind: 'melee', damage: 1.1, radius: 115, arc: 1.15, noun: 'Palm' },
  thorn: { id: 'thorn', name: 'Thorn', kind: 'projectile', damage: 1.0, radius: 11, speed: 720, range: 620, pierce: 1, noun: 'Thorn' },
  maceblow: { id: 'maceblow', name: 'Mace blow', kind: 'melee', damage: 1.7, radius: 120, arc: 1.15, noun: 'Mace' },
  eldritch: { id: 'eldritch', name: 'Eldritch blast', kind: 'projectile', damage: 1.2, radius: 13, speed: 900, range: 720, pierce: 0, noun: 'Blast' },
  claw: { id: 'claw', name: 'Claws', kind: 'melee', damage: 0.8, radius: 105, arc: 1.2, noun: 'Claw' },
  uppercut: { id: 'uppercut', name: 'Uppercut', kind: 'melee', damage: 2.8, radius: 110, arc: 1.1, noun: 'Uppercut' },
  magicbolt: { id: 'magicbolt', name: 'Magic bolt', kind: 'projectile', damage: 0.95, radius: 12, speed: 640, range: 640, pierce: 0, noun: 'Bolt' },
  arcanenova: { id: 'arcanenova', name: 'Arcane nova', kind: 'pulse', damage: 2.1, radius: 175, noun: 'Nova' },
  arrowrain: { id: 'arrowrain', name: 'Arrow rain', kind: 'strike', damage: 1.3, radius: 90, noun: 'Rain' },
  arrow: { id: 'arrow', name: 'Arrow', kind: 'projectile', damage: 0.95, radius: 10, speed: 950, range: 780, pierce: 0, noun: 'Arrow' },
  sweep: { id: 'sweep', name: 'Wide sweep', kind: 'sweep', damage: 1.9, radius: 135, noun: 'Sweep' },
  thrown: { id: 'thrown', name: 'Thrown copy', kind: 'projectile', damage: 0.8, radius: 18, speed: 560, range: 520, pierce: 1, spin: true, weaponSprite: true, noun: 'Glaive' },
  bolt: { id: 'bolt', name: 'Bolt', kind: 'projectile', damage: 0.65, radius: 11, speed: 760, range: 680, pierce: 0, noun: 'Comet' },
  shockwave: { id: 'shockwave', name: 'Shockwave', kind: 'ground', damage: 0.7, radius: 26, speed: 460, range: 480, pierce: 99, noun: 'Quake' },
  aura: { id: 'aura', name: 'Pulse aura', kind: 'pulse', damage: 0.55, radius: 120, noun: 'Nova' },
  hazard: { id: 'hazard', name: 'Lingering hazard', kind: 'zone', damage: 0.28, radius: 70, duration: 2.6, tick: 0.4, noun: 'Mire' },
  skystrike: { id: 'skystrike', name: 'Sky strike', kind: 'strike', damage: 1.4, radius: 62, noun: 'Thunderfall' },
  orbit: { id: 'orbit', name: 'Orbiting blade', kind: 'orbit', damage: 0.4, radius: 14, duration: 0, tick: 0.35, noun: 'Halo' },
  meteor: { id: 'meteor', name: 'Meteor', kind: 'strike', damage: 3.2, radius: 150, noun: 'Meteor' },
  shard: { id: 'shard', name: 'Shard', kind: 'projectile', damage: 0.35, radius: 7, speed: 600, range: 260, pierce: 0, noun: 'Shard' },
};
