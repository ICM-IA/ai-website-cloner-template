import { describe, it, expect, beforeEach, vi } from 'vitest';

// KV en memoria.
const mem = new Map<string, unknown>();
vi.mock('@vercel/kv', () => ({
  kv: {
    get: async (k: string) => mem.get(k) ?? null,
    set: async (k: string, v: unknown) => void mem.set(k, v),
    del: async (k: string) => void mem.delete(k),
    hget: async (k: string, f: string) => (mem.get(k) as Record<string, unknown>)?.[f] ?? null,
    hsetnx: async (k: string, f: string, v: unknown) => {
      const h = (mem.get(k) as Record<string, unknown>) ?? {};
      if (f in h) return 0;
      h[f] = v;
      mem.set(k, h);
      return 1;
    },
    hset: async (k: string, obj: Record<string, unknown>) => {
      mem.set(k, { ...(mem.get(k) as object), ...obj });
    },
    hdel: async (k: string, f: string) => {
      const h = mem.get(k) as Record<string, unknown> | undefined;
      if (!h || !(f in h)) return 0;
      delete h[f];
      return 1;
    },
    expire: async () => 1,
  },
}));

import { assignSlot, releaseSlot } from './slots';
import { getLocal } from '../../src/config/locales';

const edison = getLocal('edison');

beforeEach(() => mem.clear());

describe('assignSlot Edison', () => {
  it('asigna "dely 1" al primer dispositivo', async () => {
    const r = await assignSlot(edison, 'devA', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 1');
  });

  it('asigna "dely 2" al segundo dispositivo', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    const r = await assignSlot(edison, 'devB', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 2');
  });

  it('es idempotente: el mismo device recupera su slot', async () => {
    const first = await assignSlot(edison, 'devA', '2026-08-12');
    const again = await assignSlot(edison, 'devA', '2026-08-12');
    expect(again.deliveryTag).toBe(first.deliveryTag);
  });

  it('lanza cuando no quedan slots', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await assignSlot(edison, 'devB', '2026-08-12');
    await expect(assignSlot(edison, 'devC', '2026-08-12')).rejects.toThrow(/sin slots/i);
  });

  it('otro día vuelve a asignar "dely 1"', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await assignSlot(edison, 'devB', '2026-08-12');
    const r = await assignSlot(edison, 'devC', '2026-08-13');
    expect(r.deliveryTag).toBe('dely 1');
  });
});

describe('releaseSlot', () => {
  it('libera el slot para que otro lo tome', async () => {
    await assignSlot(edison, 'devA', '2026-08-12');
    await releaseSlot(edison, 'devA', '2026-08-12');
    const r = await assignSlot(edison, 'devB', '2026-08-12');
    expect(r.deliveryTag).toBe('dely 1');
  });
});
