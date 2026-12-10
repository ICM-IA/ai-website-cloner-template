import { describe, it, expect, beforeEach } from 'vitest';
import {
  getDeviceId,
  saveSession,
  loadSession,
  clearSession,
  cacheShipments,
  loadCachedShipments,
} from './storage';
import type { Session, Shipment } from '../types';

const session: Session = {
  local: 'edison',
  localName: 'Edison',
  localTag: 'local_edison',
  deliveryTag: 'dely_1',
  slotLabel: 'Dely 1',
  deviceId: 'dev-123',
  date: '2026-08-12',
};

const shipments: Shipment[] = [
  { contactId: 'c1', contactName: 'Ana', address: 'Calle 1', phone: '111' },
];

beforeEach(() => localStorage.clear());

describe('storage', () => {
  it('getDeviceId genera y persiste el mismo id', () => {
    const a = getDeviceId();
    const b = getDeviceId();
    expect(a).toBe(b);
    expect(a).toHaveLength(21); // nanoid default
  });

  it('guarda y carga la sesión', () => {
    saveSession(session);
    expect(loadSession()).toEqual(session);
  });

  it('clearSession borra la sesión pero conserva deviceId', () => {
    const id = getDeviceId();
    saveSession(session);
    clearSession();
    expect(loadSession()).toBeNull();
    expect(getDeviceId()).toBe(id);
  });

  it('cachea y carga la lista de envíos', () => {
    cacheShipments(shipments);
    expect(loadCachedShipments()).toEqual(shipments);
  });

  it('loadSession devuelve null si hay JSON corrupto', () => {
    localStorage.setItem('dc.session', '{no-json');
    expect(loadSession()).toBeNull();
  });
});
