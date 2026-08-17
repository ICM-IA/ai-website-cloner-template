import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock del wrapper db con un objeto en memoria.
const mem = new Map<string, unknown>();
vi.mock('./db', () => ({
  dbGet: async (k: string) => mem.get(k),
  dbSet: async (k: string, v: unknown) => void mem.set(k, v),
  dbDel: async (k: string) => void mem.delete(k),
}));

import { enqueue, listOutbox, markSynced, markError, pendingCount } from './outbox';
import type { Confirmation } from '../types';

const conf: Confirmation = {
  contactId: 'c1',
  deliveryId: 'dely_1',
  status: 'entregado',
  timestamp: '2026-08-12T10:00:00.000Z',
};

beforeEach(() => mem.clear());

describe('outbox', () => {
  it('encola una confirmación como pending', async () => {
    const item = await enqueue(conf);
    expect(item.syncState).toBe('pending');
    expect(item.localId).toBeTruthy();
    expect(await listOutbox()).toHaveLength(1);
  });

  it('markSynced actualiza el estado', async () => {
    const item = await enqueue(conf);
    await markSynced(item.localId);
    const all = await listOutbox();
    expect(all[0].syncState).toBe('synced');
  });

  it('markError incrementa intentos', async () => {
    const item = await enqueue(conf);
    await markError(item.localId);
    const all = await listOutbox();
    expect(all[0].syncState).toBe('error');
    expect(all[0].attempts).toBe(1);
  });

  it('pendingCount cuenta pending y error', async () => {
    const a = await enqueue(conf);
    await enqueue(conf);
    await markSynced(a.localId);
    expect(await pendingCount()).toBe(1);
  });

  it('conserva el orden de encolado', async () => {
    const a = await enqueue({ ...conf, contactId: 'c1' });
    const b = await enqueue({ ...conf, contactId: 'c2' });
    const all = await listOutbox();
    expect(all.map((i) => i.localId)).toEqual([a.localId, b.localId]);
  });
});
