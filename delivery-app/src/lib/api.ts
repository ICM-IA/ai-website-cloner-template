import type { Confirmation, LocalKey, Shipment } from '../types';

interface SessionResponse {
  deliveryTag: string;
  slotLabel: string;
  localTag: string;
  localName: string;
  date: string;
}

async function asError(res: Response): Promise<never> {
  let msg = `Error ${res.status}`;
  try {
    const data = await res.json();
    if (data?.error) msg = data.error;
  } catch {
    /* ignore */
  }
  throw new Error(msg);
}

export async function claimSession(
  local: LocalKey,
  accessCode: string,
  deviceId: string,
): Promise<SessionResponse> {
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ local, accessCode, deviceId }),
  });
  if (!res.ok) return asError(res);
  return res.json();
}

export async function releaseSession(
  local: LocalKey,
  accessCode: string,
  deviceId: string,
): Promise<void> {
  await fetch('/api/session', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ local, accessCode, deviceId }),
  });
}

export async function fetchShipments(
  deliveryTag: string,
  localTag: string,
): Promise<Shipment[]> {
  const qs = new URLSearchParams({ deliveryTag, localTag });
  const res = await fetch(`/api/shipments?${qs}`);
  if (!res.ok) return asError(res);
  const data = (await res.json()) as { shipments: Shipment[] };
  return data.shipments;
}

export async function sendConfirmation(conf: Confirmation): Promise<void> {
  const res = await fetch('/api/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(conf),
  });
  if (!res.ok) return asError(res);
}
