import { describe, it, expect } from 'vitest';
import { LOCALES, getLocal } from './locales';

describe('locales config', () => {
  it('define los dos locales', () => {
    expect(LOCALES.map((l) => l.key).sort()).toEqual(['edison', 'entre_rios']);
  });

  it('edison tiene 2 slots en orden', () => {
    const edison = getLocal('edison');
    expect(edison.slots.map((s) => s.tag)).toEqual(['dely 1', 'dely 2']);
  });

  it('entre_rios tiene 1 slot con tag "dely 1"', () => {
    const er = getLocal('entre_rios');
    expect(er.slots).toHaveLength(1);
    expect(er.slots[0].tag).toBe('dely 1');
    expect(er.localTag).toBe('local entre rios');
  });

  it('getLocal lanza si no existe', () => {
    // @ts-expect-error probando input inválido
    expect(() => getLocal('otro')).toThrow();
  });
});
