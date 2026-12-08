import { describe, expect, it } from 'vitest';
import { exportCode, importCode, SaveCodeError } from '../src/core/save';
import { newCharacter } from '../src/core/character';

describe('save codes', () => {
  it('round-trips a character', () => {
    const c = newCharacter('Tester', 'star', 0xff0000);
    c.level = 17;
    c.upgrades.push({ id: 'st_damage', rolls: { v: 0.15 }, level: 2 });
    const back = importCode(exportCode(c));
    expect(back).toEqual(c);
  });
  it('rejects an edited code', () => {
    const code = exportCode(newCharacter('A', 'circle', 1));
    const parts = code.split('.');
    const p = parts[1];
    const edited = `${parts[0]}.${p.slice(0, 10)}${p[10] === 'A' ? 'B' : 'A'}${p.slice(11)}.${parts[2]}`;
    expect(() => importCode(edited)).toThrow(SaveCodeError);
    expect(() => importCode('hello')).toThrow(SaveCodeError);
  });
});
