import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mapContactToShipment, searchShipments } from './ghl';

beforeEach(() => vi.restoreAllMocks());

describe('mapContactToShipment', () => {
  it('mapea nombre, dirección, teléfono, monto y orderId', () => {
    const contact = {
      id: 'c1',
      firstName: 'Ana',
      lastName: 'Gómez',
      phone: '+549111',
      address1: 'Calle 1',
      customFields: [
        { id: 'monto', value: '2500' },
        { id: 'order_id', value: 'ORD-9' },
      ],
    };
    expect(mapContactToShipment(contact)).toEqual({
      contactId: 'c1',
      contactName: 'Ana Gómez',
      address: 'Calle 1',
      phone: '+549111',
      amount: 2500,
      orderId: 'ORD-9',
    });
  });

  it('omite amount/orderId si no existen', () => {
    const contact = { id: 'c2', firstName: 'Leo', address1: 'X', phone: '1' };
    const s = mapContactToShipment(contact);
    expect(s.amount).toBeUndefined();
    expect(s.orderId).toBeUndefined();
  });
});

describe('searchShipments', () => {
  it('llama a GHL con los tags y devuelve Shipment[]', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        contacts: [{ id: 'c1', firstName: 'Ana', address1: 'Calle 1', phone: '1' }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await searchShipments('token', 'loc1', ['en_camino', 'dely_1', 'local_edison']);
    expect(res).toHaveLength(1);
    expect(res[0].contactId).toBe('c1');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.locationId).toBe('loc1');
  });

  it('lanza si GHL responde error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'no' }));
    await expect(searchShipments('t', 'l', ['x'])).rejects.toThrow();
  });
});
