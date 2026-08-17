import { kv } from '@vercel/kv';
import type { LocalConfig } from '../../src/types';

const DAY_TTL = 60 * 60 * 26; // 26 h

interface SlotResult {
  deliveryTag: string;
  slotLabel: string;
}

function slotsKey(local: LocalConfig, date: string): string {
  return `slots:${local.key}:${date}`;
}
function deviceKey(local: LocalConfig, date: string, deviceId: string): string {
  return `slotByDevice:${local.key}:${date}:${deviceId}`;
}

export async function assignSlot(
  local: LocalConfig,
  deviceId: string,
  date: string,
): Promise<SlotResult> {
  // Local de un solo slot: siempre el mismo, sin contención.
  if (local.slots.length === 1) {
    const slot = local.slots[0];
    return { deliveryTag: slot.tag, slotLabel: slot.label };
  }

  const dKey = deviceKey(local, date, deviceId);
  const existing = await kv.get<string>(dKey);
  if (existing) {
    const slot = local.slots.find((s) => s.tag === existing);
    if (slot) return { deliveryTag: slot.tag, slotLabel: slot.label };
  }

  const hKey = slotsKey(local, date);
  for (const slot of local.slots) {
    const won = await kv.hsetnx(hKey, slot.tag, deviceId);
    if (won === 1) {
      await kv.expire(hKey, DAY_TTL);
      await kv.set(dKey, slot.tag, { ex: DAY_TTL });
      return { deliveryTag: slot.tag, slotLabel: slot.label };
    }
  }
  throw new Error('No hay slots disponibles hoy (sin slots)');
}

export async function releaseSlot(
  local: LocalConfig,
  deviceId: string,
  date: string,
): Promise<void> {
  if (local.slots.length === 1) return;
  const dKey = deviceKey(local, date, deviceId);
  const tag = await kv.get<string>(dKey);
  if (!tag) return;
  // El mapa de slots es un hash de Redis: hay que borrar el campo con HDEL,
  // no reescribir toda la clave (un GET sobre un hash da WRONGTYPE).
  await kv.hdel(slotsKey(local, date), tag);
  await kv.del(dKey);
}
