import { describe, it, expect, vi, beforeEach } from 'vitest';
import { claimSession, fetchShipments, sendConfirmation } from './api';

beforeEach(() => vi.restoreAllMocks());

describe('api client', () => {
  it('claimSession hace POST /api/session', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ deliveryTag: 'dely_1', slotLabel: 'Dely 1', localTag: 'local_edison', localName: 'Edison', date: '2026-08-12' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const r = await claimSession('edison', '1234', 'dev1');
    expect(r.deliveryTag).toBe('dely_1');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/session');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('claimSession lanza con mensaje del server en error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 409, json: async () => ({ error: 'sin slots' }),
    }));
    await expect(claimSession('edison', 'x', 'd')).rejects.toThrow(/sin slots/);
  });

  it('fetchShipments arma la query', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ shipments: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    await fetchShipments('dely_1', 'local_edison');
    expect(fetchMock.mock.calls[0][0]).toContain('deliveryTag=dely_1');
    expect(fetchMock.mock.calls[0][0]).toContain('localTag=local_edison');
  });

  it('sendConfirmation hace POST /api/confirm', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    await sendConfirmation({ contactId: 'c1', deliveryId: 'dely_1', status: 'entregado', timestamp: 't' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/confirm');
  });
});
