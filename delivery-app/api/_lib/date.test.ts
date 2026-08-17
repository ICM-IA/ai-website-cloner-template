import { describe, it, expect } from 'vitest';
import { localDate } from './date';

describe('localDate', () => {
  it('devuelve YYYY-MM-DD', () => {
    const d = localDate(new Date('2026-08-12T12:00:00Z'), 'America/Argentina/Buenos_Aires');
    expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d).toBe('2026-08-12');
  });

  it('respeta la zona horaria en el borde de medianoche', () => {
    // 02:30 UTC = 23:30 del día anterior en Buenos Aires (UTC-3)
    const d = localDate(new Date('2026-08-12T02:30:00Z'), 'America/Argentina/Buenos_Aires');
    expect(d).toBe('2026-08-11');
  });
});
