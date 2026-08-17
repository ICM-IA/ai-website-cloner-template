import { nanoid } from 'nanoid';
import type { ConfirmStatus, Session, Shipment } from '../types';

const K_DEVICE = 'dc.deviceId';
const K_SESSION = 'dc.session';
const K_SHIPMENTS = 'dc.shipments';
const K_CONFIRMED = 'dc.confirmed';

export function getDeviceId(): string {
  let id = localStorage.getItem(K_DEVICE);
  if (!id) {
    id = nanoid();
    localStorage.setItem(K_DEVICE, id);
  }
  return id;
}

export function saveSession(s: Session): void {
  localStorage.setItem(K_SESSION, JSON.stringify(s));
}

export function loadSession(): Session | null {
  const raw = localStorage.getItem(K_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(K_SESSION);
  localStorage.removeItem(K_SHIPMENTS);
  localStorage.removeItem(K_CONFIRMED);
}

export function saveConfirmed(map: Record<string, ConfirmStatus>): void {
  localStorage.setItem(K_CONFIRMED, JSON.stringify(map));
}

export function loadConfirmed(): Record<string, ConfirmStatus> {
  const raw = localStorage.getItem(K_CONFIRMED);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, ConfirmStatus>;
  } catch {
    return {};
  }
}

export function cacheShipments(list: Shipment[]): void {
  localStorage.setItem(K_SHIPMENTS, JSON.stringify(list));
}

export function loadCachedShipments(): Shipment[] {
  const raw = localStorage.getItem(K_SHIPMENTS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Shipment[];
  } catch {
    return [];
  }
}
